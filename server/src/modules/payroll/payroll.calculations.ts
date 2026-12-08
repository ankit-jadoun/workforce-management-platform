export type SalaryComponentInput = { name: string; kind: 'earning' | 'deduction'; method: 'fixed' | 'percent_basic'; amount: number };

export function roundCurrency(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateSalary(basicSalary: number, components: SalaryComponentInput[]) {
  const basic = roundCurrency(basicSalary);
  const calculated = components.map((component) => ({
    name: component.name, kind: component.kind, method: component.method, rate: component.amount,
    amount: roundCurrency(component.method === 'fixed' ? component.amount : basic * component.amount / 100),
  }));
  const earnings = calculated.filter((item) => item.kind === 'earning').reduce((sum, item) => sum + item.amount, 0);
  const deductions = calculated.filter((item) => item.kind === 'deduction').reduce((sum, item) => sum + item.amount, 0);
  const grossSalary = roundCurrency(basic + earnings);
  const totalDeductions = roundCurrency(deductions);
  return { components: calculated, grossSalary, deductions: totalDeductions, netSalary: roundCurrency(grossSalary - totalDeductions) };
}
