import React, { useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";

// Fora da tela inicial os avisos ficam aqui, para o conteúdo começar mais em cima.
//  avisos  [{ id, tone, text, label, onIr, onDispensar? }]
export default function SinoAvisos({ avisos }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => { if (!caixa.current?.contains(e.target)) setAberto(false); };
    const esc = (e) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  const nome = avisos.length === 0 ? "Nenhum aviso" : avisos.length === 1 ? "1 aviso" : avisos.length + " avisos";

  return (
    <div className="sino" ref={caixa}>
      <button
        type="button"
        className={"icon-circle" + (aberto ? " active" : "")}
        title={nome}
        aria-label={nome}
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
      >
        <Bell size={16} />
        {avisos.length > 0 && <span className="icon-badge">{avisos.length}</span>}
      </button>
      {aberto && (
        <div className="sino-pop">
          {avisos.length === 0 && <div className="topbar-search-empty">Nenhum aviso agora.</div>}
          {avisos.map((a) => (
            <div key={a.id} className={"sino-item tone-" + a.tone}>
              <i />
              <div>
                <p>{a.text}</p>
                <button type="button" className="sino-ir" onClick={() => { setAberto(false); a.onIr(); }}>{a.label}</button>
              </div>
              {a.onDispensar && (
                <button type="button" className="followup-dismiss" title="Remover notificação" aria-label="Remover notificação" onClick={a.onDispensar}>
                  <X size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
