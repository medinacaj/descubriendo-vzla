// Las dos variantes se generan localmente con scripts/optimize-images.mjs.
export function photoVariants(src) {
  return [480, 800].map((width) =>
    src.replace(/\.webp$/, "-" + width + ".webp"),
  );
}

export function editorialSrcSet(src) {
  const [small, medium] = photoVariants(src);
  return small + " 1x, " + medium + " 2x, " + src + " 3x";
}
