// Messaggio di stato da mostrare sulla scheda: in italiano semplice, senza il
// testo tecnico dei servizi esterni (codici, frasi in inglese). Vale anche per
// i messaggi già salvati: i dati non si toccano, si pulisce solo ciò che si vede.

const AI = /\s*AI non disponibile:.*$/s;
// Tra parentesi: codici (ENOTFOUND, POST_NOT_FOUND) o frasi in inglese.
const CODICE = /^[A-Z0-9_ ,.-]+$/;
const INGLESE = /\b(the|is|are|not|only|access|available|provided|private|content|input|reason|found|error|empty)\b/i;

export function messaggioStato(detail) {
  if (!detail) return null;
  let s = String(detail);
  const ai = AI.test(s);
  s = s.replace(AI, "");
  s = s.replace(/\s*\(([^()]*)\)/g, (m, dentro) => (CODICE.test(dentro.trim()) || INGLESE.test(dentro) ? "" : m));
  s = s.replace(/\s+([.,;:])/g, "$1").trim();
  if (ai) s = [s, "Riepilogo dell'AI non riuscito: riprova più tardi."].filter(Boolean).join(" ");
  return s || null;
}
