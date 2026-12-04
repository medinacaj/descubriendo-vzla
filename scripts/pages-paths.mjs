const owner = "medinacaj";
const current = "descubriendo-vzla";
const former = "descubriendovenezuela";
const publicOrigin = `https://${owner}.github.io`;

export const docsPrefix = `/${current}/`;

export function artifactPrefix(repository = `${owner}/${current}`) {
  const [repoOwner, name, ...rest] = repository.split("/");
  if (repoOwner !== owner || ![current, former].includes(name) || rest.length) {
    throw new Error("Repositorio Pages no reconocido: " + repository);
  }
  return `/${name}/`;
}

// Las plantillas históricas aún usan el prefijo anterior. Normalizar solamente
// las URLs propias y rutas absolutas locales antes de escribir cada salida.
export function alignPublicPaths(content, prefix) {
  return content
    .replace(/https:\/\/medinacaj\.github\.io\/(?:descubriendovenezuela|descubriendo-vzla)\//g, publicOrigin + prefix)
    .replace(/(?<![\w./-])\/(?:descubriendovenezuela|descubriendo-vzla)\//g, prefix);
}
