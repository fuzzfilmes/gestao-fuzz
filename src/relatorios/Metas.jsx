import React from "react";
import { Check, ChevronLeft, ChevronRight, Settings, X } from "lucide-react";
import { CSS_RELATORIOS } from "./estilo.js";
import { caminhoDaMeta, dinheiroDoMes, mesAMes, resumoDoAno } from "../lib/metas.js";
import { somaMeses } from "../lib/relatorios.js";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const nomeDoMes = (m) => MESES[Number(m.slice(5, 7)) - 1];
const plural = (n, um, varios) => n + " " + (n === 1 ? um : varios);

function diasQueRestam(hoje) {
  const [a, m, d] = hoje.split("-").map(Number);
  return new Date(a, m, 0).getDate() - d + 1;
}

function Barra({ pct, batida }) {
  return <div className="rl-trilho"><i className={batida ? "batida" : ""} style={{ width: Math.min(100, Math.max(0, pct)) + "%" }} /></div>;
}

export default function Metas({ mes, onMudarMes, hoje, metas, metasAnuais, metasClientesNovos, faturadoDoMes, transacoes, propostas, clientes, ocultarValores, onDefinirMetas, onAbrirFinanceiro }) {
  const mesAtual = hoje.slice(0, 7);
  const ano = mes.slice(0, 4);
  const brl = (v) => (ocultarValores ? "R$ ••••" : "R$ " + v.toLocaleString("pt-BR", { maximumFractionDigits: 0 }));
  const pctTexto = (v) => Math.round(v) + "%";

  const meta = parseFloat(metas[mes]) || 0;
  const faturado = faturadoDoMes(mes);
  const falta = Math.max(0, meta - faturado);
  const pct = meta > 0 ? (faturado / meta) * 100 : 0;
  const encerrado = mes < mesAtual;
  const caminho = caminhoDaMeta({ mes, falta, transacoes, propostas });
  const comNotas = faturado + caminho.aFaturar;
  const emDinheiro = dinheiroDoMes(transacoes, mes);

  const linhas = mesAMes({ ano, mesAtual, metas, faturadoDoMes });
  const doAno = resumoDoAno(linhas, mesAtual, metasAnuais[ano]);
  const maiorValor = Math.max(1, ...linhas.map((l) => Math.max(l.meta, l.faturado)));

  const novos = clientes.filter((c) => !c.rascunho && (c.criadoEm || "").slice(0, 7) === mes);
  const metaNovos = parseInt(metasClientesNovos[mes], 10) || 0;

  function situacao(l) {
    if (l.situacao === "batida") return <span className="rl-sit ok"><Check size={13} /> Batida{l.faturado > l.meta ? ", " + brl(l.faturado - l.meta) + " acima" : ""}</span>;
    if (l.situacao === "faltou") return <span className="rl-sit nao"><X size={13} /> Faltaram {brl(l.meta - l.faturado)}</span>;
    if (l.situacao === "andamento") return <span className="rl-sit">Em andamento · faltam {brl(l.meta - l.faturado)}</span>;
    if (l.situacao === "futuro") return <span className="rl-sit apagado">A fazer</span>;
    return <span className="rl-sit apagado">Sem meta</span>;
  }

  return (
    <div className="rl">
      <style>{CSS_RELATORIOS}</style>

      <div className="rl-filtros">
        <div className="rl-navega">
          <button type="button" aria-label="Mês anterior" onClick={() => onMudarMes(somaMeses(mes, -1))}><ChevronLeft size={14} /></button>
          <b>{nomeDoMes(mes)} {ano}</b>
          <button type="button" aria-label="Próximo mês" onClick={() => onMudarMes(somaMeses(mes, 1))}><ChevronRight size={14} /></button>
          {mes !== mesAtual && <button type="button" className="rl-hoje" onClick={() => onMudarMes(mesAtual)}>Mês atual</button>}
        </div>
        <button type="button" className="btn-ghost rl-definir" onClick={onDefinirMetas}><Settings size={13} /> Definir metas</button>
      </div>

      <section className="rl-cartao rl-mes">
        <div>
          <h3>Meta de {nomeDoMes(mes).toLowerCase()}</h3>
          <p className="rl-grande">{brl(faturado)}{meta > 0 && <span> de {brl(meta)}</span>}</p>
          {meta > 0 ? (
            <>
              <div className="rl-progresso">
                <Barra pct={pct} batida={falta === 0} />
                <b>{pctTexto(pct)}</b>
              </div>
              <p className="rl-estado">
                {falta === 0
                  ? <span className="rl-sit ok"><Check size={14} /> Meta batida{faturado > meta ? ", " + brl(faturado - meta) + " acima" : ""}</span>
                  : encerrado
                    ? <span className="rl-sit nao"><X size={14} /> O mês fechou com {brl(falta)} abaixo da meta</span>
                    : <>Faltam <b>{brl(falta)}</b>{mes === mesAtual ? " em " + plural(diasQueRestam(hoje), "dia", "dias") : ""}</>}
              </p>
            </>
          ) : (
            <p className="rl-estado">Sem meta definida para este mês.</p>
          )}
          <p className="rl-nota">
            Conta as notas emitidas no mês e o dinheiro com data no mês.
            {emDinheiro > 0 ? " Neste mês: " + brl(faturado - emDinheiro) + " em notas e " + brl(emDinheiro) + " em dinheiro." : ""}
          </p>
        </div>

        {meta > 0 && falta > 0 && !encerrado && (
          <div className="rl-caminho">
            <h4>Como chegar lá</h4>
            <ul>
              <li>
                <span>Receitas do mês ainda sem nota</span>
                <b>{brl(caminho.aFaturar)}</b>
                <small>
                  {caminho.aFaturar > 0
                    ? <>Emitindo as notas, chega a {brl(comNotas)} ({pctTexto((comNotas / meta) * 100)}). <button type="button" onClick={onAbrirFinanceiro}>Ver no Financeiro</button></>
                    : "Nada lançado para faturar."}
                </small>
              </li>
              <li>
                <span>Propostas aguardando resposta</span>
                <b>{brl(caminho.valorAguardando)}</b>
                <small>{caminho.propostasAguardando ? plural(caminho.propostasAguardando, "proposta", "propostas") + ", de qualquer mês" : "Nenhuma em aberto."}</small>
              </li>
              {caminho.projetosQueFaltam && (
                <li>
                  <span>Para cobrir o que falta</span>
                  <b>~{plural(caminho.projetosQueFaltam, "projeto", "projetos")}</b>
                  <small>pelo valor médio das propostas confirmadas ({brl(caminho.ticket)})</small>
                </li>
              )}
            </ul>
          </div>
        )}
      </section>

      <div className="rl-duas">
        <section className="rl-cartao">
          <h3>Ano de {ano}</h3>
          <p className="rl-grande menor">{brl(doAno.faturado)}{doAno.referencia > 0 && <span> de {brl(doAno.referencia)}</span>}</p>
          {doAno.pct !== null && (
            <div className="rl-progresso">
              <Barra pct={doAno.pct} batida={doAno.pct >= 100} />
              <b>{pctTexto(doAno.pct)}</b>
            </div>
          )}
          {doAno.referencia > 0 && <p className="rl-nota">{doAno.temMetaAnual ? "Comparado com a meta anual." : "Sem meta anual definida: comparado com a soma das metas mensais."}</p>}
          <dl className="rl-lista">
            <div><dt>Meses com a meta batida</dt><dd>{doAno.mesesComMeta ? doAno.batidas + " de " + doAno.mesesComMeta + " encerrados" : "—"}</dd></div>
            <div><dt>Média faturada por mês encerrado</dt><dd>{doAno.media === null ? "—" : brl(doAno.media)}</dd></div>
            <div><dt>Melhor mês</dt><dd>{doAno.melhor ? nomeDoMes(doAno.melhor.mes) + " · " + brl(doAno.melhor.faturado) : "—"}</dd></div>
          </dl>
        </section>

        <section className="rl-cartao">
          <h3>Novos clientes em {nomeDoMes(mes).toLowerCase()}</h3>
          <p className="rl-grande menor">{novos.length}{metaNovos > 0 && <span> de {metaNovos}</span>}</p>
          {metaNovos > 0
            ? <div className="rl-progresso"><Barra pct={(novos.length / metaNovos) * 100} batida={novos.length >= metaNovos} /><b>{pctTexto((novos.length / metaNovos) * 100)}</b></div>
            : <p className="rl-nota">Sem meta de novos clientes para este mês.</p>}
          {novos.length > 0
            ? <ul className="rl-nomes">{novos.map((c) => <li key={c.id}>{c.nome}</li>)}</ul>
            : <p className="rl-vazio" style={{ marginTop: 12 }}>Nenhum cliente cadastrado neste mês.</p>}
        </section>
      </div>

      <section className="rl-cartao">
        <h3>Meta e faturado, mês a mês</h3>
        {linhas.length === 0 ? (
          <p className="rl-vazio">Nenhuma meta ou nota em {ano}.</p>
        ) : (
          <>
            <div className="rl-legenda">
              <span><i className="feitas" />Faturado</span>
              <span><i className="marca" />Meta</span>
            </div>
            <ul className="rl-anual">
              {linhas.map((l) => (
                <li key={l.mes}>
                  <button type="button" className={l.mes === mes ? "ativo" : ""} aria-current={l.mes === mes ? "true" : undefined} onClick={() => onMudarMes(l.mes)}>
                    <span className="rl-anual-mes">{nomeDoMes(l.mes)}</span>
                    <span className="rl-anual-barra">
                      <i style={{ width: (l.faturado / maiorValor) * 100 + "%" }} />
                      {l.meta > 0 && <em style={{ left: (l.meta / maiorValor) * 100 + "%" }} />}
                    </span>
                    <span className="rl-anual-valor rl-num">{brl(l.faturado)}<em>{l.meta > 0 ? "meta " + brl(l.meta) + " · " + pctTexto(l.pct) : ""}</em></span>
                    {situacao(l)}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
