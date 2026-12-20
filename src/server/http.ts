export interface HandlerResult { status: number; body: unknown }
export const ok = (body: unknown): HandlerResult => ({ status: 200, body });
export const fail = (status: number, code: string): HandlerResult => ({ status, body: { error: code } });

/** One JSON log line per unexpected error. Never pass request bodies or personal data here. */
export function logError(route: string, err: unknown): void {
  const name = err instanceof Error ? err.name : "unknown";
  const message = err instanceof Error ? err.message : String(err);
  console.error(JSON.stringify({ route, name, message }));
}
