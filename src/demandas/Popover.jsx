import React, { useLayoutEffect, useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { CSS_DEMANDAS } from "./estilo.js";

// Menu flutuante preso a um botão. Fica fora do card pra não ser cortado.
export default function Popover({ ancora, onFechar, rotulo, children }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ top: -9999, left: -9999 });

  useLayoutEffect(() => {
    if (!ancora || !ref.current) return;
    const a = ancora.getBoundingClientRect();
    const m = ref.current.getBoundingClientRect();
    const abaixo = a.bottom + 6 + m.height <= window.innerHeight - 8;
    setPos({
      top: abaixo ? a.bottom + 6 : Math.max(8, a.top - m.height - 6),
      left: Math.max(8, Math.min(a.left, window.innerWidth - m.width - 8)),
    });
  }, [ancora, children]);

  useEffect(() => {
    const fora = (e) => { if (ref.current && !ref.current.contains(e.target) && !ancora?.contains(e.target)) onFechar(); };
    const tecla = (e) => { if (e.key === "Escape") onFechar(); };
    const rolar = (e) => { if (!ref.current?.contains(e.target)) onFechar(); };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", tecla);
    window.addEventListener("scroll", rolar, true);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("scroll", rolar, true);
    };
  }, [ancora, onFechar]);

  return createPortal(
    <div className="dm" onClick={(e) => e.stopPropagation()}>
      <style>{CSS_DEMANDAS}</style>
      <div ref={ref} className="dm-pop" style={pos} role="dialog" aria-label={rotulo}>{children}</div>
    </div>,
    document.body
  );
}
