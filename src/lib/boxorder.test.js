import { describe, expect, it } from "vitest";
import { ordinaPerAttivita } from "./boxorder.js";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const it_ = (giorni) => ({ created_at: new Date(NOW - giorni * 86_400_000).toISOString() });
const box = (name, ...giorni) => ({ id: `c:${name}`, kind: "categoria", name, items: giorni.map(it_) });

describe("ordine automatico dei box", () => {
  it("prima i box fissi, poi le categorie più attive negli ultimi 30 giorni", () => {
    const tiles = [
      { id: "ristoranti", kind: "fisso", name: "Ristoranti", items: [] },
      box("Tecnologia", 100, 120, 200, 300),
      box("Cibo", 2, 5),
      box("Viaggi", 10),
      box("Arte", 10),
    ];
    expect(ordinaPerAttivita(tiles, NOW).map((t) => t.name)).toEqual(["Ristoranti", "Cibo", "Arte", "Viaggi", "Tecnologia"]);
  });
  it("a pari attività recente vince chi ha più contenuti", () => {
    expect(ordinaPerAttivita([box("A", 100), box("B", 100, 200)], NOW).map((t) => t.name)).toEqual(["B", "A"]);
  });
});
