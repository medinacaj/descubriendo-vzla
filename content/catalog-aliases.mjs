// Cada identificador anterior apunta directamente a una ficha vigente.
export const catalogAliases = new Map([
  ["museo-de-los-ninos-de-caracas", "museo-de-los-ninos-caracas"],
]);

export function validateAliases(places) {
  const ids = new Set(places.map(({ id }) => id));
  for (const [legacy, target] of catalogAliases) {
    if (!/^[a-z0-9-]+$/.test(legacy) || ids.has(legacy) || !ids.has(target)) {
      throw Error("Redirección de catálogo incoherente: " + legacy);
    }
  }
}
