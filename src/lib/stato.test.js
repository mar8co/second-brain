import { describe, expect, it } from "vitest";
import { messaggioStato } from "./stato.js";

describe("messaggioStato", () => {
  it("toglie il motivo tecnico in inglese tra parentesi", () => {
    expect(messaggioStato("Post non leggibile: privato, rimosso o non disponibile. (Restricted access, only partial data available. Reason: This content is age-restric…)")).toBe("Post non leggibile: privato, rimosso o non disponibile.");
    expect(messaggioStato("Post non leggibile: privato, rimosso o non disponibile. (Empty or private data for provided input)")).toBe("Post non leggibile: privato, rimosso o non disponibile.");
  });
  it("toglie i codici di rete", () => {
    expect(messaggioStato("Impossibile raggiungere il sito (ENOTFOUND).")).toBe("Impossibile raggiungere il sito.");
  });
  it("lascia le parentesi in italiano", () => {
    const t = "Letti titolo e descrizione; il testo della pagina non è leggibile automaticamente (pagina dinamica o protetta).";
    expect(messaggioStato(t)).toBe(t);
  });
  it("sostituisce il messaggio del servizio AI con una frase semplice", () => {
    expect(messaggioStato("Trascrizione del video: non ho trovato parole da trascrivere. AI non disponibile: Il servizio AI di Google è sovraccarico in questo momento.")).toBe("Trascrizione del video: non ho trovato parole da trascrivere. Riepilogo dell'AI non riuscito: riprova più tardi.");
    expect(messaggioStato("AI non disponibile: limite raggiunto.")).toBe("Riepilogo dell'AI non riuscito: riprova più tardi.");
  });
  it("vuoto resta vuoto", () => {
    expect(messaggioStato(null)).toBeNull();
    expect(messaggioStato("")).toBeNull();
  });
});
