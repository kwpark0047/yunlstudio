const INDENT = "  ";

/**
 * Recursively renders arbitrary JSON with syntax colouring.
 * Extracted so it can be unit-tested independently of AdminEdgeLogs.
 */
export function SyntaxHighlightedJson({
  data,
  level = 0,
}: {
  data: unknown;
  level?: number;
}) {
  if (data === null) return <span className="text-purple-500">null</span>;
  if (typeof data === "boolean")
    return <span className="text-purple-500">{String(data)}</span>;
  if (typeof data === "number")
    return <span className="text-orange-500">{data}</span>;
  if (typeof data === "string")
    return <span className="text-emerald-500">"{data}"</span>;

  if (Array.isArray(data)) {
    if (data.length === 0) return <span>[]</span>;
    return (
      <span>
        <span className="text-muted-foreground">{"["}</span>
        {"\n"}
        {data.map((item, i) => (
          <span key={i}>
            {INDENT.repeat(level + 1)}
            <SyntaxHighlightedJson data={item} level={level + 1} />
            {i < data.length - 1 && (
              <span className="text-muted-foreground">,</span>
            )}
            {"\n"}
          </span>
        ))}
        {INDENT.repeat(level)}
        <span className="text-muted-foreground">{"]"}</span>
      </span>
    );
  }

  if (typeof data === "object") {
    const entries = Object.entries(data as Record<string, unknown>);
    if (entries.length === 0) return <span>{"{}"}</span>;
    return (
      <span>
        <span className="text-muted-foreground">{"{"}</span>
        {"\n"}
        {entries.map(([key, value], i) => (
          <span key={key}>
            {INDENT.repeat(level + 1)}
            <span className="text-blue-500">"{key}"</span>
            <span className="text-muted-foreground">: </span>
            <SyntaxHighlightedJson data={value} level={level + 1} />
            {i < entries.length - 1 && (
              <span className="text-muted-foreground">,</span>
            )}
            {"\n"}
          </span>
        ))}
        {INDENT.repeat(level)}
        <span className="text-muted-foreground">{"}"}</span>
      </span>
    );
  }

  return <span>{String(data)}</span>;
}

export default SyntaxHighlightedJson;