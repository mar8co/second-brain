// Scheda di un elemento: copertina, titolo, link all'originale, riepilogo dell'AI
// e categorie/tag; il resto (dati tecnici, trascrizione, testo letto) è in
// "Dettagli", chiuso. Modifica ed Elimina sotto il riepilogo. Aperta da un box
// o dalla lista, lo swipe passa alla scheda vicina: la scheda segue il dito e
// la vicina entra di lato, già pronta.
import { messaggioStato } from "../lib/stato.js";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { CopyNote } from "../components/ItemCard.jsx";
import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";
import { Foglio } from "../components/Foglio.jsx";
import { copyText } from "../lib/clipboard.js";
import Stella from "../components/Stella.jsx";
import { BottoneIndietro, Page, Testata } from "../components/Layout.jsx";
import { AiBadge, ChipEditor, EmptyState, ErrorBox, StatusBadge, TypeIcon } from "../components/ui.jsx";
import { usePageColor } from "../hooks/usePageColor.js";
import { PAGE, detailBox, tenueSu } from "../lib/colors.js";
import { formatDate, typeLabel } from "../lib/format.js";
import { displayTitle } from "../lib/item.js";
import { displayHost } from "../lib/detect.js";
import { STATUSES, TYPES } from "../lib/constants.js";
import { isImage, isVideo } from "../lib/files.js";
import { leggiFileUrl, precarica, urlNoto, useCoverUrl } from "../lib/fileurl.js";
import { TRANSCRIPT_SOURCE, unreadFile } from "../lib/enrich.js";
import { formatVia } from "../lib/indirizzi.js";
import { eventsOf, mapsUrl, restaurantsOf } from "../lib/spots.js";
import { EventiDelContenuto } from "../components/Spots.jsx";
import { coloreGalleria, posizioneInGalleria, rimettiNellaGalleria, togliDallaGalleria, vicini } from "../lib/galleria.js";
import { arrivoDaCarosello, chiediEntrata, entrataScheda, useCarosello } from "../hooks/useCarosello.js";


export default function Detail({ id, archive, store, ai, back, navigate, toast }) {
  const item = archive.items.find((x) => x.id === id);
  const [editing, setEditing] = useState(false);
  // La scheda ha il colore dell'elemento, lo stesso della sua riga in Archivio.
  const colore = (it) => coloreGalleria(it.id) || detailBox(it, archive.items);
  const box = item ? colore(item) : null;
  usePageColor(box ? box.bg : PAGE.archive, { scuro: box?.fg === "#ffffff" });

  // Aperta da un box o dalla lista: lo swipe a sinistra/destra passa alla
  // scheda successiva/precedente.
  const { prev, next, pos, tot } = vicini(id);
  const prevItem = prev ? archive.items.find((x) => x.id === prev) || null : null;
  const nextItem = next ? archive.items.find((x) => x.id === next) || null : null;
  const pista = useRef(null);
  const eliminando = useRef(false);
  const { vai, vicine } = useCarosello(pista, {
    prev: prevItem?.id || null,
    next: nextItem?.id || null,
    onGo: (to) => navigate(`/elemento/${to}`, { replace: true }),
    enabled: Boolean(item) && !editing,
  });
  // Ripristinata con "Annulla": entra scivolando dal lato da cui era uscita.
  const [entra, setEntra] = useState(() => entrataScheda(id));
  // Arrivati con lo swipe, le frecce o "Annulla": si parte dall'inizio della scheda.
  useLayoutEffect(() => {
    if (arrivoDaCarosello() || entra) window.scrollTo(0, 0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Le copertine delle vicine si preparano subito, per uno swipe senza buchi.
  useEffect(() => {
    precarica(store, prevItem);
    precarica(store, nextItem);
  }, [store, prevItem?.id, nextItem?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!item) {
    return (
      <Page>
        <Testata onBack={() => back("/")} />
        {archive.loading ? null : (
          <EmptyState title="Elemento non trovato" action={<button type="button" className="bottone" onClick={() => navigate("/archivio")}>Vai all'archivio</button>}>
            Potrebbe essere stato eliminato.
          </EmptyState>
        )}
      </Page>
    );
  }

  if (editing) return <EditForm item={item} archive={archive} onDone={() => setEditing(false)} />;

  // Eliminazione subito, con "Annulla" per qualche secondo. Dalla galleria si
  // passa al successivo (o al precedente se era l'ultimo), scorrendo come con
  // lo swipe. "Annulla" rimette l'elemento al suo posto e lo riapre.
  const remove = () => {
    // Un doppio tocco mentre la scheda scorre via non elimina due volte.
    if (eliminando.current) return;
    eliminando.current = true;
    const posto = posizioneInGalleria(item.id);
    const elimina = (to) => {
      const undo = archive.removeSoon(item);
      togliDallaGalleria(item.id);
      const dopo = to ? `/elemento/${to}` : "/archivio";
      navigate(dopo, { replace: true });
      toast("Elemento eliminato", {
        action: {
          label: "Annulla",
          run: () => {
            if (!undo()) return;
            rimettiNellaGalleria(item.id, posto);
            // Ancora sulla scheda arrivata dopo l'eliminazione (o su un'altra
            // scheda): si torna a quella ripristinata.
            const qui = window.location.pathname;
            if (qui !== dopo && !qui.startsWith("/elemento/")) return;
            chiediEntrata(item.id, to && to === next ? "-" : "+");
            navigate(`/elemento/${item.id}`, { replace: true });
          },
        },
      });
    };
    if (!vai(nextItem ? "next" : "prev", { poi: elimina })) elimina(null);
  };

  return (
    <Page>
      {/* Niente barra in alto: Indietro sta sulla riga della stellina, con a
          destra le frecce e il menu "…" (Modifica, Rileggi, Copia link, Elimina). */}
      <div className="testata !min-h-0 !pb-1" aria-hidden="true" />
      <div ref={pista} className={`carosello${entra ? ` entra-da-${entra === "-" ? "sinistra" : "destra"}` : ""}`} onAnimationEnd={(e) => e.target === e.currentTarget && setEntra(null)}>
        {vicine && prevItem && <Anteprima lato="prima" item={prevItem} colore={colore(prevItem)} store={store} ai={ai} />}
        <Scheda item={item} store={store} ai={ai} archive={archive} back={back} toast={toast} pos={pos} tot={tot} hasPrev={Boolean(prevItem)} hasNext={Boolean(nextItem)} onNav={(dir) => vai(dir)} onRemove={remove} onEdit={() => setEditing(true)} />
        {vicine && nextItem && <Anteprima lato="dopo" item={nextItem} colore={colore(nextItem)} store={store} ai={ai} />}
      </div>
    </Page>
  );
}

// Scheda vicina che entra di lato durante lo swipe: la stessa scheda, da
// guardare soltanto (niente tocchi, nascosta ai lettori di schermo), sul suo
// colore.
function Anteprima({ lato, item, colore, store, ai }) {
  const { prev, next, pos, tot } = vicini(item.id);
  return (
    <div className={`anteprima-scheda ${lato} pieno${colore?.fg === "#ffffff" ? " pieno-scuro" : ""}`} style={{ "--sfondo": colore?.bg, "--tenue": tenueSu(colore?.bg) }} aria-hidden="true" inert="">
      <Scheda item={item} store={store} ai={ai} pos={pos} tot={tot} hasPrev={Boolean(prev)} hasNext={Boolean(next)} anteprima />
    </div>
  );
}

function Scheda({ item, store, ai, archive, back, toast, pos, tot, hasPrev, hasNext, onNav, onRemove, onEdit, anteprima = false }) {
  const [busy, setBusy] = useState(null);
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState(null);
  const [fileUrl, setFileUrl] = useState(() => urlNoto(item));
  const coverUrl = useCoverUrl(item);
  const [transcript, setTranscript] = useState("");
  const [openedAt] = useState(() => Date.now());
  const transcriptId = useId();

  useEffect(() => {
    let alive = true;
    if (item?.file_path) leggiFileUrl(store, item).then((u) => alive && setFileUrl(u));
    return () => {
      alive = false;
    };
  }, [item?.id, item?.file_path, store]); // eslint-disable-line react-hooks/exhaustive-deps

  const eventi = eventsOf([item]);
  const luoghi = restaurantsOf([item]).flatMap((r) => r.streets.map((a) => ({ r, a }))).slice(0, 12);

  const run = async (label, fn) => {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e.message || "Operazione non riuscita.");
    } finally {
      setBusy(null);
    }
  };

  const saveTranscript = () =>
    run("transcript", async () => {
      const saved = await archive.update(item.id, { extracted_text: transcript.trim(), text_source: TRANSCRIPT_SOURCE });
      if (ai) await archive.classify(saved || { ...item, extracted_text: transcript.trim(), text_source: TRANSCRIPT_SOURCE }, { apply: true });
      toast("Trascrizione salvata");
      setTranscript("");
    });

  // Scheda di memoria dell'AI: i dati vengono dal database, si mostrano solo testi.
  const points = (Array.isArray(item.ai?.points) ? item.ai.points : []).filter((p) => typeof p === "string" && p);
  const entities = (Array.isArray(item.ai?.entities) ? item.ai.entities : []).filter((e) => typeof e?.name === "string" && e.name);
  const aiCats = (item.ai?.categories || []).filter((c) => !(item.categories || []).includes(c));
  const aiTags = (item.ai?.tags || []).filter((t) => !(item.tags || []).includes(t));
  const acceptAi = (cats, tags) =>
    run("accept", () => archive.update(item.id, { categories: [...item.categories, ...cats], tags: [...item.tags, ...tags] }));

  const status = STATUSES[item.status] || STATUSES.saved;
  // "In elaborazione" da più di cinque minuti e mezzo (la trascrizione di un
  // video può durarne cinque): l'elaborazione si è interrotta, si può riprovare.
  const stale = item.status === "processing" && openedAt - new Date(item.updated_at).getTime() > 330_000;
  const showImage = item.file_path && isImage(item.file_mime) && fileUrl;
  // Immagine o PDF scansionato non ancora letti dall'AI: si può riprovare.
  const canReadFile = Boolean(ai && store.mode === "sync" && unreadFile(item));

  const site = item.site_name || (item.url ? displayHost(item.url) : TYPES[item.type]?.label);
  const reprocessable = ((item.url && !item.file_path) || canReadFile) && (item.status !== "processing" || stale);
  // Un solo "Rileggi": rilegge dalla fonte se si può, altrimenti rifà solo il
  // riepilogo dell'AI (al posto di Rianalizza, Rigenera e Proponi categorie).
  const puoRileggere = Boolean(reprocessable || (ai && item.status !== "processing"));
  const rileggi = () => run("rileggi", () => (reprocessable ? archive.reprocess(item) : archive.classify(item)));

  const showVideo = item.file_path && isVideo(item.file_mime) && fileUrl;
  const cover = showVideo ? (
    <video src={fileUrl} controls playsInline preload="metadata" className="w-full rounded-[18px] bg-[#0a0a0a]" aria-label={item.title || item.file_name || "Video salvato"} />
  ) : showImage ? (
    <img src={fileUrl} alt={item.title || item.file_name || "Immagine salvata"} className="w-full rounded-[18px]" />
  ) : coverUrl ? (
    <img src={coverUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="max-h-80 w-full rounded-[18px] object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
  ) : null;
  // Lo stato spiega cosa è andato storto solo quando qualcosa non è andato bene.
  const problem = item.status !== "analyzed" && item.status !== "saved";


  const Tag = anteprima ? "div" : "article";
  return (
    <Tag>
      <header>
        <p className="micro flex items-center gap-1.5 font-semibold">
          <TypeIcon type={item.type} className="h-3.5 w-3.5" />
          <span className="truncate">{site}</span>
          {tot > 1 && <span className="num ml-auto shrink-0 opacity-50">{pos} / {tot}</span>}
        </p>
        <h1 className="titolo-scheda mt-1.5">{displayTitle(item)}</h1>
        {(item.author || item.published_at) && (
          <p className="mt-2 font-semibold">
            {item.author && <>Pubblicato da <span className="font-extrabold">{item.author}</span></>}
            {item.published_at && <>{item.author ? " il " : "Pubblicato il "}{formatDate(item.published_at)}</>}
          </p>
        )}
      </header>

      {/* Lo stato in piccolo; la spiegazione solo se la lettura non è riuscita. */}
      <section aria-live="polite" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.92rem] font-semibold">
        {/* Stellina tutta a sinistra, frecce a destra, sulla stessa riga. */}
        <span className="flex items-center gap-2">
          <BottoneIndietro onClick={() => back("/")} />
          <Stella item={item} className="h-11 w-11 rounded-full border-[1.5px] border-inchiostro" size={17} />
        </span>
        <StatusBadge status={item.status} />
        <span className="ml-auto flex items-center gap-1.5">
          {(hasPrev || hasNext) && [["Precedente", "prev", hasPrev, ChevronLeft], ["Successivo", "next", hasNext, ChevronRight]].map(([l, dir, has, Ico]) => (
              <button key={l} type="button" aria-label={l} disabled={!has} onClick={() => onNav?.(dir)} className="grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-inchiostro opacity-60 disabled:opacity-15">
                <Ico className="h-[18px] w-[18px]" strokeWidth={2.5} aria-hidden="true" />
              </button>
            ))}
          <button type="button" className="tondo" aria-label="Altre azioni" aria-haspopup="dialog" onClick={() => setMenu(true)}>
            <Ellipsis className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
          </button>
        </span>
        {problem && <p className="order-last basis-full font-medium leading-snug">{messaggioStato(item.status_detail) || status.hint}</p>}
        {reprocessable && (problem || stale) && (
          <button type="button" className="link min-h-[44px]" disabled={!!busy} onClick={rileggi}>
            {busy === "rileggi" ? "Rileggo…" : "Rileggi"}
          </button>
        )}
      </section>

      {cover && <div className="mt-4">{cover}</div>}

      <div className="mt-5 space-y-3">
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="bottone largo">
            Apri l'originale <span aria-hidden="true">→</span>
          </a>
        )}
        {item.file_path && !isImage(item.file_mime) && (
          <a href={fileUrl || "#"} target="_blank" rel="noopener noreferrer" className="bottone chiaro largo" aria-disabled={!fileUrl}>
            Apri {item.file_name}
          </a>
        )}
      </div>

      {/* I locali citati con la via, uno per riga: nome · via, link a Maps. La
          località generica di un Reel ("Rome, Italy") non si mostra. */}
      {luoghi.length > 0 && (
        <ul className="righe mt-2 text-left text-[0.9rem] leading-snug">
          {luoghi.map(({ r, a }) => (
            <li key={`${r.key}|${a}`}>
              <a href={mapsUrl(r.name, formatVia(a))} target="_blank" rel="noopener noreferrer" className="flex items-start justify-between gap-3 py-2.5">
                <span><b className="font-extrabold">{r.name}</b> · {formatVia(a)}</span>
                <span aria-hidden="true" className="shrink-0 font-bold">↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {anteprima ? (
        item.note && (
          <section>
            <h2 className="sezione !items-center">La tua nota</h2>
            <p className="whitespace-pre-wrap text-[1.05rem] font-semibold leading-[1.38]">{item.note}</p>
          </section>
        )
      ) : (
        <NotaSulPosto key={item.id} item={item} archive={archive} toast={toast} />
      )}

      {/* Riepilogo dell'AI: sempre etichettato e da verificare */}
      {item.ai ? (
        <div className="mt-5">
          {/* Riepilogo e punti chiave in un solo blocco, il riepilogo per primo. */}
          <section className="rounded-[18px] bg-[var(--superficie)] p-4" data-riepilogo>
            <h2 className="sezione !mt-0">Riepilogo</h2>
            <AiBadge>{item.ai.applied ? "Categorie e tag assegnati dall'AI · da verificare" : "Generato dall'AI · da verificare"}</AiBadge>
            {item.ai.summary ? <p className="mt-2.5 font-medium leading-snug">{item.ai.summary}</p> : <p className="mt-2.5 font-medium text-tenue">Dati insufficienti per un riassunto.</p>}
            {points.length > 0 && (
              <>
                <h3 className="micro mt-4 font-bold">Punti chiave</h3>
                <ul className="righe mt-1">
                  {points.map((p, i) => <li key={i} className="py-1.5 font-semibold leading-snug">{p}</li>)}
                </ul>
              </>
            )}
          </section>
        </div>
      ) : puoRileggere && item.status !== "processing" ? (
        <button type="button" className="bottone chiaro largo mt-6" disabled={!!busy} onClick={rileggi}>
          {busy === "rileggi" ? "Rileggo…" : "Rileggi con l'AI"}
        </button>
      ) : null}

      {/* Categorie e tag senza titolo; le proposte dell'AI sono pillole da toccare. */}
      {(item.categories?.length > 0 || item.tags?.length > 0 || aiCats.length > 0 || aiTags.length > 0) && (
        <section className="mt-3" data-categorie>
          <ul className="flex flex-wrap gap-1.5" aria-label="Categorie e tag">
            {(item.categories || []).map((c) => <li key={c} className="pillola attiva">{c}</li>)}
            {(item.tags || []).map((t) => <li key={t} className="pillola">#{t}</li>)}
          </ul>
          <button type="button" className="link mt-1.5 text-[0.85rem]" onClick={onEdit}>Cambia categorie e tag</button>
          {(aiCats.length > 0 || aiTags.length > 0) && (
            <div className="mt-3">
              <p className="micro mb-1.5 font-semibold">Proposte dell'AI (tocca per aggiungere)</p>
              <div className="flex flex-wrap gap-1.5">
                {aiCats.map((c) => (
                  <button key={`c-${c}`} type="button" className="pillola" onClick={() => acceptAi([c], [])}>+ {c}</button>
                ))}
                {aiTags.map((t) => (
                  <button key={`t-${t}`} type="button" className="pillola" onClick={() => acceptAi([], [t])}>+ #{t}</button>
                ))}
              </div>
              <button type="button" className="link mt-1" onClick={() => acceptAi(aiCats, aiTags)}>
                Accetta tutte
              </button>
            </div>
          )}
        </section>
      )}
      <EventiDelContenuto events={eventi} />

      {menu && (
        <Foglio label="Altre azioni" onClose={() => setMenu(false)}>
          <div className="border-t border-riga">
            {[
              ["Modifica", onEdit],
              puoRileggere && ["Rileggi", rileggi],
              item.url && ["Copia link", async () => toast((await copyText(item.url)) ? "Link copiato" : "Copia non riuscita")],
              ["Elimina", onRemove, true],
            ]
              .filter(Boolean)
              .map(([label, fn, rosso]) => (
                <button
                  key={label}
                  type="button"
                  className={`flex min-h-[52px] w-full items-center border-b border-riga text-left text-[1.05rem] font-extrabold tracking-[-0.02em] ${rosso ? "text-[#e02a0d]" : ""}`}
                  disabled={!!busy}
                  onClick={() => {
                    setMenu(false);
                    fn();
                  }}
                >
                  {label}
                </button>
              ))}
          </div>
        </Foglio>
      )}

      {error && <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>}

      {/* Il resto, chiuso: dati tecnici, descrizione, trascrizione e testo letto. */}
      <details className="group mt-6 border-y-[1.5px] border-inchiostro">
        <Riassunto>Dettagli</Riassunto>
        <div className="space-y-5 pb-5">
          <div className="griglia-dati">
            <div className="min-w-0">
              <span className="micro mb-1 block">Tipo</span>
              <b className="truncate">{typeLabel(item.type)}</b>
            </div>
            <div className="min-w-0">
              <span className="micro mb-1 block">Salvato il</span>
              <b className="num">{formatDate(item.created_at)}</b>
            </div>
            {item.processed_at && (
              <div className="min-w-0">
                <span className="micro mb-1 block">Analizzato il</span>
                <b className="num">{formatDate(item.processed_at, true)}</b>
              </div>
            )}
          </div>
          {item.url && <p className="micro break-all">{item.final_url && item.final_url !== item.url ? `Indirizzo finale: ${item.final_url}` : item.url}</p>}

          {item.description && (
            <div>
              <h3 className="micro mb-1 font-semibold">Descrizione {item.text_source && item.text_source !== "inserito da te" ? "(dalla fonte)" : ""}</h3>
              <p className="whitespace-pre-wrap font-medium leading-snug">{item.description}</p>
            </div>
          )}

          {entities.length > 0 && (
            <div>
              <h3 className="micro mb-1.5 font-semibold">Persone, luoghi e altro</h3>
              <ul className="flex flex-wrap gap-1.5">
                {entities.map((e, i) => (
                  <li key={i} className="cartellino text-[0.78rem]">{e.name}{typeof e.kind === "string" && e.kind && e.kind !== "altro" ? <span className="font-medium opacity-70">· {e.kind}</span> : null}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Il riquadro per incollare la trascrizione solo se la lettura non è riuscita. */}
          {item.url && item.type !== "file" && (problem || !item.extracted_text) && (
            <div>
              <h3 className="micro mb-1 font-semibold">Trascrizione del video</h3>
              <p className="text-[0.92rem] font-medium leading-snug text-tenue">
                Reel, TikTok, video di Facebook e YouTube vengono trascritti in automatico dal link, e i caroselli letti slide per slide (solo post pubblici). Se non è stato possibile, premi Rileggi oppure incolla qui il testo.
              </p>
              <label htmlFor={transcriptId} className="sr-only">Testo della trascrizione</label>
              <textarea id={transcriptId} className="campo mt-2 min-h-[110px]" placeholder="Incolla la trascrizione…" value={transcript} onChange={(e) => setTranscript(e.target.value)} />
              <button type="button" className="bottone chiaro largo mt-3" disabled={!!busy || !transcript.trim()} onClick={saveTranscript}>
                {busy === "transcript" ? "Salvo…" : "Salva trascrizione"}
              </button>
            </div>
          )}

          {item.extracted_text && (
            <div>
              <h3 className="micro mb-1 font-semibold">
                Testo estratto · fonte: {item.text_source || "sconosciuta"} · <span className="num">{item.extracted_text.length.toLocaleString("it-IT")}</span> caratteri
              </h3>
              <p className="max-h-[50vh] overflow-auto whitespace-pre-wrap text-[0.92rem] font-medium leading-snug">{item.extracted_text}</p>
            </div>
          )}


        </div>
      </details>
    </Tag>
  );
}

// Riga che apre e chiude una parte lunga: "+" chiusa, "−" aperta.
function Riassunto({ children }) {
  return (
    <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 py-2 font-extrabold tracking-[-0.02em] [&::-webkit-details-marker]:hidden">
      <span>{children}</span>
      <span aria-hidden="true" className="text-[1.3rem] font-bold leading-none">
        <span className="group-open:hidden">+</span>
        <span className="hidden group-open:inline">−</span>
      </span>
    </summary>
  );
}

function EditForm({ item, archive, onDone }) {
  // Si parte dal titolo che si vede (anche quello scritto dall'AI).
  const shown = (!item.ai?.titolo_manuale && typeof item.ai?.titolo === "string" && item.ai.titolo.trim()) || item.title || "";
  const [title, setTitle] = useState(shown);
  const [description, setDescription] = useState(item.description || "");
  const [type, setType] = useState(item.type);
  const [categories, setCategories] = useState(item.categories || []);
  const [tags, setTags] = useState(item.tags || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Titolo cambiato a mano: vale quello, non più il titolo dell'AI.
      const manual = title.trim() !== shown.trim();
      await archive.update(item.id, {
        ...(manual ? { title: title.trim() || null, ...(item.ai ? { ai: { ...item.ai, titolo_manuale: true } } : {}) } : {}),
        description: description.trim() || null, type, categories, tags });
      onDone();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Page>
      <Testata onBack={onDone} />
      <h1 className="titolo-home">Modifica</h1>
      <form onSubmit={save} className="space-y-6">
        <div>
          <label htmlFor="ed-title" className="etichetta">Titolo</label>
          <input id="ed-title" className="campo" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="ed-desc" className="etichetta">Descrizione</label>
          <textarea id="ed-desc" className="campo min-h-[90px]" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <fieldset>
          <legend className="etichetta">Tipo</legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {Object.entries(TYPES).map(([k, t]) => (
              <button key={k} type="button" aria-pressed={type === k} className={`pillola${type === k ? " attiva" : ""}`} onClick={() => setType(k)}>
                <TypeIcon type={k} className="h-4 w-4" /> {t.label}
              </button>
            ))}
          </div>
        </fieldset>
        {/* Le categorie proposte sono solo quelle già usate nell'archivio. */}
        <ChipEditor label="Categorie" values={categories} onChange={setCategories} suggestions={archive.categories} placeholder="Scegli o scrivi e premi Invio" />
        <ChipEditor label="Tag" values={tags} onChange={setTags} lowercase suggestions={item.ai?.tags || []} placeholder="Scrivi e premi Invio" />
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="bottone chiaro" onClick={onDone}>Annulla</button>
          <button type="submit" className="bottone" disabled={saving}>{saving ? "Salvo…" : "Salva modifiche"}</button>
        </div>
      </form>
    </Page>
  );
}

// La tua nota, scritta direttamente nella scheda: si salva quando esci dal
// campo e dopo un secondo di pausa nella scrittura (su iPhone l'app può
// chiudersi con la tastiera aperta).
function NotaSulPosto({ item, archive, toast }) {
  const [testo, setTesto] = useState(item.note || "");
  const salvato = useRef(item.note || "");
  const timer = useRef(null);
  const daDire = useRef(false);
  const id = useId();
  const salva = async (avvisa) => {
    clearTimeout(timer.current);
    const v = testo.trim();
    if (v === salvato.current.trim()) {
      // Già salvata durante la pausa: l'avviso arriva uscendo dal campo.
      if (avvisa && daDire.current) toast(v ? "Nota salvata" : "Nota tolta");
      if (avvisa) daDire.current = false;
      return;
    }
    salvato.current = v;
    try {
      await archive.update(item.id, { note: v || null });
      daDire.current = !avvisa;
      if (avvisa) toast(v ? "Nota salvata" : "Nota tolta");
    } catch {
      salvato.current = "";
      toast("Nota non salvata: riprova");
    }
  };
  useEffect(() => {
    if (testo.trim() === salvato.current.trim()) return undefined;
    timer.current = setTimeout(() => salva(false), 1000);
    return () => clearTimeout(timer.current);
  }, [testo]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section data-nota>
      <h2 className="sezione !items-center">
        <label htmlFor={id}>La tua nota</label>
        {testo.trim() && <CopyNote text={testo.trim()} />}
      </h2>
      <textarea
        id={id}
        className="campo min-h-[88px] text-[1.05rem] font-semibold leading-[1.38]"
        value={testo}
        placeholder="Aggiungi una nota per ritrovarlo"
        onChange={(e) => setTesto(e.target.value)}
        onBlur={() => salva(true)}
        maxLength={20000}
      />
    </section>
  );
}
