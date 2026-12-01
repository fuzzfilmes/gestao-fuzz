import React, { useCallback, useState } from "react";
import { ChevronDown, Link2 } from "lucide-react";
import Popover from "./Popover.jsx";
import { corDoStatus, estiloStatus } from "./cores.js";
import { linkSeguro } from "../equipe/util.js";

// Abre e fecha um menu preso ao botão clicado.
export function useMenu() {
  const [ancora, setAncora] = useState(null);
  const fechar = useCallback(() => setAncora(null), []);
  const alternar = (e) => { e.stopPropagation(); const alvo = e.currentTarget; setAncora((a) => (a === alvo ? null : alvo)); };
  return { ancora, fechar, alternar };
}

function Formulario({ inicial, rotulo, tipo, onSalvar, onFechar }) {
  const [valor, setValor] = useState(inicial || "");
  // stopPropagation: este formulário abre por cima do da demanda e o "salvar" dele
  // não pode subir (o React repassa o evento mesmo ele estando fora, na página).
  return (
    <form onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); onSalvar(valor.trim()); onFechar(); }}>
      <label>{rotulo}
        <input type={tipo === "date" ? "date" : "text"} value={valor} onChange={(e) => setValor(e.target.value)} autoFocus placeholder={tipo === "date" ? "" : "https://…"} />
      </label>
      <div className="dm-pop-acoes">
        {inicial ? <button type="button" onClick={() => { onSalvar(""); onFechar(); }}>{tipo === "date" ? "Usar o do projeto" : "Apagar"}</button> : null}
        <button type="submit" className="forte">Salvar</button>
      </div>
    </form>
  );
}
export { Formulario };

const CURTOS = { "Aguardando aprovação": "Aguardando", "Alteração solicitada": "Alteração" };

// Pílula de status. Quando editável, abre o seletor (que também permite mexer no link).
export function ChipStatus({ status, lista, onMudar, onEditarLink, rotulo, grande }) {
  const menu = useMenu();
  const [editandoLink, setEditandoLink] = useState(false);
  // Nas pílulas estreitas do formulário, os dois nomes longos ficam abreviados (como no mockup).
  const texto = (grande && CURTOS[status]) || status || "Sem status";
  const conteudo = <><i aria-hidden="true" />{texto}</>;
  if (!onMudar) return <span className={"dm-chip" + (grande ? " cresce" : "")} style={estiloStatus(status, lista)}>{grande ? <span>{conteudo}</span> : conteudo}</span>;
  return (
    <>
      <button
        type="button"
        className={"dm-chip" + (grande ? " cresce" : "")}
        style={estiloStatus(status, lista)}
        aria-label={rotulo + ": " + (status || "sem status") + ". Mudar"}
        aria-haspopup="true"
        onClick={(e) => { setEditandoLink(false); menu.alternar(e); }}
      >
        {grande ? <><span>{conteudo}</span><ChevronDown size={14} /></> : conteudo}
      </button>
      {menu.ancora && (
        <Popover ancora={menu.ancora} onFechar={menu.fechar} rotulo={rotulo}>
          {editandoLink ? (
            <Formulario inicial={onEditarLink.valor} rotulo="Link" onSalvar={onEditarLink.salvar} onFechar={menu.fechar} />
          ) : (
            <>
              {lista.map((s) => (
                <button type="button" key={s.nome} onClick={() => { menu.fechar(); if (s.nome !== status) onMudar(s.nome); }}>
                  <i style={{ background: corDoStatus(s.nome, lista).dot }} />{s.nome}{s.nome === status ? " ✓" : ""}
                </button>
              ))}
              {onEditarLink?.valor ? (
                <>
                  <hr />
                  <button type="button" onClick={() => setEditandoLink(true)}><Link2 size={14} />Editar ou apagar o link</button>
                </>
              ) : null}
            </>
          )}
        </Popover>
      )}
    </>
  );
}

// Ícone de link: cinza e tracejado quando vazio (clique cola o link), verde quando
// preenchido (clique abre em outra aba).
export function BotaoLink({ link, onSalvar, nome }) {
  const menu = useMenu();
  const seguro = linkSeguro(link);
  if (seguro) {
    return (
      <a className="dm-link cheio" href={seguro} target="_blank" rel="noopener noreferrer" aria-label={"Abrir link — " + nome} title="Abrir link" onClick={(e) => e.stopPropagation()}>
        <Link2 size={15} />
      </a>
    );
  }
  return (
    <>
      <button type="button" className="dm-link" disabled={!onSalvar} aria-label={(onSalvar ? "Adicionar link — " : "Sem link — ") + nome} title={onSalvar ? "Adicionar link" : "Sem link"} onClick={menu.alternar}>
        <Link2 size={15} />
      </button>
      {menu.ancora && (
        <Popover ancora={menu.ancora} onFechar={menu.fechar} rotulo="Adicionar link">
          <Formulario inicial={link} rotulo={"Link — " + nome} onSalvar={onSalvar} onFechar={menu.fechar} />
        </Popover>
      )}
    </>
  );
}
