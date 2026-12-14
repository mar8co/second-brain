// Salvataggio dal foglio "Salva": un solo campo per link o testo.
//
// - solo link (uno o più, uno per riga o separati da spazi): ognuno a parte,
//   i doppioni (già in archivio o ripetuti) si saltano;
// - un link con un po' di testo (come la condivisione di Instagram
//   "Guarda questo reel https://…"): link da leggere, il testo diventa la nota;
// - altrimenti è una nota scritta da te (un link dentro resta come originale).
import { detectType, extractUrl, extractUrls, urlKey } from "./detect.js";

const SENZA_LINK = /\bhttps?:\/\/[^\s<>"'`]+/gi;

export function capisci(testo) {
  const t = String(testo || "").trim();
  if (!t) return { tipo: "vuoto" };
  const urls = extractUrls(t);
  const resto = t.replace(SENZA_LINK, " ").replace(/\s+/g, " ").trim();
  const corto = resto.length <= 200 && !/\n\s*\n/.test(t);
  if (urls.length > 1 && corto) return { tipo: "molti", urls };
  // Indirizzo senza https (es. "www.sito.it"): è un link se non c'è altro.
  if (!urls.length) {
    const nudo = !/\s/.test(t) && extractUrl(t);
    return nudo ? { tipo: "link", url: nudo, resto: "" } : { tipo: "nota", testo: t };
  }
  if (urls.length === 1 && corto) return { tipo: "link", url: urls[0], resto };
  return { tipo: "nota", testo: t, url: urls[0] };
}

// Salva quello che c'è nel campo. Restituisce { creato } per un solo
// contenuto, oppure { fatti, doppi, mancati } per più link.
export async function salvaTesto(archive, testo, { perche = "", titolo = "" } = {}) {
  const c = capisci(testo);
  const nota = perche.trim();
  const title = titolo.trim() || null;
  if (c.tipo === "vuoto") throw new Error("Incolla un link o scrivi qualcosa.");
  if (c.tipo === "molti") {
    const have = new Set(archive.items.map((it) => it.url && urlKey(it.url)).filter(Boolean));
    const nuovi = c.urls.filter((u) => !have.has(urlKey(u)));
    let fatti = 0;
    for (const u of nuovi) {
      try {
        await archive.add({ title: null, note: nota || null, categories: [], tags: [], url: u, type: detectType(u), status: "processing" });
        fatti += 1;
      } catch {
        /* gli altri proseguono */
      }
    }
    return { fatti, doppi: c.urls.length - nuovi.length, mancati: nuovi.length - fatti };
  }
  if (c.tipo === "link") {
    const note = [nota, c.resto].filter(Boolean).join("\n") || null;
    const creato = await archive.add({ title, note, categories: [], tags: [], url: c.url, type: detectType(c.url), status: "processing" });
    return { creato };
  }
  const note = nota ? `${c.testo}\n\n${nota}` : c.testo;
  const creato = await archive.add({
    title,
    note,
    categories: [],
    tags: [],
    type: "note",
    url: c.url || null,
    status: "saved",
    status_detail: "Nota scritta da te.",
    text_source: "inserito da te",
  });
  return { creato };
}

// Riepilogo per l'avviso dopo più link.
export function avvisoMolti({ fatti, doppi, mancati }) {
  return `${fatti} ${fatti === 1 ? "link salvato" : "link salvati"}${doppi ? `, ${doppi} già present${doppi === 1 ? "e" : "i"}` : ""}${mancati ? `, ${mancati} non salvat${mancati === 1 ? "o" : "i"}` : ""}`;
}

// Parametri di /aggiungi (scorciatoia dell'icona, condivisione):
//   ?url=<link>  ?text=<testo>  &title=<titolo>
export function inizialeDaQuery(query) {
  const url = query.get("url") || "";
  const text = query.get("text") || "";
  return { testo: [url, text].filter(Boolean).join(" ").trim(), titolo: query.get("title") || "" };
}
