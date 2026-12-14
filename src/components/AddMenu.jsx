// Tondo + nella barra in basso (uguale in ogni schermata): apre il foglio Salva
// (incolla e salva, link o testo, foto, video e file).
import { Plus } from "lucide-react";

export default function AddMenu({ onApri, grande = false }) {
  return (
    <div className="piu-barra" onMouseDown={(e) => e.preventDefault()}>
      <button type="button" className={`piu-tondo${grande ? " grande" : ""}`} aria-label="Salva qualcosa" aria-haspopup="dialog" onClick={() => onApri()}>
        <Plus className="h-6 w-6" strokeWidth={2.8} aria-hidden="true" />
      </button>
    </div>
  );
}
