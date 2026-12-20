import type { ReactNode } from "react";

/** Line icons on a 24px grid with 2px stroke. */
const paths = {
  download: <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>,
  print: <><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M7 14h10v7H7z" /></>,
  copy: <><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></>,
  check: <path d="m5 12 5 5 9-10" />,
  share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4" /><path d="m15.4 6.5-6.8 4" /></>,
  chat: <path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />,
  table: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18" /><path d="M9 10v10" /><path d="M15 10v10" /></>,
  refresh: <><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 21v-5h5" /></>,
};
export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export interface Action { icon: IconName; label: string; onClick?: () => void; href?: string; primary?: boolean }

/** Row of pill buttons with icons; the first, primary action is filled white. */
export function ActionBar({ actions }: { actions: Action[] }) {
  return (
    <div className="action-bar no-print">
      {actions.map((a): ReactNode => {
        const cls = `action${a.primary ? " primary-white" : ""}`;
        const body = <><Icon name={a.icon} /><span>{a.label}</span></>;
        return a.href ? (
          <a key={a.label} className={cls} href={a.href} target="_blank" rel="noopener" onClick={a.onClick}>{body}</a>
        ) : (
          <button key={a.label} type="button" className={cls} onClick={a.onClick}>{body}</button>
        );
      })}
    </div>
  );
}

/** Native share sheet where offered (phones, Safari), otherwise an email with the text. */
export async function shareText(title: string, text: string): Promise<void> {
  const nav = navigator as Navigator & { share?: (d: { title: string; text: string }) => Promise<void> };
  if (nav.share) {
    try { await nav.share({ title, text }); return; } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
  }
  window.location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`;
}
