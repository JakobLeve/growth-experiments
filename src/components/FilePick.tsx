/**
 * Photo picker as a plain button. Replaces the native file field, whose "No file chosen" text and
 * tooltip come in the browser's language instead of the page's. `big`: full width with a camera icon.
 */
export function FilePick({ label, onChange, big = false }: { label: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; big?: boolean }) {
  return (
    <label className={`file-pick${big ? " big" : ""}`}>
      <input type="file" accept="image/*" onChange={onChange} />
      <span>
        {big && (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.5" r="3.5" />
          </svg>
        )}
        {label}
      </span>
    </label>
  );
}
