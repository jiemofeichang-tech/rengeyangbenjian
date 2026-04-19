export function makeId(prefix = "x"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function toDeterministicJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => toDeterministicJson(item)).join(",")}]`;
  }

  return `{${Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, nested]) => `${JSON.stringify(key)}:${toDeterministicJson(nested)}`)
    .join(",")}}`;
}

export function makeResultFingerprint(data: Record<string, unknown>): string {
  const payload = toDeterministicJson(data);
  let hash = 0;
  for (let i = 0; i < payload.length; i += 1) {
    hash = Math.imul(hash ^ payload.charCodeAt(i), 0x01000193);
  }
  const encoded = (hash >>> 0).toString(16).padStart(8, "0");
  return `fp_${encoded}`;
}

export function pickAB(allocation: { A: number; B: number }): "A" | "B" {
  const aWeight = Math.max(0, allocation.A);
  const bWeight = Math.max(0, allocation.B);
  const total = aWeight + bWeight;
  if (total <= 0) return "A";
  const ratio = aWeight / total;
  return Math.random() < ratio ? "A" : "B";
}
