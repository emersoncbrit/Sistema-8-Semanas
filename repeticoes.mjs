// A meta é por movimento na sessão. A soma das parcelas é sempre exata.
export const volumes = [50, 80, 100];

export function splitTotal(total, count) {
  const base = Math.floor(total / count);
  return Array.from(
    { length: count },
    (_, i) => base + Number(i < total % count),
  );
}
export function formatSets(values) {
  return values.every((v) => v === values[0])
    ? values.length + " × " + values[0]
    : values.join(" + ");
}
export const sumSets = (values) => values.reduce((a, b) => a + Number(b), 0);
