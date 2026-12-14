import { describe, expect, it } from "vitest";
import { avvioCompleto } from "./avvio.js";

const memoria = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
};

describe("avvioCompleto", () => {
  it("completo alla prima apertura del giorno, breve le altre volte", () => {
    const s = memoria();
    expect(avvioCompleto(s, "2026-12-14")).toBe(true);
    expect(avvioCompleto(s, "2026-12-14")).toBe(false);
    expect(avvioCompleto(s, "2026-12-15")).toBe(true);
  });
  it("senza memoria del telefono: completo", () => {
    expect(avvioCompleto(null, "2026-12-14")).toBe(true);
    const rotta = { getItem: () => { throw new Error("no"); }, setItem: () => {} };
    expect(avvioCompleto(rotta, "2026-12-14")).toBe(true);
  });
});
