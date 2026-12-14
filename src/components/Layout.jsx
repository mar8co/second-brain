import { useState } from "react";
import { flushSync } from "react-dom";
import AddMenu from "./AddMenu.jsx";

// Struttura della pagina: intestazione, contenuto, barra in basso.
// Il titolo della pagina non sta nell'intestazione: è il primo elemento della
// pagina, enorme.

// Un solo Indietro in tutta l'app: tondo da 44 px con la freccia.
export function BottoneIndietro({ onClick, className = "" }) {
  return (
    <button type="button" onClick={onClick} className={`tondo text-[1.7rem] font-semibold ${className}`} aria-label="Indietro">
      <span aria-hidden="true" className="-mt-1 -translate-x-px">‹</span>
    </button>
  );
}

export function Testata({ onBack, left, right }) {
  return (
    <header className="testata">
      {onBack ? (
        <BottoneIndietro onClick={onBack} />
      ) : (
        left || <span />
      )}
      {right && <div className="flex items-center gap-2">{right}</div>}
    </header>
  );
}

const TABS = [
  ["/", "Chat"],
  ["/archivio", "Archivio"],
];

// Pillola nera flottante al centro con la scheda attiva accesa in chiaro (solo parole);
// a destra, in ogni schermata, il tondo + per aggiungere foto, file, link o note.
export function BottomNav({ path, navigate, archive, toast }) {
  const suChat = path === "/" || path === "/chiedi";
  // Scheda da cui si è partiti: aprendo una fonte dalla Chat resta accesa Chat,
  // aprendo un contenuto dall'Archivio resta accesa Archivio.
  const [partenza, setPartenza] = useState("archivio");
  const ora = suChat ? "chat" : path === "/archivio" ? "archivio" : partenza;
  if (ora !== partenza) setPartenza(ora);
  const chat = ora === "chat";
  return (
    <div className="barra-in-basso bottom-nav">
      <span aria-hidden="true" />
      <nav aria-label="Navigazione principale" className="schede">
        {TABS.map(([to, label]) => {
          const active = to === "/" ? chat : !chat; // le pagine interne restano sulla scheda di partenza
          return (
            <a
              key={to}
              href={to}
              onClick={(e) => {
                e.preventDefault();
                if (active && (to === "/" ? suChat : path === to)) return;
                cambiaScheda(() => navigate(to), to === "/" ? "indietro" : "avanti");
              }}
              aria-current={active ? "page" : undefined}
            >
              {label}
            </a>
          );
        })}
      </nav>
      <div className="barra-piu">{path !== "/aggiungi" && <AddMenu archive={archive} navigate={navigate} toast={toast} grande dalDestra />}</div>
    </div>
  );
}

// Passaggio tra Chat e Archivio: la pagina nuova entra scorrendo di lato
// (Archivio da destra, Chat da sinistra) mentre la vecchia esce, con la barra in
// basso ferma. Dove il browser non lo sa fare (o con "riduci movimento") si
// cambia pagina come prima.
function cambiaScheda(vai, verso) {
  const fermo = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || fermo) return vai();
  const root = document.documentElement;
  root.dataset.verso = verso;
  const t = document.startViewTransition(() => flushSync(vai));
  t.finished.finally(() => {
    if (root.dataset.verso === verso) delete root.dataset.verso;
  });
}

export function Page({ children }) {
  return <main className="pagina">{children}</main>;
}
