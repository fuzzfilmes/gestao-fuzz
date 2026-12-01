import React, { useState } from "react";
import { Archive, MoreVertical, Plus, Trash2, X } from "lucide-react";
import Popover from "./Popover.jsx";
import { BotaoLink, ChipStatus, Formulario, useMenu } from "./Controles.jsx";
import { estiloStatus, prazoCurto } from "./cores.js";
import { CSS_DEMANDAS } from "./estilo.js";
import {
  comStatusCalculado, cortesVisiveis, ehPodcast, entregasDe, mudarEntrega, statusCalculado,
  STATUS_AGUARDANDO, STATUS_APROVADO, STATUS_FINALIZADA, STATUS_STANDBY,
} from "../lib/trabalhos.js";

// Ao ligar os cortes, cria o corte só nos episódios ainda abertos: um episódio já
// entregue não volta a ficar pendente (dá pra adicionar o corte à mão).
function comCortesNosAbertos(itens) {
  return itens.map((it) => (it.cortes || it.status === STATUS_FINALIZADA || it.status === STATUS_APROVADO ? it : { ...it, cortes: { status: "Não iniciada" } }));
}

function LinhaVideo({ form, item, indice, cortes, lista, temLink, onMudar, onTrocarItem, onRemover }) {
  const menu = useMenu();
  const [data, setData] = useState(""); // "" | "video" | "cortes": qual prazo está sendo escolhido
  const entregas = entregasDe(form).filter((e) => e.itemId === item.id);
  const video = entregas.find((e) => e.parte === "video");
  const corte = entregas.find((e) => e.parte === "cortes");
  const nome = item.nome || (cortes ? "Convidada " : "Vídeo ") + (indice + 1);

  const celula = (e) => (
    <div className="dm-celula-topo">
      <ChipStatus
        grande
        status={e.status}
        lista={lista}
        rotulo={(e.parte === "cortes" ? "Status dos cortes de " : "Status de ") + nome}
        onMudar={(status) => onMudar(item.id, e.parte, { status })}
        onEditarLink={temLink ? { valor: e.link, salvar: (link) => onMudar(item.id, e.parte, { link }) } : null}
      />
      <BotaoLink link={e.link} nome={nome} onSalvar={temLink ? (link) => onMudar(item.id, e.parte, { link }) : null} />
    </div>
  );

  const prazos = [
    item.dataEntrega && item.dataEntrega !== form.dataEntrega ? { chave: "video", texto: "Prazo próprio: " + prazoCurto(item.dataEntrega) } : null,
    corte && corte.prazoProprio && corte.prazoProprio !== form.dataEntrega ? { chave: "cortes", texto: "Prazo dos cortes: " + prazoCurto(corte.prazoProprio) } : null,
  ].filter(Boolean);

  const abrirData = (qual) => setData(qual);
  const fechar = () => { setData(""); menu.fechar(); };

  return (
    <div className="dm-item">
      <input type="text" className="dm-nome" value={item.nome} aria-label={cortes ? "Nome da convidada" : "Nome do vídeo"} placeholder={nome} onChange={(e) => onTrocarItem({ ...item, nome: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} />
      {celula(video)}
      {cortes && (corte ? celula(corte) : (
        <button type="button" className="dm-vazio-corte" onClick={() => onMudar(item.id, "cortes", { status: "Não iniciada" })}>+ Corte</button>
      ))}
      <button type="button" className="dm-icone" aria-label={"Mais opções de " + nome + " (prazo próprio, remover)"} onClick={(e) => { setData(""); menu.alternar(e); }}>
        <MoreVertical size={17} />
      </button>
      {menu.ancora && (
        <Popover ancora={menu.ancora} onFechar={fechar} rotulo="Opções do vídeo">
          {data ? (
            <Formulario
              tipo="date"
              rotulo={data === "cortes" ? "Prazo próprio dos cortes" : "Prazo próprio"}
              inicial={data === "cortes" ? item.cortes?.prazo : item.dataEntrega}
              onSalvar={(valor) => onTrocarItem(data === "cortes" ? { ...item, cortes: { ...item.cortes, prazo: valor } } : { ...item, dataEntrega: valor })}
              onFechar={fechar}
            />
          ) : (
            <>
              <button type="button" onClick={() => abrirData("video")}>Prazo próprio</button>
              {cortes && item.cortes && <button type="button" onClick={() => abrirData("cortes")}>Prazo próprio dos cortes</button>}
              <hr />
              {cortes && item.cortes && <button type="button" className="perigo" onClick={() => { fechar(); onTrocarItem({ ...item, cortes: null }); }}>Remover os cortes</button>}
              <button type="button" className="perigo" onClick={() => { fechar(); onRemover(); }}>Remover</button>
            </>
          )}
        </Popover>
      )}
      {prazos.length > 0 && <div className="dm-item-datas">{prazos.map((p) => <span key={p.chave} className="dm-data">{p.texto}</span>)}</div>}
    </div>
  );
}

export default function ModalDemanda({ form, setForm, existe, onSalvar, onExcluir, onFechar, clientes, tipos, statusLista, editores, sugestoesEditor = [], temCortesNoBanco, temLink, novoItem, retencaoDias, hoje }) {
  const itens = form.itens || [];
  const temVideos = itens.length > 0;
  const calculado = temVideos && temCortesNoBanco;
  const cortes = cortesVisiveis(form);
  const statusMostrado = calculado ? comStatusCalculado(form, hoje).status : form.status;
  const emPausa = form.status === STATUS_STANDBY;
  const cortesGuardados = !ehPodcast(form.tipo) && itens.some((it) => it.cortes);
  const total = entregasDe(form).length;
  const mudar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  function mudarTipo(tipo) {
    let novo = { ...form, tipo };
    if (temCortesNoBanco && ehPodcast(tipo) && !ehPodcast(form.tipo)) novo = { ...novo, temCortes: true, itens: comCortesNosAbertos(itens) };
    setForm(novo);
  }
  const mudarCaixaCortes = (marcada) => setForm({ ...form, temCortes: marcada, itens: marcada ? comCortesNosAbertos(itens) : itens });

  function mudarStatusManual(status) {
    const enviado = status === STATUS_AGUARDANDO || status === STATUS_FINALIZADA;
    setForm({
      ...form,
      status,
      dataAprovacao: status === STATUS_FINALIZADA ? form.dataAprovacao || hoje : form.dataAprovacao,
      dataEnvioAprovacao: enviado ? form.dataEnvioAprovacao || hoje : form.dataEnvioAprovacao,
    });
  }

  function adicionar() {
    const base = novoItem();
    const item = { ...base, status: "Não iniciada", ...(temLink && { link: "" }), ...(temCortesNoBanco && { cortes: cortes ? { status: "Não iniciada" } : null }) };
    setForm({ ...form, itens: [...itens, item] });
  }

  const opcoesTipo = !form.tipo || tipos.includes(form.tipo) ? tipos : [form.tipo, ...tipos];

  return (
    <div className="dm dm-fundo" onClick={onFechar}>
      <style>{CSS_DEMANDAS}</style>
      <form className="dm-modal" role="dialog" aria-label={existe ? "Editar demanda" : "Nova demanda"} onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); onSalvar(form); }}>
        <div className="dm-modal-cab">
          <div>
            <h2>{existe ? "Editar demanda" : "Nova demanda"}</h2>
            {temVideos && (
              <span className="dm-modal-status" style={estiloStatus(statusMostrado, statusLista)}>
                <i aria-hidden="true" />
                {emPausa ? "Standby · em pausa" : statusMostrado + (calculado ? " · calculado pelos vídeos" : "")}
                {emPausa && <button type="button" onClick={() => setForm({ ...form, status: statusCalculado(form) || "Em andamento" })}>Retomar</button>}
              </span>
            )}
          </div>
          <button type="button" className="dm-icone" style={{ width: 44, height: 44 }} aria-label="Fechar" onClick={onFechar}><X size={21} /></button>
        </div>

        <div className="dm-modal-corpo">
          <div className="dm-campos">
            <label className="larga">Projeto<input type="text" value={form.projeto} onChange={mudar("projeto")} placeholder="Nome do projeto" /></label>
            <label>Cliente
              <select value={form.clienteId} onChange={mudar("clienteId")}>
                <option value="">Selecionar…</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </label>
            <label>Tipo
              <select value={form.tipo} onChange={(e) => mudarTipo(e.target.value)}>
                {opcoesTipo.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              {cortesGuardados && <span className="dm-aviso">Os cortes ficam guardados e voltam se o tipo for Podcast.</span>}
            </label>
            <label>Editor
              <input type="text" list="dm-editores" value={form.editor} onChange={mudar("editor")} placeholder="Ex.: Vitor, Henrique" />
              <datalist id="dm-editores">{sugestoesEditor.map((nome) => <option key={nome} value={nome} />)}</datalist>
            </label>
            <label>Prazo de entrega<input type="date" value={form.dataEntrega} onChange={mudar("dataEntrega")} /></label>
            {!temVideos && (
              <label>Status
                <select value={form.status} onChange={(e) => mudarStatusManual(e.target.value)}>
                  {statusLista.map((s) => <option key={s.nome} value={s.nome}>{s.nome}</option>)}
                </select>
              </label>
            )}
            {editores.length > 0 && (
              <label>Liberar no painel da equipe para
                <select
                  value={form.editorMembroId || ""}
                  onChange={(e) => {
                    const novo = editores.find((m) => m.id === e.target.value);
                    const anterior = editores.find((m) => m.id === form.editorMembroId);
                    const textoLivre = form.editor && form.editor !== anterior?.nome;
                    setForm({ ...form, editorMembroId: e.target.value, editor: textoLivre ? form.editor : novo?.nome || "" });
                  }}
                >
                  <option value="">Nenhum editor</option>
                  {editores.map((m) => <option key={m.id} value={m.id}>{m.nome}{m.ativo ? "" : " (desativado)"}</option>)}
                </select>
              </label>
            )}
          </div>

          <section className="dm-bloco" aria-label="Vídeos">
            <div className="dm-bloco-topo">
              <h4>Vídeos · {total}</h4>
              {temCortesNoBanco && ehPodcast(form.tipo) && (
                <label className="dm-caixa">
                  <input type="checkbox" checked={!!form.temCortes} onChange={(e) => mudarCaixaCortes(e.target.checked)} />
                  Cada episódio tem cortes
                </label>
              )}
            </div>
            {temVideos && (
              <div className={"dm-tabela" + (cortes ? " com-cortes" : "")}>
                <div>
                  <div className="dm-item cab">
                    <span style={{ paddingLeft: 10 }}>{cortes ? "Convidada" : "Vídeo"}</span>
                    <span>{cortes ? "Episódio" : "Status"}</span>
                    {cortes && <span>Cortes</span>}
                    <span />
                  </div>
                  {itens.map((it, i) => (
                    <LinhaVideo
                      key={it.id}
                      form={form}
                      item={it}
                      indice={i}
                      cortes={cortes}
                      lista={statusLista}
                      temLink={temLink}
                      onMudar={(itemId, parte, campos) => setForm(mudarEntrega(form, itemId, parte, campos, hoje))}
                      onTrocarItem={(novo) => setForm({ ...form, itens: itens.map((x) => (x.id === it.id ? novo : x)) })}
                      onRemover={() => setForm({ ...form, itens: itens.filter((x) => x.id !== it.id) })}
                    />
                  ))}
                </div>
              </div>
            )}
            <button type="button" className="dm-adicionar" onClick={adicionar}>
              <Plus size={15} />{cortes ? "Adicionar convidada" : "Adicionar vídeo"}
            </button>
          </section>

          <section className="dm-bloco" aria-label="Aprovação do cliente">
            <h4>Aprovação do cliente</h4>
            <div className="dm-campos">
              <label>Enviado em<input type="date" value={form.dataEnvioAprovacao} onChange={mudar("dataEnvioAprovacao")} /></label>
              <label>Aprovado em<input type="date" value={form.dataAprovacao} onChange={mudar("dataAprovacao")} /></label>
            </div>
            <p className="dm-nota">
              <Archive size={15} />
              {form.dataAprovacao
                ? "Arquivo liberado para exclusão em " + retencaoDias + " dias após a data de aprovação."
                : "O arquivo só fica liberado para exclusão depois da data de aprovação."}
            </p>
          </section>

          <section className="dm-bloco" aria-label="Mais detalhes">
            <h4>Mais detalhes</h4>
            <label>Link da pasta do projeto<input type="text" inputMode="url" value={form.link} onChange={mudar("link")} placeholder="https://" /></label>
            <label>Observações<textarea rows={3} value={form.observacoes} onChange={mudar("observacoes")} /></label>
          </section>
        </div>

        <div className="dm-modal-rodape">
          {existe && <button type="button" className="dm-excluir" onClick={onExcluir}><Trash2 size={15} />Excluir demanda</button>}
          <div>
            <button type="button" className="dm-secundario" onClick={onFechar}>Cancelar</button>
            <button type="submit" className="dm-principal">Salvar</button>
          </div>
        </div>
      </form>
    </div>
  );
}
