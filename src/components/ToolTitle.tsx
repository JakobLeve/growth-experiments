import { splitTitle } from "../lib/title";

/** Two-line headline first part bold, second part thin. */
export function ToolTitle({ title, lead }: { title: string; lead: string }) {
  const [bold, light] = splitTitle(title);
  return (
    <>
      <h1 className="tool-title">
        <span>{bold}</span>
        {light && <span className="light">{light}</span>}
      </h1>
      <p className="lead">{lead}</p>
    </>
  );
}
