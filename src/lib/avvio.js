// Schermata di avvio: resta finché qualcuno la "tiene" (accesso, prima
// lettura dell'archivio). Una volta chiusa non torna più fino alla riapertura.
const tenute = new Set();
const ascolta = new Set();
export function tieniAvvio(chiave, on) {
  const prima = tenute.size;
  if (on) tenute.add(chiave);
  else tenute.delete(chiave);
  if (tenute.size !== prima) ascolta.forEach((f) => f());
}
export const avvioTenuto = () => tenute.size > 0;
export function seguiAvvio(f) {
  ascolta.add(f);
  return () => ascolta.delete(f);
}

// Animazione completa solo alla prima apertura del giorno; le altre volte
// l'avvio è breve (il cervello già composto, poi sfuma). Il giorno dell'ultima
// animazione completa sta nel telefono; senza memoria si fa quella completa.
const AVVIO_KEY = "sb-avvio-giorno";
export function avvioCompleto(storage, oggi) {
  try {
    if (storage?.getItem(AVVIO_KEY) === oggi) return false;
    storage?.setItem(AVVIO_KEY, oggi);
  } catch {
    /* memoria non disponibile: animazione completa */
  }
  return true;
}
