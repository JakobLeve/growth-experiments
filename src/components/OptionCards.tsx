import type { ReactNode } from "react";
import { LineIcon, type LineIconName } from "./LineIcon";

export interface OptionCard<T extends string> { key: T; title: string; text?: ReactNode; icon?: LineIconName }

/** Choice as cards with icon, title and an optional line below; the chosen card gets an orange frame and a tick. */
export function OptionCards<T extends string>({ value, options, onChange, label }: {
  value: T | null; options: OptionCard<T>[]; onChange: (v: T) => void; label?: string;
}) {
  return (
    <div className={`opt-cards n${options.length}`} role="group" aria-label={label}>
      {options.map((o) => {
        const on = value === o.key;
        return (
          <button type="button" key={o.key} className={`opt-card${on ? " on" : ""}`} aria-pressed={on} onClick={() => onChange(o.key)}>
            {o.icon && <span className="opt-icon"><LineIcon name={o.icon} size={22} /></span>}
            <span className="opt-body">
              <strong>{o.title}</strong>
              {o.text && <span className="opt-text">{o.text}</span>}
            </span>
            <span className="opt-tick" aria-hidden="true">{on && <LineIcon name="check" size={12} />}</span>
          </button>
        );
      })}
    </div>
  );
}
