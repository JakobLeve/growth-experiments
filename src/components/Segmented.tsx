/** Choice as filled segments in one outlined bar. */
export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T | null; options: [T, string][]; onChange: (v: T) => void; label?: string;
}) {
  return (
    <div className="choices" role="group" aria-label={label}>
      {options.map(([k, text]) => (
        <button type="button" key={k} className={value === k ? "selected" : ""} aria-pressed={value === k} onClick={() => onChange(k)}>{text}</button>
      ))}
    </div>
  );
}
