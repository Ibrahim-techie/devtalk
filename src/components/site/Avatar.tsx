export function Avatar({ name }: { name: string }) {
  const letters = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "?";
  const color = (name.codePointAt(0) ?? 0) % 4;
  return <span aria-hidden="true" className={`mini-avatar tone-${color}`}>{letters}</span>;
}
