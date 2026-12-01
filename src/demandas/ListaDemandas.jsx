import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, Eye, Filter, GripVertical, MoreHorizontal, Pencil, Plus, Search } from "lucide-react";
import Popover from "./Popover.jsx";
import { BotaoLink, ChipStatus, useMenu } from "./Controles.jsx";
import { corDoStatus, prazoCurto } from "./cores.js";
import { CSS_DEMANDAS } from "./estilo.js";
import Retorno from "../equipe/Retorno.jsx";
import {
  cortesVisiveis, entregasDe, getUrgencia, videosComStatus,
  STATUS_AGUARDANDO, STATUS_ALTERACAO, STATUS_APROVADO, STATUS_FINALIZADA, STATUS_STANDBY,
} from "../lib/trabalhos.js";
import { hojeISO } from "../equipe/util.js";

// Lista de demandas, a mesma para o dono e para a equipe. O que cada um pode fazer vem
// em "acoes": sem a ação, o controle fica só para consulta.

const PILULAS = [
  { id: "todas", nome: "Todas", passa: (d) => d.status !== STATUS_FINALIZADA },
  { id: "andamento", nome: "Em andamento", passa: (d) => d.status === "Em andamento" },
  {
    id: "aprovacao",
    nome: "Aguardando aprovação",
    passa: (d) => d.status !== STATUS_FINALIZADA && (d.status === STATUS_AGUARDANDO || entregasDe(d).some((e) => e.status === STATUS_AGUARDANDO)),
  },
  { id: "atrasadas", nome: "Atrasadas", passa: (d) => getUrgencia(d).tone === "late" },
  { id: "finalizadas", nome: "Finalizadas", passa: (d) => d.status === STATUS_FINALIZADA },
];

const SITUACAO_PRAZO = { done: "Concluído", late: "Atrasado", urgent: "Urgente", ok: "No prazo", wait: "Aguardando cliente", approved: "Aprovado", standby: "Em pausa", neutral: "" };

function Progresso({ d, lista }) {
  const entregas = entregasDe(d);
  const estados = (entregas.length ? entregas.map((e) => e.status) : [d.status]).map((s) => corDoStatus(s, lista)).sort((a, b) => a.ordem - b.ordem);
  const finais = entregas.filter((e) => e.status === STATUS_FINALIZADA).length;
  const aprovadas = entregas.filter((e) => e.status === STATUS_APROVADO).length;
  const aguardando = entregas.filter((e) => e.status === STATUS_AGUARDANDO).length;
  const texto = entregas.length
    ? [
        finais + " de " + entregas.length + (entregas.length === 1 ? " entregue" : " entregues"),
        aprovadas ? aprovadas + (aprovadas === 1 ? " aprovado" : " aprovados") : "",
        aguardando ? aguardando + " em aprovação" : "",
      ].filter(Boolean).join(" · ")
    : "Sem lista de vídeos";
  return (
    <div className="dm-progresso">
      <div className="dm-barra" aria-hidden="true">{estados.map((c, i) => <i key={i} style={{ background: c.barra }} />)}</div>
      <span>{texto}</span>
    </div>
  );
}

function Celula({ d, entrega, lista, acoes, respondivel }) {
  const alvo = { demandaId: d.id, itemId: entrega.itemId, parte: entrega.parte };
  const podeEditar = !!acoes.entrega;
  return (
    <div className="dm-celula">
      <div className="dm-celula-topo">
        <ChipStatus
          status={entrega.status}
          lista={lista}
          rotulo={(entrega.parte === "cortes" ? "Status dos cortes de " : "Status de ") + entrega.nome.replace("Cortes — ", "")}
          onMudar={podeEditar ? (status) => acoes.entrega(alvo, { status }) : null}
          onEditarLink={podeEditar ? { valor: entrega.link, salvar: (link) => acoes.entrega(alvo, { link }) } : null}
        />
        <BotaoLink link={entrega.link} nome={entrega.nome} onSalvar={podeEditar && acoes.temLink ? (link) => acoes.entrega(alvo, { link }) : null} />
      </div>
      {respondivel && (
        <div className="dm-respostas">
          <button type="button" className="ok" onClick={() => acoes.responder({ ...alvo, nome: entrega.nome }, "aprovar")}><Check size={12} />Aprovar</button>
          <button type="button" className="ajuste" onClick={() => acoes.responder({ ...alvo, nome: entrega.nome }, "alterar")}><Pencil size={12} />Pedir alteração</button>
        </div>
      )}
    </div>
  );
}

function Projeto({ d, nomeCliente, lista, acoes, aberta, alternar, destaque, arrasto }) {
  const menu = useMenu();
  const entregas = entregasDe(d);
  const temVideos = (d.itens || []).length > 0;
  const cortes = cortesVisiveis(d);
  const urg = getUrgencia(d);
  const somenteConsulta = !acoes.editar;
  const respondeSemVideos = !temVideos && !!acoes.responder && videosComStatus([d], [STATUS_AGUARDANDO, STATUS_ALTERACAO]).length > 0;
  const podeResponder = (status) => !!acoes.responder && d.status !== STATUS_FINALIZADA && d.status !== STATUS_STANDBY && (status === STATUS_AGUARDANDO || status === STATUS_ALTERACAO);
  const ref = useRef(null);
  const cliente = nomeCliente(d);
  const sub = [cliente && cliente !== "—" ? cliente : "", d.tipo].filter(Boolean).join(" · ");

  return (
    <section
      ref={ref}
      className={"dm-projeto" + (destaque ? " alvo" : "")}
      aria-label={d.projeto}
      onDragOver={(e) => { if (arrasto.demanda) e.preventDefault(); }}
      onDrop={(e) => { if (arrasto.demanda) { e.preventDefault(); acoes.reordenarDemandas(arrasto.demanda, d.id); arrasto.setDemanda(null); } }}
    >
      <div className="dm-cab">
        {acoes.reordenarDemandas && (
          <span className="dm-arrastar" draggable onDragStart={() => arrasto.setDemanda(d.id)} onDragEnd={() => arrasto.setDemanda(null)} title="Arrastar para reordenar"><GripVertical size={14} /></span>
        )}
        {temVideos || respondeSemVideos ? (
          <button type="button" className="dm-icone" aria-expanded={aberta} aria-label={(aberta ? "Recolher " : "Expandir ") + d.projeto} onClick={alternar}>
            {aberta ? <ChevronDown size={19} /> : <ChevronRight size={19} />}
          </button>
        ) : <span />}
        <div className="dm-nomes">
          <h3>{d.projeto || "(sem nome)"}</h3>
          <p>{sub}</p>
        </div>
        <Progresso d={d} lista={lista} />
        <div className="dm-status-col">
          <ChipStatus status={d.status} lista={lista} rotulo={"Status de " + d.projeto} onMudar={!temVideos && acoes.status ? (s) => acoes.status(d, s) : null} />
          {temVideos && d.status === STATUS_APROVADO && acoes.finalizar && (
            <button type="button" className="dm-finalizar" onClick={() => acoes.finalizar(d)}>Finalizar demanda</button>
          )}
        </div>
        <div className="dm-prazo">
          <span>{prazoCurto(d.dataEntrega)}</span>
          <small className={urg.tone}>{SITUACAO_PRAZO[urg.tone]}</small>
        </div>
        <div className="dm-acoes">
          {somenteConsulta ? (
            <button type="button" className="dm-icone borda" aria-label={"Ver detalhes de " + d.projeto} title="Ver detalhes" onClick={() => acoes.detalhes(d)}><Eye size={17} /></button>
          ) : (
            <>
              <button type="button" className="dm-icone borda" aria-label={"Editar demanda " + d.projeto} title="Editar demanda" onClick={() => acoes.editar(d)}><Pencil size={16} /></button>
              <button type="button" className="dm-icone borda" aria-label={"Mais ações de " + d.projeto} title="Mais ações" onClick={menu.alternar}><MoreHorizontal size={17} /></button>
              {menu.ancora && (
                <Popover ancora={menu.ancora} onFechar={menu.fechar} rotulo="Mais ações">
                  {d.status !== STATUS_FINALIZADA && <button type="button" onClick={() => { menu.fechar(); acoes.finalizar(d); }}>Finalizar demanda</button>}
                  {acoes.standby && (
                    <button type="button" onClick={() => { menu.fechar(); acoes.standby(d, d.status !== STATUS_STANDBY); }}>
                      {d.status === STATUS_STANDBY ? "Retomar" : "Colocar em Standby"}
                    </button>
                  )}
                  <hr />
                  <button type="button" className="perigo" onClick={() => { menu.fechar(); acoes.excluir(d); }}>Excluir demanda</button>
                </Popover>
              )}
            </>
          )}
        </div>
      </div>

      {!temVideos && d.retornoEm && (
        <div className="dm-cab-retorno"><Retorno status={d.status} retorno={d.retorno} retornoPor={d.retornoPor} retornoEm={d.retornoEm} /></div>
      )}
      {aberta && respondeSemVideos && (
        <div className="dm-cab-retorno">
          <div className="dm-respostas">
            <button type="button" className="ok" onClick={() => acoes.responder({ demandaId: d.id, itemId: "", parte: "video", nome: d.projeto }, "aprovar")}><Check size={12} />Aprovar</button>
            <button type="button" className="ajuste" onClick={() => acoes.responder({ demandaId: d.id, itemId: "", parte: "video", nome: d.projeto }, "alterar")}><Pencil size={12} />Pedir alteração</button>
          </div>
        </div>
      )}

      {aberta && temVideos && (
        <>
          <div className="dm-videos">
            <div className={"dm-grade" + (cortes ? " com-cortes" : "")}>
              <div className="dm-linha cab">
                <span>{cortes ? "Convidada" : "Vídeo"}</span>
                <span>{cortes ? "Episódio" : "Status"}</span>
                {cortes && <span>Cortes</span>}
              </div>
              {d.itens.map((it, i) => {
                const doItem = entregas.filter((e) => e.itemId === it.id);
                const video = doItem.find((e) => e.parte === "video");
                const corte = doItem.find((e) => e.parte === "cortes");
                // A data só aparece quando o vídeo tem prazo próprio, diferente do projeto.
                const etiquetas = doItem
                  .filter((e) => e.prazoProprio && e.prazoProprio !== d.dataEntrega)
                  .map((e) => ({
                    chave: e.parte,
                    texto: (e.parte === "cortes" ? "cortes " : "") + prazoCurto(e.prazoProprio),
                    atrasado: e.prazoProprio < hojeISO() && e.status !== STATUS_FINALIZADA && e.status !== STATUS_APROVADO,
                  }));
                return (
                  <div
                    className="dm-linha"
                    key={it.id}
                    onDragOver={(e) => { if (arrasto.video) { e.preventDefault(); e.stopPropagation(); } }}
                    onDrop={(e) => { if (arrasto.video) { e.preventDefault(); e.stopPropagation(); acoes.reordenarVideos(d.id, arrasto.video, it.id); arrasto.setVideo(null); } }}
                  >
                    {acoes.reordenarVideos && (
                      <span className="dm-arrastar" draggable onDragStart={(e) => { e.stopPropagation(); arrasto.setVideo(it.id); }} onDragEnd={() => arrasto.setVideo(null)} title="Arrastar para reordenar"><GripVertical size={14} /></span>
                    )}
                    <div className="dm-video-nome">
                      {it.nome || "Vídeo " + (i + 1)}
                      {etiquetas.map((t) => <span key={t.chave} className={"dm-data" + (t.atrasado ? " late" : "")}>{t.texto}</span>)}
                    </div>
                    <Celula d={d} entrega={video} lista={lista} acoes={acoes} respondivel={podeResponder(video.status)} />
                    {cortes &&
                      (corte ? (
                        <Celula d={d} entrega={corte} lista={lista} acoes={acoes} respondivel={podeResponder(corte.status)} />
                      ) : (
                        <div>
                          {acoes.entrega
                            ? <button type="button" className="dm-vazio-corte" onClick={() => acoes.entrega({ demandaId: d.id, itemId: it.id, parte: "cortes" }, { status: "Não iniciada" })}>+ Corte</button>
                            : <span style={{ color: "var(--dm-muted)" }}>—</span>}
                        </div>
                      ))}
                    {doItem.map((e) => e.retornoEm ? (
                      <div className="dm-retorno" key={e.parte}>
                        {cortes && <small style={{ color: "var(--dm-muted)" }}>{e.parte === "cortes" ? "Cortes" : "Episódio"}</small>}
                        <Retorno status={e.status} retorno={e.retorno} retornoPor={e.retornoPor} retornoEm={e.retornoEm} />
                      </div>
                    ) : null)}
                  </div>
                );
              })}
            </div>
          </div>
          {d.dataEntrega && (
            <p className="dm-rodape">Todos os vídeos seguem o prazo do projeto ({prazoCurto(d.dataEntrega)}). Um prazo próprio só aparece quando for diferente.</p>
          )}
        </>
      )}
    </section>
  );
}

export default function ListaDemandas({ demandas, clientes, nomeCliente, tipos = [], statusLista, acoes, foco = [], vazio }) {
  const [busca, setBusca] = useState("");
  const [pilula, setPilula] = useState("todas");
  const [filtros, setFiltros] = useState({ cliente: "", tipo: "", de: "", ate: "" });
  const [abertas, setAbertas] = useState(() => new Set(foco));
  const [arrastoDemanda, setArrastoDemanda] = useState(null);
  const [arrastoVideo, setArrastoVideo] = useState(null);
  const menuFiltro = useMenu();

  useEffect(() => {
    if (!foco.length) return;
    setAbertas((atual) => new Set([...atual, ...foco]));
    setPilula("todas");
  }, [foco]);

  const q = busca.trim().toLowerCase();
  const ativa = PILULAS.find((p) => p.id === pilula);
  const filtradas = demandas
    .filter((d) =>
      ativa.passa(d) &&
      (!q || ((d.projeto || "") + " " + nomeCliente(d)).toLowerCase().includes(q)) &&
      (!filtros.cliente || d.clienteId === filtros.cliente) &&
      (!filtros.tipo || d.tipo === filtros.tipo) &&
      (!filtros.de || (d.dataEntrega && d.dataEntrega >= filtros.de)) &&
      (!filtros.ate || (d.dataEntrega && d.dataEntrega <= filtros.ate))
    )
    .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  const filtrosAtivos = Object.values(filtros).filter(Boolean).length;
  const mudarFiltro = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });
  const arrasto = { demanda: arrastoDemanda, setDemanda: setArrastoDemanda, video: arrastoVideo, setVideo: setArrastoVideo };

  return (
    <div className="dm dm-lista">
      <style>{CSS_DEMANDAS}</style>
      <div className="dm-topo">
        <h2 className="dm-titulo">Demandas</h2>
        <div className="dm-topo-acoes">
          <label className="dm-busca">
            <Search size={17} aria-hidden="true" />
            <input type="search" placeholder="Buscar projeto ou cliente" aria-label="Buscar projeto ou cliente" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
          <button type="button" className="dm-icone borda" style={{ width: 44, height: 44 }} aria-label={"Filtros" + (filtrosAtivos ? " (" + filtrosAtivos + " ativos)" : "")} title="Filtrar por cliente, tipo e período" onClick={menuFiltro.alternar}>
            <Filter size={17} />{filtrosAtivos ? <b style={{ fontSize: 11, marginLeft: 2 }}>{filtrosAtivos}</b> : null}
          </button>
          {menuFiltro.ancora && (
            <Popover ancora={menuFiltro.ancora} onFechar={menuFiltro.fechar} rotulo="Filtros">
              <label>Cliente
                <select value={filtros.cliente} onChange={mudarFiltro("cliente")}>
                  <option value="">Todos os clientes</option>
                  {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </label>
              <label>Tipo
                <select value={filtros.tipo} onChange={mudarFiltro("tipo")}>
                  <option value="">Todos os tipos</option>
                  {[...new Set([...tipos, ...demandas.map((d) => d.tipo)])].filter(Boolean).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label>Entrega de<input type="date" value={filtros.de} onChange={mudarFiltro("de")} /></label>
              <label>Entrega até<input type="date" value={filtros.ate} onChange={mudarFiltro("ate")} /></label>
              {filtrosAtivos > 0 && (
                <div className="dm-pop-acoes"><button type="button" onClick={() => setFiltros({ cliente: "", tipo: "", de: "", ate: "" })}>Limpar filtros</button></div>
              )}
            </Popover>
          )}
          <button type="button" className="dm-principal" disabled={!acoes.nova} title={acoes.nova ? "" : "Não liberado para o seu acesso"} onClick={() => acoes.nova?.()}>
            <Plus size={17} />Nova demanda
          </button>
        </div>
      </div>

      <div className="dm-pilulas" role="group" aria-label="Filtrar por situação">
        {PILULAS.map((p) => (
          <button type="button" key={p.id} aria-pressed={pilula === p.id} onClick={() => setPilula(p.id)}>{p.nome}</button>
        ))}
      </div>

      {filtradas.length === 0 ? (
        <div className="dm-sem-nada">{demandas.length === 0 ? vazio : "Nenhuma demanda neste filtro."}</div>
      ) : (
        filtradas.map((d) => (
          <Projeto
            key={d.id}
            d={d}
            nomeCliente={nomeCliente}
            lista={statusLista}
            acoes={acoes}
            aberta={abertas.has(d.id)}
            destaque={foco.includes(d.id)}
            arrasto={arrasto}
            alternar={() => setAbertas((atual) => { const novo = new Set(atual); if (!novo.delete(d.id)) novo.add(d.id); return novo; })}
          />
        ))
      )}
    </div>
  );
}
