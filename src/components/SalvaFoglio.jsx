// Foglio "Salva", aperto dal + in ogni schermata: incolla e salva in un tocco,
// oppure un campo unico per link o testo, oppure foto, video e file.
// Titolo, categorie e tag li mette l'AI; si correggono dalla scheda.
import { useRef, useState } from "react";
import { ClipboardPaste, FileText } from "lucide-react";
import { Foglio } from "./Foglio.jsx";
import FilePreview from "./FilePreview.jsx";
import { ErrorBox } from "./ui.jsx";
import { ACCEPTED_MIME } from "../lib/constants.js";
import { mergeFiles } from "../lib/upload.js";
import { displayHost } from "../lib/detect.js";
import { avvisoMolti, capisci, salvaTesto } from "../lib/salva.js";

export default function SalvaFoglio({ archive, navigate, toast, iniziale = {}, onClose }) {
  const [testo, setTesto] = useState(iniziale.testo || "");
  const [perche, setPerche] = useState("");
  const [errore, setErrore] = useState(null);
  const [salvo, setSalvo] = useState(false);
  const [file, setFile] = useState(null);
  const campo = useRef(null);
  const scegli = useRef(null);
  const c = capisci(testo);

  const salva = async (valore) => {
    setErrore(null);
    setSalvo(true);
    try {
      const r = await salvaTesto(archive, valore, { perche, titolo: iniziale.titolo || "" });
      if (r.creato) {
        toast("Salvato nell'archivio");
        onClose();
        navigate(`/elemento/${r.creato.id}`);
        return;
      }
      toast(avvisoMolti(r));
      if (r.mancati && !r.fatti) {
        setErrore("Salvataggio non riuscito: riprova.");
        return setSalvo(false);
      }
      onClose();
      navigate("/archivio");
    } catch (e) {
      setErrore(e.message || "Salvataggio non riuscito: riprova.");
      setSalvo(false);
    }
  };

  // Incolla e salva: legge gli appunti e salva subito. Se il telefono non lo
  // permette (o sono vuoti) il cursore va nel campo, senza errori.
  const incollaESalva = async () => {
    let t = "";
    try {
      t = (await navigator.clipboard.readText()).trim();
    } catch {
      /* appunti non leggibili: si scrive nel campo */
    }
    if (!t) return campo.current?.focus();
    setTesto(t);
    salva(t);
  };

  const pick = (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (files.length) setFile(mergeFiles([], files));
  };

  if (file) return <FilePreview initial={file} archive={archive} toast={toast} onClose={onClose} />;

  const aiuto =
    c.tipo === "molti" ? <><strong className="font-bold text-inchiostro">{c.urls.length} link</strong>: li salvo uno per uno, i doppioni li salto.</>
    : c.tipo === "link" ? <>Link da <strong className="font-bold text-inchiostro">{displayHost(c.url)}</strong>: leggo titolo e testo pubblici dopo il salvataggio.</>
    : c.tipo === "nota" ? "La salvo come nota."
    : "Un link (articoli, Reel, video, posti su Maps) o un testo da ricordare.";

  return (
    <Foglio label="Salva" onClose={onClose}>
      <h2 className="domanda-titolo">Salva</h2>
      <input ref={scegli} type="file" accept={[...ACCEPTED_MIME, ".md", ".heic", "image/*", "video/*"].join(",")} multiple hidden aria-label="Scegli foto, video o file" onChange={pick} />
      <button type="button" className="bottone grande-azione mt-4 gap-2" onClick={incollaESalva} disabled={salvo}>
        <ClipboardPaste className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" /> Incolla e salva
      </button>
      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          salva(testo);
        }}
      >
        <div>
          <label htmlFor="salva-testo" className="etichetta">Link o testo</label>
          <textarea
            id="salva-testo"
            ref={campo}
            rows={testo.includes("\n") || testo.length > 60 ? 4 : 2}
            autoCapitalize="sentences"
            className="campo resize-none"
            placeholder="Incolla un link o scrivi una nota"
            value={testo}
            maxLength={20000}
            onChange={(e) => setTesto(e.target.value)}
            onKeyDown={(e) => {
              // Con un link, Invio salva; in una nota va a capo.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (c.tipo === "link" || c.tipo === "molti")) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            aria-describedby="salva-aiuto"
          />
          <p id="salva-aiuto" className="micro mt-1.5 text-[0.8rem]">{aiuto}</p>
        </div>
        {(c.tipo === "link" || c.tipo === "molti") && (
          <div>
            <label htmlFor="salva-perche" className="etichetta">Perché lo salvi? (facoltativo)</label>
            <input id="salva-perche" className="campo" value={perche} onChange={(e) => setPerche(e.target.value)} placeholder="Es. ricetta da provare" maxLength={2000} autoComplete="off" />
          </div>
        )}
        {errore && <ErrorBox>{errore}</ErrorBox>}
        <button type="submit" className="bottone w-full" disabled={salvo || c.tipo === "vuoto"}>
          {salvo ? "Salvo…" : "Salva"}
        </button>
      </form>
      <button type="button" className="mt-4 flex min-h-[52px] w-full items-center gap-3 border-t-[1.5px] border-inchiostro pt-2 text-left text-[0.95rem] font-extrabold tracking-[-0.02em]" onClick={() => scegli.current?.click()}>
        <FileText className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden="true" /> Foto, video o file
      </button>
    </Foglio>
  );
}
