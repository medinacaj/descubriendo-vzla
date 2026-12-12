const months = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];
export function dateLabel(value) {
  const [year, month, day] = value.split("-").map(Number);
  return day + " " + months[month - 1] + " " + year;
}

// El estado queda fijado en la edición para que Pages y Next muestren la misma información.
export function newsKindLabel(item, archivedOn) {
  if (item.kind !== "agenda") return "Noticia documentada";
  const label = archivedOn ? "Agenda pasada" : "Agenda anunciada";
  return (
    label + " · " + dateLabel(item.startsOn) + " – " + dateLabel(item.endsOn)
  );
}

export function newsHeading(edition) {
  return {
    archivedOn: edition.newsArchivedOn,
    eyebrow: edition.newsArchivedOn
      ? "ARCHIVO DE NOTICIAS"
      : "TURISMO Y CULTURA",
    description: edition.newsArchivedOn
      ? "Selección del " +
        dateLabel(edition.reviewedOn) +
        ". Las fechas anunciadas ya pasaron."
      : "Turismo, cultura y comunidades, con fuentes y fecha de publicación.",
  };
}
