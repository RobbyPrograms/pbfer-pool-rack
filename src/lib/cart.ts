export type CartLine =
  | { id: string; color: string; quantity: number; kind: "standard" }
  | { id: string; color: string; quantity: number; kind: "name"; name: string; font: string }
  | { id: string; color: string; quantity: number; kind: "logo" };

export type NewCartLine =
  | { color: string; quantity: number; kind: "standard" }
  | { color: string; quantity: number; kind: "name"; name: string; font: string }
  | { color: string; quantity: number; kind: "logo" };

export function cartLineKey(line: NewCartLine) {
  return line.kind === "standard"
    ? `${line.color}:standard`
    : line.kind === "logo"
      ? `${line.color}:logo`
      : `${line.color}:name:${line.name}:${line.font}`;
}
