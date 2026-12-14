import { describe, expect, it } from "vitest";
import { avvisoMolti, capisci, inizialeDaQuery, salvaTesto } from "./salva.js";

const finto = (items = []) => {
  const added = [];
  return { items, added, add: async (it) => (added.push(it), { id: `n${added.length}`, ...it }) };
};

describe("capisci", () => {
  it("vuoto, nota, link, link con testo, più link", () => {
    expect(capisci("  ").tipo).toBe("vuoto");
    expect(capisci("comprare il pane").tipo).toBe("nota");
    expect(capisci("https://a.it/x")).toMatchObject({ tipo: "link", url: "https://a.it/x", resto: "" });
    expect(capisci("www.sito.it").tipo).toBe("link");
    expect(capisci("Guarda questo! https://a.it/x")).toMatchObject({ tipo: "link", resto: "Guarda questo!" });
    expect(capisci("https://a.it/x\nhttps://b.it/y").tipo).toBe("molti");
  });
  it("un testo lungo con un link dentro resta una nota", () => {
    const t = `${"parola ".repeat(50)}https://a.it/x`;
    expect(capisci(t)).toMatchObject({ tipo: "nota", url: "https://a.it/x" });
  });
});

describe("salvaTesto", () => {
  it("link: da leggere, con il perché e il testo come nota", async () => {
    const a = finto();
    await salvaTesto(a, "Guarda https://www.instagram.com/reel/abc/", { perche: "ricetta" });
    expect(a.added[0]).toMatchObject({ url: "https://www.instagram.com/reel/abc/", type: "social", status: "processing", note: "ricetta\nGuarda" });
  });
  it("nota scritta da te", async () => {
    const a = finto();
    const r = await salvaTesto(a, "idea regalo");
    expect(r.creato).toBeTruthy();
    expect(a.added[0]).toMatchObject({ type: "note", note: "idea regalo", status: "saved", url: null });
  });
  it("più link: i doppioni si saltano", async () => {
    const a = finto([{ url: "https://a.it/x" }]);
    const r = await salvaTesto(a, "https://a.it/x https://b.it/y https://b.it/y/");
    expect(r).toEqual({ fatti: 1, doppi: 1, mancati: 0 });
    expect(avvisoMolti(r)).toBe("1 link salvato, 1 già presente");
  });
  it("vuoto: errore chiaro", async () => {
    await expect(salvaTesto(finto(), " ")).rejects.toThrow("Incolla un link o scrivi qualcosa.");
  });
});

it("inizialeDaQuery unisce url e testo", () => {
  expect(inizialeDaQuery(new URLSearchParams("text=Ciao%20https://a.it&title=T"))).toEqual({ testo: "Ciao https://a.it", titolo: "T" });
});
