import { useEffect, useRef, useState } from "react";

type Rect = { x: number; y: number; w: number; h: number };
const MAX_EDGE = 1600;

export function Redactor(props: { file: File; hint: string; doneLabel: string; undoLabel: string; discardLabel: string; onDone: (base64: string) => void; onDiscard: () => void; onError: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [rects, setRects] = useState<Rect[]>([]);
  const [draft, setDraft] = useState<Rect | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    createImageBitmap(props.file, { imageOrientation: "from-image" })
      .then((b) => {
        if (!alive) { b.close(); return; }
        made = b;
        setBitmap(b);
      })
      .catch(() => { if (alive) props.onError(); });
    return () => { alive = false; made?.close(); };
  }, [props.file]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !bitmap) return;
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    c.width = Math.round(bitmap.width * scale);
    c.height = Math.round(bitmap.height * scale);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    ctx.fillStyle = "#000";
    for (const r of [...rects, ...(draft ? [draft] : [])]) ctx.fillRect(r.x, r.y, r.w, r.h);
  }, [bitmap, rects, draft]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const box = c.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * c.width, y: ((e.clientY - box.top) / box.height) * c.height };
  };
  const norm = (a: { x: number; y: number }, b: { x: number; y: number }): Rect => ({
    x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y),
  });

  return (
    <div className="card">
      <p>{props.hint}</p>
      <canvas
        ref={canvasRef}
        style={{ width: "100%", touchAction: "none", border: "1px solid var(--line)" }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = point(e); }}
        onPointerMove={(e) => { if (start.current) setDraft(norm(start.current, point(e))); }}
        onPointerCancel={() => { start.current = null; setDraft(null); }}
        onPointerUp={(e) => {
          if (start.current) {
            const r = norm(start.current, point(e));
            if (r.w > 4 && r.h > 4) setRects([...rects, r]);
          }
          start.current = null;
          setDraft(null);
        }}
      />
      <div className="actions">
        <button type="button" onClick={props.onDiscard}>{props.discardLabel}</button>
        <button type="button" disabled={rects.length === 0} onClick={() => setRects(rects.slice(0, -1))}>{props.undoLabel}</button>
        <button type="button" className="selected" disabled={!bitmap}
                onClick={() => props.onDone(canvasRef.current!.toDataURL("image/jpeg", 0.8).split(",")[1])}>{props.doneLabel}</button>
      </div>
    </div>
  );
}
