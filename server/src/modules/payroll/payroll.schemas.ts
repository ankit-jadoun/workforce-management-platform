import { z } from 'zod';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}, 'Use a valid effective date.');

export const payrollMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use a month in YYYY-MM format.');
const componentSchema = z.object({
  name: z.string().trim().min(2).max(60),
  kind: z.enum(['earning', 'deduction']),
  method: z.enum(['fixed', 'percent_basic']),
  amount: z.number().finite().min(0).max(1_000_000_000),
});

export const salaryStructureSchema = z.object({
  effectiveFrom: dateOnly,
  basicSalary: z.number().finite().min(0).max(1_000_000_000_000),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  components: z.array(componentSchema).max(20),
}).superRefine((value, context) => {
  const names = value.components.map((item) => item.name.toLowerCase());
  if (new Set(names).size !== names.length) context.addIssue({ code: 'custom', path: ['components'], message: 'Component names must be unique.' });
});
