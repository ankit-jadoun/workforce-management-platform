import { EmployeeSequence } from './employee-sequence.model.js';

export async function nextEmployeeId(date = new Date()): Promise<string> {
  const year = date.getUTCFullYear();
  const sequence = await EmployeeSequence.findOneAndUpdate(
    { key: `employee-${year}` },
    { $inc: { value: 1 } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
  );
  return `EMP-${year}-${String(sequence.value).padStart(4, '0')}`;
}
