import { describe, expect, it } from "vitest";
import { tenueSu } from "./colors.js";

// Valori di src/index.css (:root).
const SFONDI = {
  "var(--rosso)": "#ff3b1c",
  "var(--giallo)": "#ffd60a",
  "var(--verde)": "#22b35e",
  "var(--rosa)": "#ffb5d0",
  "var(--arancio)": "#ff7a1a",
  "var(--grigio)": "#c9c5bd",
  "var(--sabbia)": "#dccdb2",
  "#0a0a0a": "#0a0a0a",
};

const lum = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrasto = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe("testo secondario pieno", () => {
  it("su ogni sfondo colorato ha almeno 4,5:1", () => {
    for (const [nome, hex] of Object.entries(SFONDI)) expect(contrasto(tenueSu(nome), hex), nome).toBeGreaterThanOrEqual(4.5);
  });
  it("sul blu è bianco come il testo", () => {
    expect(tenueSu("var(--blu)")).toBe("#ffffff");
  });
});
