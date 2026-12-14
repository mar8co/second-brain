// Ordine dei box dell'Archivio, automatico: prima i box fissi (Ristoranti,
// Eventi, Foto e video, File e note), poi le categorie più attive, cioè con
// più contenuti salvati negli ultimi 30 giorni; a pari attività quelle con
// più contenuti, poi per nome.
const GIORNI = 30;
export function ordinaPerAttivita(tiles, now = Date.now()) {
  const dal = now - GIORNI * 86_400_000;
  const recenti = (t) => (t.items || []).filter((it) => Date.parse(it.created_at) >= dal).length;
  const fissi = tiles.filter((t) => t.kind === "fisso");
  const categorie = tiles
    .filter((t) => t.kind !== "fisso")
    .map((t) => ({ t, r: recenti(t), n: (t.items || []).length }))
    .sort((a, b) => b.r - a.r || b.n - a.n || a.t.name.localeCompare(b.t.name, "it"))
    .map((x) => x.t);
  return [...fissi, ...categorie];
}
