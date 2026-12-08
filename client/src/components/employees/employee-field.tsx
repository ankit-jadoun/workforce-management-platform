type InputProps = {
  label: string; name: string; type?: string; defaultValue?: string | number;
  required?: boolean; readOnly?: boolean; min?: string | number; step?: string | number;
};

export function EmployeeInput({ label, name, type = 'text', ...props }: InputProps) {
  return <label className="employee-field"><span>{label}</span><input name={name} type={type} {...props} /></label>;
}

type SelectProps = { label: string; name: string; defaultValue?: string; options: Array<[string, string]>; required?: boolean };

export function EmployeeSelect({ label, name, defaultValue, options, required }: SelectProps) {
  return <label className="employee-field"><span>{label}</span><select name={name} defaultValue={defaultValue} required={required}>
    {options.map(([value, caption]) => <option key={value} value={value}>{caption}</option>)}
  </select></label>;
}

export function EmployeeTextArea({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) {
  return <label className="employee-field employee-field-wide"><span>{label}</span><textarea name={name} rows={3} defaultValue={defaultValue} /></label>;
}
