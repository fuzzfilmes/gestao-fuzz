import React, { useState, useEffect, useMemo, useRef } from "react";
import { statusEfetivoDoItem, unidadesDoTrabalho, urgenciaDaUnidade, getUrgencia, videoProgress, TONE_CLASS, ehNaoIniciado, statsDeProducao, comStatusCalculado, statusCalculado, mudarEntrega, retomarDemanda, finalizarDemanda, entregasParaAgenda } from "./lib/trabalhos.js";
import { APP_CSS } from "./appStyle.js";
import { MENU, FERRAMENTAS } from "./equipe/menu.js";
import SinoAvisos from "./equipe/Sino.jsx";
import Relatorios from "./relatorios/Relatorios.jsx";
import Metas from "./relatorios/Metas.jsx";
import { dinheiroDoMes } from "./lib/metas.js";
import { AlternarVisao, ListaClientes, CamposCliente } from "./equipe/Clientes.jsx";
import { linkSeguro } from "./equipe/util.js";
import EquipeAcessos from "./EquipeAcessos.jsx";
import Calendario from "./equipe/Calendario.jsx";
import AvisosCronograma from "./equipe/Avisos.jsx";
import Recados, { Recado, recadosNaoLidos } from "./equipe/Recados.jsx";
import MateriaisCliente from "./equipe/MateriaisCliente.jsx";
import ListaDemandas from "./demandas/ListaDemandas.jsx";
import ModalDemanda from "./demandas/ModalDemanda.jsx";
import { AprovarProposta, RecusarProposta, EditarProposta, AdiarFollowUp } from "./PropostaModais.jsx";
import { FORMAS_PAGAMENTO, vinculosDaProposta } from "./lib/propostas.js";
import Janela from "./equipe/Janela.jsx";
import { calcularPainelFinanceiro, calcularCaixa, entraNoCaixa, ehEmDinheiro, CATEGORIA_SEM } from "./lib/financeiro.js";
import { Film, Users, Plus, Pencil, Trash2, X, AlertTriangle, Clock, CheckCircle2, PauseCircle, ExternalLink, Archive, FileText, Calculator, CheckCircle, DollarSign, Settings, LayoutGrid, ChevronLeft, ChevronRight, GripVertical, Target, Search, Bell, CreditCard, TrendingUp, Wallet, Eye, EyeOff, Camera, Image as ImageIcon, Home, Wrench, Package, LogOut, Download, Copy, Calendar, FileSignature, Filter, StickyNote, PiggyBank, MessageCircle, NotebookText, MoreHorizontal } from "lucide-react";
import { PROPOSTA_HTML, CALCULADORA_HTML, CONTRATO_HTML } from "./embeddedTools.js";
import { supabase } from "./lib/supabaseClient.js";
import * as api from "./lib/api.js";
import fuzzLogo from "./assets/fuzz-logo.png";

let xlsxModulePromise = null;
function loadXLSX() {
  if (!xlsxModulePromise) xlsxModulePromise = import("xlsx");
  return xlsxModulePromise;
}

const VIDEO_STATUS = ["Não iniciado", "Em andamento", "Enviado para aprovação", "Aguardando aprovação", "Alteração solicitada", "Standby", "Aprovado"];

const DEFAULT_STATUS_DEMANDAS = [
  { nome: "Não iniciada", cor: "#8a8f98" },
  { nome: "Em andamento", cor: "#4FA8A0" },
  { nome: "Enviado para aprovação", cor: "#5B9BD9" },
  { nome: "Aguardando aprovação", cor: "#D9A441" },
  { nome: "Alteração solicitada", cor: "#E2574C" },
  { nome: "Standby", cor: "#9B87C4" },
  { nome: "Finalizada", cor: "#6FBF73" },
];

const DEFAULT_CORES_STATUS = {
  "video:Não iniciado": "#8a8f98",
  "video:Em andamento": "#4FA8A0",
  "video:Enviado para aprovação": "#5B9BD9",
  "video:Aguardando aprovação": "#D9A441",
  "video:Alteração solicitada": "#E2574C",
  "video:Standby": "#9B87C4",
  "video:Aprovado": "#6FBF73",
};

function corDoStatusComMapa(mapa, tipo, valor) {
  const chave = tipo + ":" + valor;
  return (mapa && mapa[chave]) || DEFAULT_CORES_STATUS[chave] || "#8a8f98";
}
const DEFAULT_TIPOS = ["Produção de Conteúdo", "Institucional", "Podcast", "Motion", "Outro"];
const DEFAULT_TIPOS_RECEITA = ["Prestação de serviço", "Deslocamento", "Reembolso", "Outro"];
const DEFAULT_PROCESSOS_CATEGORIAS = ["Mensagens padrão", "Dados de pagamento", "Termos de uso de imagem", "Captação", "Edição", "Treinamentos"];
const PROCESSO_ARQUIVO_MAX_BYTES = 25 * 1024 * 1024;

const RETENCAO_DIAS = 30;

const CATEGORIA_DESPESA_RESERVA = "Reserva";
const TIPO_RECEITA_RETIRADA_RESERVA = "Retirada de Reserva";
const STATUS_PAGAMENTO = ["Pendente", "Pago"];
const NATUREZA_DESPESA = ["Variável", "Fixa"];
const FREQUENCIA_LABEL = { mensal: "mensais", semanal: "semanais", semestral: "semestrais", anual: "anuais" };
const TAG_COLORS = ["#D9A441", "#4FA8A0", "#E2574C", "#9B87C4", "#6FBF73", "#5B9BD9", "#E07BB5", "#B0B4BB"];

const emptyTag = (nome, cor) => ({
  id: "tg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
  nome: nome.trim(),
  cor,
});

const DEFAULT_CATEGORIAS_EQUIP = ["Câmeras", "Lentes", "Áudio", "Iluminação", "Drones", "Acessórios", "Informática", "Outro"];
const STATUS_EQUIP = ["Disponível", "Em uso", "Em manutenção", "Emprestado", "Danificado"];

const emptyEquipamento = () => ({
  id: "eq_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
  nome: "",
  categoria: DEFAULT_CATEGORIAS_EQUIP[0],
  status: "Disponível",
  numeroSerie: "",
  responsavel: "",
  local: "",
  valorCompra: "",
  quantidade: 1,
  dataCompra: "",
  observacoes: "",
  criadoEm: todayISO(),
});

function normalizeHeader(h) {
  return String(h || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const EQUIP_HEADER_MAP = {
  nome: "nome",
  item: "nome",
  equipamento: "nome",
  categoria: "categoria",
  status: "status",
  situacao: "status",
  numserie: "numeroSerie",
  nserie: "numeroSerie",
  numerodeserie: "numeroSerie",
  ndeserie: "numeroSerie",
  serial: "numeroSerie",
  numeroserie: "numeroSerie",
  responsavel: "responsavel",
  local: "local",
  localizacao: "local",
  valor: "valorCompra",
  valordecompra: "valorCompra",
  valorcompra: "valorCompra",
  preco: "valorCompra",
  quantidade: "quantidade",
  qtd: "quantidade",
  qtde: "quantidade",
  data: "dataCompra",
  datadecompra: "dataCompra",
  datacompra: "dataCompra",
  observacoes: "observacoes",
  observacao: "observacoes",
  obs: "observacoes",
};

function parseValorCell(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : "";
  const s = String(v || "").trim();
  if (!s) return "";
  let limpo = s.replace(/[^\d,.\-]/g, "");
  if (limpo.includes(",") && limpo.includes(".")) {
    limpo = limpo.replace(/\./g, "").replace(",", ".");
  } else if (limpo.includes(",")) {
    limpo = limpo.replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    // só pontos, em grupos de milhar (ex: "2.000") — não é separador decimal
    limpo = limpo.replace(/\./g, "");
  }
  const n = parseFloat(limpo);
  return Number.isFinite(n) ? n : "";
}

function parseDataCell(v) {
  if (!v) return "";
  if (v instanceof Date) {
    return v.getUTCFullYear() + "-" + String(v.getUTCMonth() + 1).padStart(2, "0") + "-" + String(v.getUTCDate()).padStart(2, "0");
  }
  const s = String(v).trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    let [, d, mo, y] = m;
    if (y.length === 2) y = "20" + y;
    return y + "-" + mo.padStart(2, "0") + "-" + d.padStart(2, "0");
  }
  return "";
}

// Detecta planilhas onde a linha 1 é uma nota/instrução (não o cabeçalho real) e o
// cabeçalho verdadeiro (Nome, Categoria...) está nos VALORES da primeira linha de dados.
// Nesse caso, usa essa linha como cabeçalho e descarta ela do conjunto de dados.
function corrigirCabecalhoDeslocado(rows) {
  if (!rows.length) return rows;
  const primeira = rows[0];
  const chaves = Object.keys(primeira);
  const reconhecidos = chaves.filter((k) => EQUIP_HEADER_MAP[normalizeHeader(primeira[k])]).length;
  if (reconhecidos < 2) return rows;
  return rows.slice(1).map((row) => {
    const nova = {};
    chaves.forEach((k) => { nova[primeira[k]] = row[k]; });
    return nova;
  });
}

function parseEquipamentosSheet(rowsBrutas, categoriasValidas) {
  const rows = corrigirCabecalhoDeslocado(rowsBrutas);
  const categorias = categoriasValidas && categoriasValidas.length ? categoriasValidas : ["Outro"];
  const novos = [];
  let ignoradas = 0;
  rows.forEach((row) => {
    const campos = {};
    for (const key of Object.keys(row)) {
      const campo = EQUIP_HEADER_MAP[normalizeHeader(key)];
      if (campo) campos[campo] = row[key];
    }
    const nome = String(campos.nome || "").trim();
    if (!nome || nome.toUpperCase() === "TOTAL") {
      ignoradas++;
      return;
    }
    const categoria = categorias.includes(campos.categoria) ? campos.categoria : categorias[0];
    const status = STATUS_EQUIP.includes(campos.status) ? campos.status : "Disponível";
    const valor = parseValorCell(campos.valorCompra);
    const quantidade = Math.max(1, parseInt(campos.quantidade, 10) || 1);
    novos.push({
      ...emptyEquipamento(),
      id: "eq_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7) + "_" + novos.length,
      nome,
      categoria,
      status,
      numeroSerie: String(campos.numeroSerie || "").trim(),
      responsavel: String(campos.responsavel || "").trim(),
      local: String(campos.local || "").trim(),
      valorCompra: valor === "" ? "" : String(valor),
      quantidade,
      dataCompra: parseDataCell(campos.dataCompra),
      observacoes: String(campos.observacoes || "").trim(),
    });
  });
  return { novos, ignoradas };
}

async function baixarModeloEquipamentos() {
  const XLSX = await loadXLSX();
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ["Nome", "Categoria", "Status", "Nº de Série", "Responsável", "Local", "Quantidade", "Valor de Compra", "Data de Compra", "Observações"],
    ["Ex: Câmera Sony A7III", "Câmeras", "Disponível", "SN123456", "Vítor", "Armário 2, prateleira B", "1", "12500.00", "2024-03-15", ""],
  ]);
  XLSX.utils.book_append_sheet(wb, ws, "Equipamentos");
  XLSX.writeFile(wb, "modelo-equipamentos.xlsx");
}

const emptyTransacao = (tipo = "Receita") => ({
  id: "t_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
  tipo,
  descricao: "",
  categoria: "",
  tipoReceita: "",
  natureza: "Variável",
  valor: "",
  data: "",
  statusPagamento: "Pendente",
  demandaId: "",
  clienteId: "",
  observacoes: "",
  parcelaGrupoId: "",
  parcelaAtual: null,
  parcelaTotal: null,
  notaEmitida: false,
  dataNotaEmitida: "",
});

function getStatusPagamentoEfetivo(t) {
  if (t.statusPagamento === "Pago") return "Pago";
  if (t.data && new Date(t.data + "T00:00:00") < new Date(todayISO() + "T00:00:00")) return "Atrasado";
  return "Pendente";
}

function mesRef(iso) {
  return iso ? iso.slice(0, 7) : "";
}
function addMonthsISO(mesISO, n) {
  const [y, m] = mesISO.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
function mesLabel(mesISO) {
  const [y, m] = mesISO.split("-").map(Number);
  return MONTH_LABELS_SHORT[m - 1] + "/" + String(y).slice(2);
}

const emptyDemand = () => ({
  id: "d_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
  projeto: "",
  clienteId: "",
  tipo: DEFAULT_TIPOS[0],
  editor: "",
  status: DEFAULT_STATUS_DEMANDAS[0].nome,
  dataEntrega: "",
  dataEnvioAprovacao: "",
  dataAprovacao: "",
  link: "",
  observacoes: "",
  itens: [],
  ordem: 0,
});

const emptyVideoItem = () => ({ id: "v_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), nome: "", status: VIDEO_STATUS[0], dataEntrega: "", dataConclusao: "" });

const emptyClient = () => ({
  id: "c_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
  nome: "",
  tipo: "Recorrente",
  contatoNome: "",
  email: "",
  telefone: "",
  contatos: [],
  razaoSocial: "",
  cnpj: "",
  endereco: "",
  bairro: "",
  municipio: "",
  estado: "",
  cep: "",
  driveLink: "",
  capaUrl: "",
  observacoes: "",
  criadoEm: todayISO(),
  rascunho: false,
});

const emptyNotaReuniao = (clienteId = "") => ({
  id: "nr_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
  clienteId,
  clienteNomeLivre: "",
  titulo: "",
  data: todayISO(),
  conteudo: "",
});

function fmtDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function todayISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// ---------- Nota emitida: competência do faturamento e do imposto ----------
// O mês em que a nota é emitida define o faturado; o imposto dele vence dia 20 do mês seguinte.
const CATEGORIA_IMPOSTO = "Impostos e Tributos";
const IMPOSTO_AUTO_DESDE = "2026-10";

function receitaFaturada(t) {
  return t.tipo === "Receita" && t.tipoReceita !== TIPO_RECEITA_RETIRADA_RESERVA && !ehEmDinheiro(t) && !!t.notaEmitida && !!t.dataNotaEmitida;
}

function faturadoDoMes(list, mes) {
  return list
    .filter((t) => receitaFaturada(t) && mesRef(t.dataNotaEmitida) === mes)
    .reduce((s, t) => s + (parseFloat(t.valor) || 0), 0);
}

// O que conta para a meta: as notas do mês e o que entrou em dinheiro (que não tem nota).
// Para imposto, vale sempre faturadoDoMes (só notas).
function faturadoParaMeta(list, mes) {
  return faturadoDoMes(list, mes) + dinheiroDoMes(list, mes);
}

function vencimentoTributosDoMes(mes) {
  return addMonthsISO(mes, 1) + "-20";
}

// Mantém em dia a única despesa automática: o imposto de cada mês de nota (a partir de
// IMPOSTO_AUTO_DESDE) é % x notas emitidas, vencendo dia 20 do mês seguinte. O INSS é lançado à
// mão e o painel nunca mexe nele. Despesas já pagas nunca são alteradas. Idempotente.
function reconciliarAutomaticos(list, pctImposto) {
  let mudou = false;
  let out = list;
  const pct = parseFloat(pctImposto) || 0;
  const meses = new Set(
    out.filter(receitaFaturada).map((t) => mesRef(t.dataNotaEmitida)).filter((m) => m >= IMPOSTO_AUTO_DESDE)
  );
  out.filter((t) => t.tipo === "Despesa" && t.id.startsWith("imposto_")).forEach((t) => meses.add(t.id.slice(8)));
  meses.forEach((mes) => {
    const id = "imposto_" + mes;
    const existente = out.find((t) => t.id === id);
    if (existente && existente.statusPagamento === "Pago") return;
    const valor = Math.round(faturadoDoMes(out, mes) * pct) / 100;
    if (valor <= 0) {
      if (existente) {
        out = out.filter((t) => t.id !== id);
        mudou = true;
      }
      return;
    }
    const dados = {
      descricao: "Imposto — notas de " + mesLabel(mes),
      categoria: CATEGORIA_IMPOSTO,
      natureza: "Variável",
      valor: String(valor),
      data: vencimentoTributosDoMes(mes),
    };
    if (!existente) {
      out = [{ ...emptyTransacao("Despesa"), id, ...dados, statusPagamento: "Pendente" }, ...out];
      mudou = true;
    } else if (existente.data !== dados.data || Math.abs((parseFloat(existente.valor) || 0) - valor) > 0.001 || existente.descricao !== dados.descricao) {
      out = out.map((t) => (t.id === id ? { ...t, ...dados } : t));
      mudou = true;
    }
  });
  return { list: mudou ? out : list, mudou };
}

// Entregas (por vídeo) de um mês: as que vencem nele e as concluídas nele.
function entregasDoMesPorVideo(demandas, mes) {
  const lista = [];
  demandas.forEach((d) => {
    unidadesDoTrabalho(d).forEach((u) => {
      const concluida = u.status === "Finalizada" && mesRef(u.conclusao) === mes;
      if (concluida || mesRef(u.prazo) === mes) lista.push({ demanda: d, prazo: u.prazo, conclusao: u.conclusao, concluida });
    });
  });
  return lista;
}

function linkWhatsApp(telefone) {
  const digitos = (telefone || "").replace(/\D/g, "");
  if (!digitos) return "";
  const comDDI = digitos.length <= 11 ? "55" + digitos : digitos;
  return "https://wa.me/" + comDDI;
}

const FOLLOWUP_DIAS = 7;

function diasDesde(dataISO) {
  if (!dataISO) return 0;
  const today = new Date(todayISO() + "T00:00:00");
  const d = new Date(dataISO + "T00:00:00");
  return Math.round((today - d) / 86400000);
}

function precisaFollowUp(p) {
  if (p.status !== "Pendente") return false;
  // Com retorno previsto, o aviso espera a data combinada.
  if (p.retornoPrevisto) return todayISO() >= p.retornoPrevisto;
  return diasDesde(p.dataGeracao) >= FOLLOWUP_DIAS;
}

function StatsCarousel({ panels }) {
  const [index, setIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartX = useRef(0);
  const trackRef = useRef(null);

  useEffect(() => {
    if (dragging || panels.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % panels.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [dragging, index, panels.length]);

  useEffect(() => {
    if (index >= panels.length) setIndex(0);
  }, [panels.length, index]);

  function onPointerDown(e) {
    setDragging(true);
    dragStartX.current = e.clientX;
    if (trackRef.current) trackRef.current.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!dragging) return;
    setDragOffset(e.clientX - dragStartX.current);
  }
  function endDrag() {
    if (!dragging) return;
    const width = trackRef.current ? trackRef.current.offsetWidth / panels.length : 300;
    const threshold = width * 0.18;
    if (dragOffset < -threshold) setIndex((i) => Math.min(i + 1, panels.length - 1));
    else if (dragOffset > threshold) setIndex((i) => Math.max(i - 1, 0));
    setDragging(false);
    setDragOffset(0);
  }

  return (
    <div className="carousel">
      <div
        className="carousel-viewport"
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className={"carousel-track" + (dragging ? " dragging" : "")}
          style={{ transform: `translateX(calc(-${index * 100}% + ${dragOffset}px))` }}
        >
          {panels.map((p) => (
            <div className="carousel-slide" key={p.key}>
              {p.content}
            </div>
          ))}
        </div>
      </div>
      <div className="carousel-dots">
        {panels.map((p, i) => (
          <button
            key={p.key}
            className={"carousel-dot" + (i === index ? " active" : "")}
            onClick={() => setIndex(i)}
            aria-label={p.label}
            title={p.label}
          />
        ))}
      </div>
    </div>
  );
}

const DAY_LABELS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const DAY_LABELS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES_LONGOS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const MONTH_LABELS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function sundayOfWeek(iso) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().slice(0, 10);
}
function addDaysISO(iso, n) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function fmtDiaMes(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.getDate() + " " + MONTH_LABELS_SHORT[d.getMonth()];
}

function FilterMenu({ id, openId, setOpenId, activeCount = 0, align = "left", children }) {
  const open = openId === id;
  return (
    <div className="filter-menu">
      <button
        type="button"
        className={"filter-menu-btn" + (activeCount > 0 ? " has-active" : "")}
        onClick={(e) => { e.stopPropagation(); setOpenId(open ? null : id); }}
        title="Filtros"
      >
        <Filter size={14} />
        {activeCount > 0 && <span className="filter-menu-badge">{activeCount}</span>}
      </button>
      {open && (
        <div className={"filter-menu-popover" + (align === "right" ? " align-right" : "")} onClick={(e) => e.stopPropagation()}>
          {children}
        </div>
      )}
    </div>
  );
}


function isImagemArquivo(nome) {
  return /\.(png|jpe?g|gif|webp|svg)$/i.test(nome || "");
}

function ProcessoImagePreview({ doc, cache }) {
  const [url, setUrl] = useState(cache.current.get(doc.id) || null);
  useEffect(() => {
    if (url || !doc.arquivoPath) return;
    let ativo = true;
    api
      .downloadProcessoArquivo(doc.arquivoPath)
      .then((blob) => {
        if (!ativo) return;
        const objUrl = URL.createObjectURL(blob);
        cache.current.set(doc.id, objUrl);
        setUrl(objUrl);
      })
      .catch((e) => console.error("Falha ao carregar preview", e));
    return () => {
      ativo = false;
    };
  }, [doc.id, doc.arquivoPath]);
  if (!url) return <div className="processo-img-loading">Carregando imagem…</div>;
  return <img src={url} alt={doc.titulo} className="processo-img-preview" />;
}

function KanbanBoard({ tasks, clients, onAdd, onToggle, onDelete, onMove, onUpdate }) {
  const [weekAnchor, setWeekAnchor] = useState(todayISO());
  const [addingDay, setAddingDay] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [dragOverDay, setDragOverDay] = useState(null);
  const [detailTask, setDetailTask] = useState(null);
  const [copyLabel, setCopyLabel] = useState("Copiar texto");

  const sunday = sundayOfWeek(weekAnchor);
  const weekDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysISO(sunday, i)), [sunday]);
  const today = todayISO();

  function confirmAdd(date) {
    if (draftTitle.trim()) onAdd(date, draftTitle);
    setDraftTitle("");
    setAddingDay(null);
  }

  function handleDrop(e, date) {
    e.preventDefault();
    setDragOverDay(null);
    const id = e.dataTransfer.getData("text/plain");
    if (id) onMove(id, date);
  }

  function openDetail(t) {
    setDetailTask({ ...t, notas: t.notas || "" });
    setCopyLabel("Copiar texto");
  }

  function saveDetail() {
    onUpdate(detailTask.id, { titulo: detailTask.titulo, notas: detailTask.notas });
    setDetailTask(null);
  }

  function copyNotas() {
    const text = detailTask.notas || "";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => { setCopyLabel("Copiado!"); setTimeout(() => setCopyLabel("Copiar texto"), 1600); },
        () => setCopyLabel("Não foi possível copiar")
      );
    }
  }

  return (
    <div className="kanban">
      <div className="kanban-header">
        <button className="icon-btn" onClick={() => setWeekAnchor(addDaysISO(sunday, -7))}><ChevronLeft size={14} /></button>
        <div className="kanban-range">{fmtDiaMes(weekDates[0])} — {fmtDiaMes(weekDates[6])}</div>
        <button className="icon-btn" onClick={() => setWeekAnchor(addDaysISO(sunday, 7))}><ChevronRight size={14} /></button>
        <button className="btn-ghost kanban-today-btn" onClick={() => setWeekAnchor(today)}>Hoje</button>
      </div>
      {(() => {
        const notasNaoDirecionadas = tasks.filter((t) => !t.data);
        return (
          <div
            className={"kanban-inbox-bar" + (dragOverDay === "" ? " drag-over" : "")}
            onDragOver={(e) => { e.preventDefault(); setDragOverDay(""); }}
            onDragLeave={() => setDragOverDay((d) => (d === "" ? null : d))}
            onDrop={(e) => handleDrop(e, "")}
          >
            <span className="kanban-inbox-label"><StickyNote size={13} /> Notas rápidas</span>
            <div className="kanban-inbox-chips">
              {notasNaoDirecionadas.map((t) => (
                <div
                  key={t.id}
                  className={"kanban-chip" + (t.concluida ? " done" : "")}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
                  onClick={() => openDetail(t)}
                >
                  <GripVertical size={11} className="kanban-chip-grip" onClick={(e) => e.stopPropagation()} />
                  <input
                    type="checkbox"
                    checked={t.concluida}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => onToggle(t.id)}
                  />
                  <span className="kanban-chip-title">{t.titulo}</span>
                  <button
                    className="kanban-chip-del"
                    onClick={(e) => { e.stopPropagation(); onDelete(t.id); }}
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
              {addingDay === "" ? (
                <input
                  className="kanban-inbox-input"
                  autoFocus
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Nova nota…"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") confirmAdd("");
                    if (e.key === "Escape") { setAddingDay(null); setDraftTitle(""); }
                  }}
                  onBlur={() => confirmAdd("")}
                />
              ) : (
                <button className="kanban-chip-add" onClick={() => { setAddingDay(""); setDraftTitle(""); }}>
                  <Plus size={12} /> nota
                </button>
              )}
            </div>
          </div>
        );
      })()}
      {(() => {
        const sundayAtual = sundayOfWeek(today);
        const pendencias = tasks.filter((t) => !t.concluida && t.data && t.data < sundayAtual);
        if (pendencias.length === 0) return null;
        return (
          <div className="kanban-inbox-bar pendencias">
            <span className="kanban-inbox-label"><AlertTriangle size={13} /> Pendências</span>
            <div className="kanban-inbox-chips">
              {pendencias.map((t) => (
                <div
                  key={t.id}
                  className="kanban-chip"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
                  onClick={() => openDetail(t)}
                >
                  <GripVertical size={11} className="kanban-chip-grip" onClick={(e) => e.stopPropagation()} />
                  <input
                    type="checkbox"
                    checked={t.concluida}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => onToggle(t.id)}
                  />
                  <span className="kanban-chip-title">{t.titulo}</span>
                  <span className="kanban-chip-date">{fmtDiaMes(t.data)}</span>
                  <button
                    className="kanban-chip-del"
                    onClick={(e) => { e.stopPropagation(); onDelete(t.id); }}
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })()}
      <div className="kanban-board">
        {weekDates.map((date, i) => {
          const dayTasks = tasks.filter((t) => t.data === date);
          const isToday = date === today;
          return (
            <div
              key={date}
              className={"kanban-col" + (isToday ? " today" : "") + (dragOverDay === date ? " drag-over" : "")}
              onDragOver={(e) => { e.preventDefault(); setDragOverDay(date); }}
              onDragLeave={() => setDragOverDay((d) => (d === date ? null : d))}
              onDrop={(e) => handleDrop(e, date)}
            >
              <div className="kanban-col-header">
                <span className="kanban-col-day">{DAY_LABELS_SHORT[i]}</span>
                <span className="kanban-col-date">{fmtDiaMes(date)}</span>
              </div>
              <div className="kanban-col-body">
                {dayTasks.map((t) => (
                  <div
                    key={t.id}
                    className={"kanban-card" + (t.concluida ? " done" : "")}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
                    onClick={() => openDetail(t)}
                  >
                    <GripVertical size={12} className="kanban-card-grip" onClick={(e) => e.stopPropagation()} />
                    <input
                      type="checkbox"
                      checked={t.concluida}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => onToggle(t.id)}
                    />
                    <span className="kanban-card-title">
                      {t.titulo}
                      {t.notas && <FileText size={11} className="kanban-card-note-icon" />}
                    </span>
                    <button
                      className="kanban-card-del"
                      onClick={(e) => { e.stopPropagation(); onDelete(t.id); }}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {addingDay === date ? (
                  <div className="kanban-add-form">
                    <input
                      autoFocus
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Nova atividade…"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") confirmAdd(date);
                        if (e.key === "Escape") { setAddingDay(null); setDraftTitle(""); }
                      }}
                      onBlur={() => confirmAdd(date)}
                    />
                  </div>
                ) : (
                  <button className="kanban-add-btn" onClick={() => { setAddingDay(date); setDraftTitle(""); }}>
                    <Plus size={12} /> adicionar
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {detailTask && (
        <div className="overlay" onClick={() => setDetailTask(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              Atividade
              <X size={18} style={{ cursor: "pointer" }} onClick={() => setDetailTask(null)} />
            </h3>
            <div className="field">
              <label>Título</label>
              <input
                value={detailTask.titulo}
                onChange={(e) => setDetailTask({ ...detailTask, titulo: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Texto / mensagem (opcional — deixe pronto para copiar depois)</label>
              <textarea
                className="kanban-notas-textarea"
                value={detailTask.notas}
                onChange={(e) => setDetailTask({ ...detailTask, notas: e.target.value })}
                placeholder="Ex: mensagem pronta para enviar ao cliente…"
              />
              {detailTask.notas && (
                <button className="btn-ghost kanban-copy-btn" onClick={copyNotas}>{copyLabel}</button>
              )}
            </div>
            <div className="modal-actions" style={{ justifyContent: "space-between" }}>
              <button
                className="btn-danger"
                onClick={() => { onDelete(detailTask.id); setDetailTask(null); }}
              >
                Excluir
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn-ghost" onClick={() => setDetailTask(null)}>Cancelar</button>
                <button className="btn-primary" style={{ marginLeft: 0 }} onClick={saveDetail}>Salvar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("inicio");
  const [loading, setLoading] = useState(true);
  const [demands, setDemands] = useState([]);
  const [clients, setClients] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [transacoes, setTransacoes] = useState([]);
  const [notasReuniao, setNotasReuniao] = useState([]);
  const [contratosGerados, setContratosGerados] = useState([]);
  const [tiposProducao, setTiposProducao] = useState(DEFAULT_TIPOS);
  const [tiposReceita, setTiposReceita] = useState(DEFAULT_TIPOS_RECEITA);
  const [categoriasEquipamento, setCategoriasEquipamento] = useState(DEFAULT_CATEGORIAS_EQUIP);
  const [coresStatus, setCoresStatus] = useState({});
  const [statusDemandas, setStatusDemandas] = useState([]);
  const [kanbanTasks, setKanbanTasks] = useState([]);
  const [quickNoteInput, setQuickNoteInput] = useState("");
  const [demandForm, setDemandForm] = useState(null);
  const [demandaAFinalizar, setDemandaAFinalizar] = useState(null);
  const [clientForm, setClientForm] = useState(null);
  const [capaUploading, setCapaUploading] = useState(false);
  const [transacaoForm, setTransacaoForm] = useState(null);
  const [retiradaReservaForm, setRetiradaReservaForm] = useState(null);
  const [notaReuniaoForm, setNotaReuniaoForm] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [proposalClienteFilter, setProposalClienteFilter] = useState("");
  const [proposalStatusFilter, setProposalStatusFilter] = useState("Pendente");
  const [proposalValorSort, setProposalValorSort] = useState(null);
  const [clientView, setClientView] = useState("grade");
  const [clientViewInfo, setClientViewInfo] = useState(null);
  const [clientArquivos, setClientArquivos] = useState([]);
  const [mostrarClientesRascunho, setMostrarClientesRascunho] = useState(false);
  const [financeClienteFilter, setFinanceClienteFilter] = useState("");
  const [despesasPagasOcultas, setDespesasPagasOcultas] = useState(() => {
    try { return localStorage.getItem("fin_despesas_pagas_ocultas") === "1"; } catch { return false; }
  });
  const [monthAnchor, setMonthAnchor] = useState(mesRef(todayISO()));
  const [parcelasInput, setParcelasInput] = useState(1);
  // Datas escolhidas à mão para as parcelas de uma receita (índice da parcela → data). As demais seguem o mês.
  const [datasParcelas, setDatasParcelas] = useState({});
  const [repeticaoFreq, setRepeticaoFreq] = useState("mensal");
  const [metas, setMetas] = useState({});
  const [metasAnuais, setMetasAnuais] = useState({});
  const [metasClientesNovos, setMetasClientesNovos] = useState({});
  const [tags, setTags] = useState([]);
  const [openFilterMenu, setOpenFilterMenu] = useState(null);
  const [metaInputValue, setMetaInputValue] = useState("");
  const [metaAnualInputValue, setMetaAnualInputValue] = useState("");
  const [metaClientesInputValue, setMetaClientesInputValue] = useState("");
  const [parametrosFinanceiros, setParametrosFinanceiros] = useState({ pctImposto: 0, pctReserva: 0, pctInss: 11 });
  const parametrosFinanceirosRef = useRef(parametrosFinanceiros);
  parametrosFinanceirosRef.current = parametrosFinanceiros;
  const [pctImpostoInput, setPctImpostoInput] = useState("");
  const [pctReservaInput, setPctReservaInput] = useState("");
  const [proLaborePorMes, setProLaborePorMes] = useState({});
  const [proLaboreMesInput, setProLaboreMesInput] = useState("");

  useEffect(() => {
    setPctImpostoInput(parametrosFinanceiros.pctImposto ? String(parametrosFinanceiros.pctImposto) : "");
    setPctReservaInput(parametrosFinanceiros.pctReserva ? String(parametrosFinanceiros.pctReserva) : "");
  }, [parametrosFinanceiros]);

  useEffect(() => {
    setProLaboreMesInput(proLaborePorMes[monthAnchor] ? String(proLaborePorMes[monthAnchor]) : "");
  }, [monthAnchor, proLaborePorMes]);

  useEffect(() => {
    if (!clientViewInfo) {
      setClientArquivos([]);
      return;
    }
    let cancelado = false;
    api
      .listArquivosCliente(clientViewInfo.id)
      .then((lista) => {
        if (!cancelado) setClientArquivos(lista);
      })
      .catch((e) => console.error("Falha ao carregar arquivos do cliente", e));
    return () => {
      cancelado = true;
    };
  }, [clientViewInfo]);

  useEffect(() => {
    setMetaInputValue(metas[monthAnchor] ? String(metas[monthAnchor]) : "");
    setMetaClientesInputValue(metasClientesNovos[monthAnchor] ? String(metasClientesNovos[monthAnchor]) : "");
  }, [monthAnchor, metas, metasClientesNovos]);

  useEffect(() => {
    const ano = monthAnchor.slice(0, 4);
    setMetaAnualInputValue(metasAnuais[ano] ? String(metasAnuais[ano]) : "");
  }, [monthAnchor, metasAnuais]);
  const [novoTipoInput, setNovoTipoInput] = useState("");
  const [configSecaoAtiva, setConfigSecaoAtiva] = useState(null);
  const [equipeMembros, setEquipeMembros] = useState([]);
  const [equipeErro, setEquipeErro] = useState("");
  const [materiais, setMateriais] = useState([]);
  const [agendaCliente, setAgendaCliente] = useState([]);
  const entregasNaAgenda = useMemo(() => entregasParaAgenda(demands), [demands]);
  const [recadosRows, setRecadosRows] = useState([]);
  const [colabErro, setColabErro] = useState("");
  const [cronogramaAberto, setCronogramaAberto] = useState(null); // null | { clienteId } (cronograma de um cliente)
  const [tipoEditando, setTipoEditando] = useState(null);
  const [tipoEditValue, setTipoEditValue] = useState("");
  const [novoTipoReceitaInput, setNovoTipoReceitaInput] = useState("");
  const [tipoReceitaEditando, setTipoReceitaEditando] = useState(null);
  const [tipoReceitaEditValue, setTipoReceitaEditValue] = useState("");
  const [novaCategoriaDespesaInput, setNovaCategoriaDespesaInput] = useState("");
  const [categoriaDespesaEditando, setCategoriaDespesaEditando] = useState(null);
  const [categoriaDespesaEditValue, setCategoriaDespesaEditValue] = useState("");
  const [novoStatusDemandaInput, setNovoStatusDemandaInput] = useState("");
  const [statusDemandaEditando, setStatusDemandaEditando] = useState(null);
  const [statusDemandaEditValue, setStatusDemandaEditValue] = useState("");
  const [novaCategoriaEquipInput, setNovaCategoriaEquipInput] = useState("");
  const [categoriaEquipEditando, setCategoriaEquipEditando] = useState(null);
  const [categoriaEquipEditValue, setCategoriaEquipEditValue] = useState("");
  const [hideValues, setHideValues] = useState(false);
  const [railCollapsed, setRailCollapsed] = useState(() => {
    try {
      return localStorage.getItem("railCollapsed") === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("railCollapsed", railCollapsed ? "1" : "0");
    } catch {
      // ignora — localStorage indisponível não deve quebrar o app
    }
  }, [railCollapsed]);
  const [dismissedNotifications, setDismissedNotifications] = useState(() => new Set());
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [equipamentos, setEquipamentos] = useState([]);
  const [equipamentoForm, setEquipamentoForm] = useState(null);
  const [equipFiltroCategoria, setEquipFiltroCategoria] = useState("");
  const [equipFiltroStatus, setEquipFiltroStatus] = useState("");
  const equipFileInputRef = useRef(null);
  const [processosCategorias, setProcessosCategorias] = useState([]);
  const [processosDocumentos, setProcessosDocumentos] = useState([]);
  const [processoForm, setProcessoForm] = useState(null);
  const [processoNovoArquivo, setProcessoNovoArquivo] = useState(null);
  const [novaCategoriaProcessoInput, setNovaCategoriaProcessoInput] = useState("");
  const [processoFiltroCategoria, setProcessoFiltroCategoria] = useState("");
  const processoPreviewUrls = useRef(new Map());
  const processoFileInputRef = useRef(null);
  const contratoImportPendenteRef = useRef(null);

  const [toast, setToast] = useState(null);
  const clientsRef = useRef(clients);
  const demandsRef = useRef(demands);
  const proposalsRef = useRef(proposals);
  const transacoesRef = useRef(transacoes);
  const notasReuniaoRef = useRef(notasReuniao);
  const contratosGeradosRef = useRef(contratosGerados);
  const clientViewInfoRef = useRef(clientViewInfo);
  clientsRef.current = clients;
  demandsRef.current = demands;
  const salvandoDemandas = useRef(0);
  const propostaParaReabrirRef = useRef(null);
  const tiposProducaoRef = useRef(tiposProducao);
  tiposProducaoRef.current = tiposProducao;
  const [propostaModal, setPropostaModal] = useState(null); // { tipo: 'aprovar'|'recusar'|'editar', id }
  const demandFormAberto = useRef(false);
  proposalsRef.current = proposals;
  transacoesRef.current = transacoes;
  notasReuniaoRef.current = notasReuniao;
  contratosGeradosRef.current = contratosGerados;
  clientViewInfoRef.current = clientViewInfo;

  useEffect(() => {
    (async () => {
      const load = (label, fn, setter, fallback) =>
        fn().catch(async (e) => {
          console.warn("Falha ao carregar " + label + ", tentando novamente…", e);
          await new Promise((r) => setTimeout(r, 700));
          return fn();
        }).then(setter, (e) => {
          console.error("Falha ao carregar " + label, e);
          setter(fallback);
        });
      await Promise.all([
        load("demandas", api.listDemandas, setDemands, []),
        carregarEquipe(),
        carregarColaboracao(),
        load("clientes", api.listClientes, setClients, []),
        load("propostas", api.listPropostas, setProposals, []),
        load("transações", api.listTransacoes, setTransacoes, []),
        load("notas de reunião", api.listNotasReuniao, setNotasReuniao, []),
        load("contratos salvos", api.listContratosGerados, setContratosGerados, []),
        load("tipos de produção", () => api.seedTiposProducaoSeVazio(DEFAULT_TIPOS), setTiposProducao, DEFAULT_TIPOS),
        load("tipos de receita", () => api.seedTiposReceitaSeVazio(DEFAULT_TIPOS_RECEITA), setTiposReceita, DEFAULT_TIPOS_RECEITA),
        load(
          "categorias de equipamento",
          () => api.seedCategoriasEquipamentoSeVazio(DEFAULT_CATEGORIAS_EQUIP),
          setCategoriasEquipamento,
          DEFAULT_CATEGORIAS_EQUIP
        ),
        load("cores de status", api.listCoresStatus, setCoresStatus, {}),
        load(
          "status de demandas",
          () => api.seedStatusDemandasSeVazio(DEFAULT_STATUS_DEMANDAS.map((s, i) => ({ id: "sd_" + i, ...s }))),
          setStatusDemandas,
          DEFAULT_STATUS_DEMANDAS.map((s, i) => ({ id: "sd_" + i, ...s }))
        ),
        load("tarefas do kanban", api.listKanbanTasks, setKanbanTasks, []),
        load("metas", api.listMetasMensais, setMetas, {}),
        load("metas anuais", api.listMetasAnuais, setMetasAnuais, {}),
        load("meta de clientes", api.listMetasClientesMensais, setMetasClientesNovos, {}),
        load("parâmetros financeiros", api.getParametrosFinanceiros, setParametrosFinanceiros, { pctImposto: 0, pctReserva: 0, pctInss: 11 }),
        load("pró-labore mensal", api.listProLaboreMensal, setProLaborePorMes, {}),
        load("tags", api.listTags, setTags, []),
        load("equipamentos", api.listEquipamentos, setEquipamentos, []),
        load(
          "categorias de processos",
          () => api.seedProcessosCategoriasSeVazio(DEFAULT_PROCESSOS_CATEGORIAS),
          setProcessosCategorias,
          DEFAULT_PROCESSOS_CATEGORIAS
        ),
        load("documentos de processos", api.listProcessosDocumentos, setProcessosDocumentos, []),
      ]);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    function computeProximoNumeroProposta() {
      let maior = 0;
      for (const p of proposalsRef.current) {
        const m = String(p.numero || "").match(/^(\d+)/);
        if (m) {
          const n = parseInt(m[1], 10);
          if (n > maior) maior = n;
        }
      }
      return String(maior + 1).padStart(3, "0");
    }

    function onMessage(ev) {
      if (!ev.data || !ev.data.type) return;
      if (ev.data.type === "fuzz:proposta-pronta") {
        if (ev.source) {
          ev.source.postMessage(
            {
              type: "fuzz:init-proposta",
              payload: {
                proximoNumero: computeProximoNumeroProposta(),
                clientes: clientsRef.current,
                tipos: tiposProducaoRef.current,
                editar: propostaParaReabrirRef.current,
              },
            },
            "*"
          );
          propostaParaReabrirRef.current = null;
        }
        return;
      }
      if (ev.data.type === "fuzz:contrato-pronto") {
        if (ev.source) {
          const importar = contratoImportPendenteRef.current;
          contratoImportPendenteRef.current = null;
          ev.source.postMessage(
            {
              type: "fuzz:init-contrato",
              payload: {
                clientes: clientsRef.current,
                contratos: contratosGeradosRef.current,
                importar,
              },
            },
            "*"
          );
        }
        return;
      }
      if (ev.data.type === "fuzz:contrato-salvar") {
        const c = (ev.data.payload || {}).contrato;
        if (!c || !c.id) return;
        const atual = contratosGeradosRef.current;
        const existente = atual.find((x) => x.id === c.id);
        const salvo = { id: c.id, clienteId: c.clienteId || "", titulo: c.titulo || "", dados: c.dados || {}, atualizadoEm: new Date().toISOString() };
        const lista = existente ? atual.map((x) => (x.id === c.id ? salvo : x)) : [salvo, ...atual];
        persistContratosGerados(lista);
        if (ev.source) ev.source.postMessage({ type: "fuzz:contratos-atualizados", payload: { contratos: lista, salvoId: c.id } }, "*");
        setToast("Contrato salvo — dá pra reabrir e alterar em \"Contratos salvos\".");
        setTimeout(() => setToast(null), 5000);
        return;
      }
      if (ev.data.type === "fuzz:contrato-excluir") {
        const id = (ev.data.payload || {}).id;
        const lista = contratosGeradosRef.current.filter((x) => x.id !== id);
        persistContratosGerados(lista);
        if (ev.source) ev.source.postMessage({ type: "fuzz:contratos-atualizados", payload: { contratos: lista, salvoId: null } }, "*");
        return;
      }
      if (ev.data.type === "fuzz:anexar-cliente") {
        const payload = ev.data.payload || {};
        (async () => {
          try {
            const { data: { user } } = await supabase.auth.getUser();
            await api.uploadArquivoCliente(user.id, payload.clienteId, payload.tipo, payload.blob, payload.nome);
            if (clientViewInfoRef.current && clientViewInfoRef.current.id === payload.clienteId) {
              const lista = await api.listArquivosCliente(payload.clienteId);
              setClientArquivos(lista);
            }
            setToast("Cópia do " + (payload.tipo === "contrato" ? "contrato" : "proposta") + " salva no cadastro do cliente.");
            setTimeout(() => setToast(null), 6000);
          } catch (e) {
            console.error("Falha ao anexar arquivo ao cliente", e);
            setToast("Não consegui salvar a cópia no cliente: " + (e?.message || e?.error_description || JSON.stringify(e)));
            setTimeout(() => setToast(null), 12000);
          }
        })();
        return;
      }
      if (ev.data.type !== "fuzz:proposta-concluida") return;
      const p = ev.data.payload;
      const nomeCliente = (p.cliente.nome || "").trim();
      if (!nomeCliente) return;

      const cnpjDigits = (p.cliente.cnpj || "").replace(/\D/g, "");
      const currentClients = clientsRef.current;
      let match = null;
      if (cnpjDigits) {
        match = currentClients.find((c) => (c.cnpj || "").replace(/\D/g, "") === cnpjDigits && cnpjDigits.length > 0);
      }
      if (!match) {
        match = currentClients.find((c) => c.nome.trim().toLowerCase() === nomeCliente.toLowerCase());
      }

      let clientId;
      let clientList;
      if (match) {
        clientId = match.id;
        const updated = {
          ...match,
          nome: match.nome || nomeCliente,
          razaoSocial: match.razaoSocial || p.cliente.razaoSocial || "",
          cnpj: match.cnpj || p.cliente.cnpj || "",
          endereco: match.endereco || p.cliente.endereco || "",
          bairro: match.bairro || p.cliente.bairro || "",
          municipio: match.municipio || p.cliente.municipio || "",
          estado: match.estado || p.cliente.estado || "",
          cep: match.cep || p.cliente.cep || "",
          telefone: match.telefone || p.cliente.telefone || "",
        };
        clientList = currentClients.map((c) => (c.id === match.id ? updated : c));
      } else {
        const novo = {
          ...emptyClient(),
          nome: nomeCliente,
          razaoSocial: p.cliente.razaoSocial || "",
          cnpj: p.cliente.cnpj || "",
          endereco: p.cliente.endereco || "",
          bairro: p.cliente.bairro || "",
          municipio: p.cliente.municipio || "",
          estado: p.cliente.estado || "",
          cep: p.cliente.cep || "",
          telefone: p.cliente.telefone || "",
          observacoes: "Cliente criado automaticamente a partir da Proposta nº " + p.numero,
          rascunho: true,
        };
        clientId = novo.id;
        clientList = [novo, ...currentClients];
      }

      (async () => {
        try {
          // Aguarda o cliente ser salvo antes da proposta, já que ela referencia
          // cliente_id por chave estrangeira — salvar em paralelo arrisca a proposta
          // tentar gravar antes do cliente novo existir no banco e falhar silenciosamente.
          await persistClients(clientList);

          // Reaberta ou já salva nesta tela: atualiza a mesma proposta em vez de duplicar.
          const existente = p.propostaId ? proposalsRef.current.find((x) => x.id === p.propostaId) : null;
          const guardaCompleta =
            proposalsRef.current.some((x) => x.dados !== undefined) || transacoesRef.current.some((t) => t.propostaId !== undefined);
          const campos = {
            numero: p.numero,
            titulo: p.titulo || "Proposta sem título",
            tipo: p.tipo || DEFAULT_TIPOS[0],
            clienteId: clientId,
            clienteNome: nomeCliente,
            valorTotal: p.valorTotal || 0,
            ...(guardaCompleta && { dados: p.dados }),
          };
          const proposta = existente
            ? { ...existente, ...campos }
            : { id: "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7), ...campos, dataGeracao: todayISO(), status: "Pendente" };
          await persistProposals(
            existente ? proposalsRef.current.map((x) => (x.id === proposta.id ? proposta : x)) : [proposta, ...proposalsRef.current]
          );
          if (ev.source) ev.source.postMessage({ type: "fuzz:proposta-salva", payload: { id: proposta.id } }, "*");

          const repetida = proposalsRef.current.find((x) => x.id !== proposta.id && x.numero && x.numero === proposta.numero);
          setToast(
            (repetida ? "Atenção: o nº " + proposta.numero + " já é usado na proposta de " + repetida.clienteNome + ". " : "") +
            (existente
              ? "Proposta nº " + p.numero + " atualizada." + (existente.status === "Confirmada" ? " A demanda e as receitas já criadas não mudam sozinhas." : "")
              : (match ? "Cliente atualizado" : "Cliente criado") + ": " + nomeCliente + " · proposta nº " + p.numero + " adicionada em Propostas.")
          );
          setTimeout(() => setToast(null), repetida ? 12000 : 6000);
        } catch (e) {
          console.error("Falha ao salvar cliente/proposta do Gerador", e);
          setToast("Não consegui salvar a proposta no painel: " + (e?.message || e?.error_description || JSON.stringify(e)));
          setTimeout(() => setToast(null), 12000);
        }
      })();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  async function persistProposals(list) {
    const prev = proposalsRef.current;
    setProposals(list);
    try {
      await api.syncPropostas(prev, list);
    } catch (e) {
      console.error("Falha ao salvar propostas", e);
    }
  }

  function avisar(texto) {
    setToast(texto);
    setTimeout(() => setToast(null), 6000);
  }

  // false enquanto a migração 029 não for rodada
  const temColunasProposta = proposals.some((p) => p.dados !== undefined) || transacoes.some((t) => t.propostaId !== undefined);

  async function aprovarProposta(prop, { criarDemanda, receitas, forma }) {
    setPropostaModal(null);
    let demandaId = vinculosDaProposta(prop, demandsRef.current, transacoesRef.current).demandas[0]?.id || "";
    if (criarDemanda) {
      const maiorOrdem = demandsRef.current.reduce((max, x) => Math.max(max, x.ordem || 0), 0);
      const novaDemanda = {
        ...emptyDemand(),
        projeto: prop.titulo,
        clienteId: prop.clienteId,
        tipo: prop.tipo,
        ordem: maiorOrdem + 10,
        observacoes: "Gerada a partir da Proposta nº " + prop.numero + (prop.valorTotal ? " — valor: R$ " + prop.valorTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : ""),
      };
      demandaId = novaDemanda.id;
      // A receita aponta pra demanda, então a demanda precisa ser salva primeiro.
      await persistDemands([...demandsRef.current, novaDemanda]);
    }

    await persistProposals(
      proposalsRef.current.map((p) =>
        p.id === prop.id ? { ...p, status: "Confirmada", dataConfirmacao: todayISO(), ...(temColunasProposta && { demandaId }) } : p
      )
    );

    const clienteVinculado = clientsRef.current.find((c) => c.id === prop.clienteId);
    if (clienteVinculado && clienteVinculado.rascunho) {
      persistClients(clientsRef.current.map((c) => (c.id === prop.clienteId ? { ...c, rascunho: false } : c)));
    }

    if (receitas.length > 0) {
      const grupo = receitas.length > 1 ? "grp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6) : "";
      const novas = receitas.map((valor, i) => ({
        ...emptyTransacao("Receita"),
        id: "t_" + Date.now() + "_" + i + "_" + Math.random().toString(36).slice(2, 5),
        descricao: prop.titulo,
        valor: String(parseFloat(valor)),
        data: "", // fica aguardando o dono confirmar quando será paga
        demandaId,
        clienteId: prop.clienteId,
        tipoReceita: tiposReceita[0] || "",
        observacoes: "Gerada automaticamente a partir da Proposta nº " + prop.numero,
        parcelaGrupoId: grupo,
        parcelaAtual: grupo ? i + 1 : null,
        parcelaTotal: grupo ? receitas.length : null,
        ...(temColunasProposta && { formaPagamento: forma, propostaId: prop.id }),
      }));
      await persistTransacoes([...transacoesRef.current, ...novas]);
    }

    const partes = [criarDemanda ? "demanda criada" : "", receitas.length ? (receitas.length === 1 ? "receita aguardando data" : receitas.length + " parcelas aguardando data") : ""].filter(Boolean);
    avisar("Proposta aprovada" + (partes.length ? ": " + partes.join(" e ") + "." : "."));
  }

  async function recusarProposta(prop, apagar = { demandas: [], receitas: [] }) {
    setPropostaModal(null);
    if (apagar.receitas.length > 0 || apagar.demandas.length > 0) {
      // Receitas recebidas nunca são apagadas. O que ficar ligado a uma demanda apagada solta a ligação.
      await persistTransacoes(
        transacoesRef.current
          .filter((t) => !(apagar.receitas.includes(t.id) && t.statusPagamento !== "Pago"))
          .map((t) => (apagar.demandas.includes(t.demandaId) ? { ...t, demandaId: "" } : t))
      );
    }
    if (apagar.demandas.length > 0) {
      await persistDemands(demandsRef.current.filter((d) => !apagar.demandas.includes(d.id)));
    }
    await persistProposals(
      proposalsRef.current.map((p) =>
        p.id === prop.id
          ? { ...p, status: "Recusada", dataConfirmacao: "", ...(apagar.demandas.includes(p.demandaId) && { demandaId: "" }) }
          : p
      )
    );
    const total = apagar.demandas.length + apagar.receitas.length;
    avisar("Proposta recusada" + (total ? " e " + total + (total === 1 ? " item apagado." : " itens apagados.") : "."));
  }

  function salvarDadosProposta(prop) {
    setPropostaModal(null);
    persistProposals(proposalsRef.current.map((p) => (p.id === prop.id ? prop : p)));
  }

  function adiarFollowUp(prop, data) {
    setPropostaModal(null);
    persistProposals(proposalsRef.current.map((p) => (p.id === prop.id ? { ...p, retornoPrevisto: data } : p)));
  }

  function abrirGeradorNovo() {
    propostaParaReabrirRef.current = null;
    setTab("propostas");
  }

  function reabrirProposta(prop) {
    propostaParaReabrirRef.current = { id: prop.id, dados: prop.dados };
    setPropostaModal(null);
    setClientViewInfo(null);
    setTab("propostas");
  }

  function definirVencimento(t, data) {
    persistTransacoes(transacoesRef.current.map((x) => (x.id === t.id ? { ...x, data } : x)));
  }

  function removeProposal(id) {
    persistProposals(proposalsRef.current.filter((p) => p.id !== id));
    setConfirmDelete(null);
  }

  function importarPropostaParaContrato(p) {
    contratoImportPendenteRef.current = {
      tipo: p.tipo,
      valor: p.valorTotal,
      clienteId: p.clienteId,
    };
    setTab("contratos");
  }

  async function persistTransacoes(listaOriginal) {
    const prev = transacoesRef.current;
    const { list } = reconciliarAutomaticos(listaOriginal, parametrosFinanceirosRef.current.pctImposto);
    setTransacoes(list);
    try {
      await api.syncTransacoes(prev, list);
    } catch (e) {
      console.error("Falha ao salvar transações", e);
    }
  }

  // Ao abrir o painel: acerta o imposto automático e garante a categoria dele.
  useEffect(() => {
    if (loading) return;
    const pct = parametrosFinanceirosRef.current.pctImposto;
    if (reconciliarAutomaticos(transacoesRef.current, pct).mudou) persistTransacoes(transacoesRef.current);
    if ((parseFloat(pct) || 0) > 0 && !tags.some((tg) => tg.nome === CATEGORIA_IMPOSTO)) createTag(CATEGORIA_IMPOSTO, "#D9A441");
  }, [loading]);

  function toggleNotaEmitida(t) {
    persistTransacoes(
      transacoesRef.current.map((x) =>
        x.id !== t.id ? x : x.notaEmitida ? { ...x, notaEmitida: false, dataNotaEmitida: "" } : { ...x, notaEmitida: true, dataNotaEmitida: todayISO() }
      )
    );
  }

  function retirarDaReserva() {
    const valor = parseFloat(retiradaReservaForm.valor) || 0;
    if (valor <= 0) return;
    addTipoReceita(TIPO_RECEITA_RETIRADA_RESERVA);
    const nova = {
      ...emptyTransacao("Receita"),
      categoria: "",
      tipoReceita: TIPO_RECEITA_RETIRADA_RESERVA,
      descricao: retiradaReservaForm.descricao.trim() || "Retirada da reserva",
      valor: String(valor),
      data: retiradaReservaForm.data || todayISO(),
      statusPagamento: "Pago",
    };
    persistTransacoes([nova, ...transacoesRef.current]);
    setRetiradaReservaForm(null);
    setToast("Retirada de R$ " + valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) + " lançada no financeiro.");
    setTimeout(() => setToast(null), 6000);
  }

  async function persistContratosGerados(list) {
    const prev = contratosGeradosRef.current;
    contratosGeradosRef.current = list;
    setContratosGerados(list);
    try {
      await api.syncContratosGerados(prev, list);
    } catch (e) {
      console.error("Falha ao salvar contratos", e);
      setToast("Não consegui salvar o contrato: " + (e?.message || e?.error_description || JSON.stringify(e)));
      setTimeout(() => setToast(null), 12000);
    }
  }

  async function persistNotasReuniao(list) {
    const prev = notasReuniaoRef.current;
    setNotasReuniao(list);
    try {
      await api.syncNotasReuniao(prev, list);
    } catch (e) {
      console.error("Falha ao salvar notas de reunião", e);
    }
  }

  function saveNotaReuniao(nota) {
    const limpa = { ...nota, conteudo: nota.conteudo.trim(), titulo: nota.titulo.trim(), clienteNomeLivre: nota.clienteNomeLivre.trim() };
    const exists = notasReuniaoRef.current.some((x) => x.id === limpa.id);
    persistNotasReuniao(exists ? notasReuniaoRef.current.map((x) => (x.id === limpa.id ? limpa : x)) : [limpa, ...notasReuniaoRef.current]);
    setNotaReuniaoForm(null);
  }

  function removeNotaReuniao(id) {
    persistNotasReuniao(notasReuniaoRef.current.filter((x) => x.id !== id));
    setConfirmDelete(null);
  }

  function addPeriodoToDate(iso, n, frequencia) {
    const d = new Date(iso + "T00:00:00");
    if (frequencia === "semanal") d.setDate(d.getDate() + n * 7);
    else if (frequencia === "semestral") d.setMonth(d.getMonth() + n * 6);
    else if (frequencia === "anual") d.setMonth(d.getMonth() + n * 12);
    else d.setMonth(d.getMonth() + n);
    return d.toISOString().slice(0, 10);
  }

  function saveTransacao(t, parcelas, frequencia, datas) {
    const exists = transacoes.some((x) => x.id === t.id);
    if (!exists && parcelas && parcelas > 1 && t.data) {
      const grupoId = "grp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      const valorFormatado = (parseFloat(t.valor) || 0).toFixed(2);
      const novas = [];
      for (let i = 0; i < parcelas; i++) {
        novas.push({
          ...t,
          id: "t_" + Date.now() + "_" + i + "_" + Math.random().toString(36).slice(2, 5),
          valor: valorFormatado,
          data: (i > 0 && datas && datas[i]) || addPeriodoToDate(t.data, i, frequencia || "mensal"),
          parcelaGrupoId: grupoId,
          parcelaAtual: i + 1,
          parcelaTotal: parcelas,
          notaEmitida: false,
          dataNotaEmitida: "",
        });
      }
      persistTransacoes([...novas, ...transacoes]);
    } else {
      const list = exists ? transacoes.map((x) => (x.id === t.id ? t : x)) : [t, ...transacoes];
      persistTransacoes(list);
    }
    setTransacaoForm(null);
    setParcelasInput(1);
    setDatasParcelas({});
    setRepeticaoFreq("mensal");
  }

  function removeTransacao(id, todasParcelas) {
    if (todasParcelas) {
      const alvo = transacoes.find((t) => t.id === id);
      if (alvo && alvo.parcelaGrupoId) {
        persistTransacoes(transacoes.filter((t) => t.parcelaGrupoId !== alvo.parcelaGrupoId));
        setConfirmDelete(null);
        return;
      }
    }
    persistTransacoes(transacoes.filter((t) => t.id !== id));
    setConfirmDelete(null);
  }

  async function persistMetas(obj) {
    const prev = metas;
    setMetas(obj);
    try {
      await api.syncMetasMensais(prev, obj);
    } catch (e) {
      console.error("Falha ao salvar metas", e);
    }
  }

  function setMetaDoMes(mes, valor) {
    persistMetas({ ...metas, [mes]: valor });
  }

  async function persistMetasAnuais(obj) {
    const prev = metasAnuais;
    setMetasAnuais(obj);
    try {
      await api.syncMetasAnuais(prev, obj);
    } catch (e) {
      console.error("Falha ao salvar metas anuais", e);
    }
  }

  function setMetaAnual(ano, valor) {
    persistMetasAnuais({ ...metasAnuais, [ano]: valor });
  }

  async function persistMetasClientes(obj) {
    const prev = metasClientesNovos;
    setMetasClientesNovos(obj);
    try {
      await api.syncMetasClientesMensais(prev, obj);
    } catch (e) {
      console.error("Falha ao salvar meta de clientes", e);
    }
  }

  function setMetaClientesDoMes(mes, valor) {
    persistMetasClientes({ ...metasClientesNovos, [mes]: valor });
  }

  async function salvarParametrosFinanceiros(partial) {
    // Mescla sobre o valor mais recente via ref (não sobre o estado capturado no
    // closure do botão) — assim, clicar em "Salvar" de dois campos em sequência
    // rápida não faz um sobrescrever o outro.
    const merged = { ...parametrosFinanceirosRef.current, ...partial };
    parametrosFinanceirosRef.current = merged;
    setParametrosFinanceiros(merged);
    if ("pctImposto" in partial) persistTransacoes(transacoesRef.current);
    try {
      await api.setParametrosFinanceiros(merged);
    } catch (e) {
      console.error("Falha ao salvar parâmetros financeiros", e);
    }
  }

  async function persistProLaborePorMes(obj) {
    const prev = proLaborePorMes;
    setProLaborePorMes(obj);
    try {
      await api.syncProLaboreMensal(prev, obj);
    } catch (e) {
      console.error("Falha ao salvar pró-labore mensal", e);
    }
  }

  function confirmarProLaboreMes(mes, valorStr) {
    const valor = parseFloat(valorStr) || 0;
    persistProLaborePorMes({ ...proLaborePorMes, [mes]: valor });
    const idProLabore = "prolabore_" + mes;
    let list = transacoesRef.current;
    if (valor <= 0) {
      persistTransacoes(list.filter((t) => t.id !== idProLabore));
      return;
    }
    const categoriaExistente = tags.find((tg) => /labore/i.test(tg.nome))?.nome;
    const categoriaProLabore = categoriaExistente || "Pró Labore";
    if (!categoriaExistente) createTag(categoriaProLabore, "#9B87C4");
    const existenteProLabore = list.find((t) => t.id === idProLabore);
    const dadosProLabore = {
      ...emptyTransacao("Despesa"),
      id: idProLabore,
      descricao: "Pró-labore " + mesLabel(mes),
      categoria: existenteProLabore?.categoria || categoriaProLabore,
      natureza: "Fixa",
      valor: String(valor),
      data: mes + "-05",
      statusPagamento: existenteProLabore ? existenteProLabore.statusPagamento : "Pendente",
    };
    list = existenteProLabore
      ? list.map((t) => (t.id === idProLabore ? { ...t, ...dadosProLabore } : t))
      : [dadosProLabore, ...list];

    persistTransacoes(list);
  }

  async function persistTags(list) {
    const prev = tags;
    setTags(list);
    try {
      await api.syncTags(prev, list);
    } catch (e) {
      console.error("Falha ao salvar tags", e);
    }
  }

  function createTag(nome, cor) {
    const limpo = nome.trim();
    if (!limpo) return null;
    const existente = tags.find((tg) => tg.nome.toLowerCase() === limpo.toLowerCase());
    if (existente) return existente;
    const nova = emptyTag(limpo, cor || TAG_COLORS[tags.length % TAG_COLORS.length]);
    persistTags([...tags, nova]);
    return nova;
  }

  function deleteTag(id) {
    persistTags(tags.filter((tg) => tg.id !== id));
  }

  function renameTag(id, novoNome, novaCor) {
    const limpo = novoNome.trim();
    if (!limpo) return;
    const atual = tags.find((tg) => tg.id === id);
    if (!atual) return;
    persistTags(tags.map((tg) => (tg.id === id ? { ...tg, nome: limpo, cor: novaCor || tg.cor } : tg)));
    if (atual.nome !== limpo && transacoesRef.current.some((t) => t.tipo === "Despesa" && t.categoria === atual.nome)) {
      persistTransacoes(
        transacoesRef.current.map((t) => (t.tipo === "Despesa" && t.categoria === atual.nome ? { ...t, categoria: limpo } : t))
      );
    }
  }

  async function persistStatusDemandas(list) {
    const prev = statusDemandas;
    setStatusDemandas(list);
    try {
      await api.syncStatusDemandas(prev, list);
    } catch (e) {
      console.error("Falha ao salvar status de demandas", e);
    }
  }

  function createStatusDemanda(nome, cor) {
    const limpo = nome.trim();
    if (!limpo) return null;
    const existente = statusDemandas.find((s) => s.nome.toLowerCase() === limpo.toLowerCase());
    if (existente) return existente;
    const novo = { id: "sd_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), nome: limpo, cor: cor || TAG_COLORS[statusDemandas.length % TAG_COLORS.length] };
    persistStatusDemandas([...statusDemandas, novo]);
    return novo;
  }

  function deleteStatusDemanda(id) {
    persistStatusDemandas(statusDemandas.filter((s) => s.id !== id));
  }

  function renameStatusDemanda(id, novoNome, novaCor) {
    const limpo = novoNome.trim();
    if (!limpo) return;
    const atual = statusDemandas.find((s) => s.id === id);
    if (!atual) return;
    persistStatusDemandas(statusDemandas.map((s) => (s.id === id ? { ...s, nome: limpo, cor: novaCor || s.cor } : s)));
    if (atual.nome !== limpo && demandsRef.current.some((d) => d.status === atual.nome)) {
      persistDemands(demandsRef.current.map((d) => (d.status === atual.nome ? { ...d, status: limpo } : d)));
    }
  }

  useEffect(() => {
    if (!openFilterMenu) return;
    function onDocClick() {
      setOpenFilterMenu(null);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [openFilterMenu]);

  function toggleStatusPagamento(t) {
    persistTransacoes(transacoes.map((x) => (x.id === t.id ? { ...x, statusPagamento: x.statusPagamento === "Pago" ? "Pendente" : "Pago" } : x)));
  }


  async function persistTipos(list) {
    const prev = tiposProducao;
    setTiposProducao(list);
    try {
      await api.syncTiposProducao(prev, list);
    } catch (e) {
      console.error("Falha ao salvar tipos de produção", e);
    }
  }

  function addTipoProducao(nome) {
    const limpo = nome.trim();
    if (!limpo || tiposProducao.includes(limpo)) return;
    persistTipos([...tiposProducao, limpo]);
  }

  function removeTipoProducao(nome) {
    persistTipos(tiposProducao.filter((t) => t !== nome));
  }

  function renomearTipoProducao(nomeAntigo, nomeNovo) {
    const limpo = nomeNovo.trim();
    if (!limpo || limpo === nomeAntigo || tiposProducao.includes(limpo)) return;
    persistTipos(tiposProducao.map((t) => (t === nomeAntigo ? limpo : t)));
    if (demandsRef.current.some((d) => d.tipo === nomeAntigo)) {
      persistDemands(demandsRef.current.map((d) => (d.tipo === nomeAntigo ? { ...d, tipo: limpo } : d)));
    }
    if (proposalsRef.current.some((p) => p.tipo === nomeAntigo)) {
      persistProposals(proposalsRef.current.map((p) => (p.tipo === nomeAntigo ? { ...p, tipo: limpo } : p)));
    }
    if (transacoesRef.current.some((t) => t.tipo === "Receita" && t.categoria === nomeAntigo)) {
      persistTransacoes(
        transacoesRef.current.map((t) => (t.tipo === "Receita" && t.categoria === nomeAntigo ? { ...t, categoria: limpo } : t))
      );
    }
    const chaveAntiga = "tipo:" + nomeAntigo;
    if (coresStatus[chaveAntiga]) {
      const { [chaveAntiga]: cor, ...resto } = coresStatus;
      persistCoresStatus({ ...resto, ["tipo:" + limpo]: cor });
    }
  }

  async function persistTiposReceita(list) {
    const prev = tiposReceita;
    setTiposReceita(list);
    try {
      await api.syncTiposReceita(prev, list);
    } catch (e) {
      console.error("Falha ao salvar tipos de receita", e);
    }
  }

  function addTipoReceita(nome) {
    const limpo = nome.trim();
    if (!limpo || tiposReceita.includes(limpo)) return;
    persistTiposReceita([...tiposReceita, limpo]);
  }

  function removeTipoReceita(nome) {
    persistTiposReceita(tiposReceita.filter((t) => t !== nome));
  }

  function renomearTipoReceita(nomeAntigo, nomeNovo) {
    const limpo = nomeNovo.trim();
    if (!limpo || limpo === nomeAntigo || tiposReceita.includes(limpo)) return;
    persistTiposReceita(tiposReceita.map((t) => (t === nomeAntigo ? limpo : t)));
    if (transacoesRef.current.some((t) => t.tipo === "Receita" && t.tipoReceita === nomeAntigo)) {
      persistTransacoes(
        transacoesRef.current.map((t) => (t.tipo === "Receita" && t.tipoReceita === nomeAntigo ? { ...t, tipoReceita: limpo } : t))
      );
    }
  }

  async function persistCategoriasEquipamento(list) {
    const prev = categoriasEquipamento;
    setCategoriasEquipamento(list);
    try {
      await api.syncCategoriasEquipamento(prev, list);
    } catch (e) {
      console.error("Falha ao salvar categorias de equipamento", e);
    }
  }

  function addCategoriaEquipamento(nome) {
    const limpo = nome.trim();
    if (!limpo || categoriasEquipamento.includes(limpo)) return;
    persistCategoriasEquipamento([...categoriasEquipamento, limpo]);
  }

  function removeCategoriaEquipamento(nome) {
    persistCategoriasEquipamento(categoriasEquipamento.filter((c) => c !== nome));
  }

  function renomearCategoriaEquipamento(nomeAntigo, nomeNovo) {
    const limpo = nomeNovo.trim();
    if (!limpo || limpo === nomeAntigo || categoriasEquipamento.includes(limpo)) return;
    persistCategoriasEquipamento(categoriasEquipamento.map((c) => (c === nomeAntigo ? limpo : c)));
    if (equipamentos.some((eq) => eq.categoria === nomeAntigo)) {
      persistEquipamentos(equipamentos.map((eq) => (eq.categoria === nomeAntigo ? { ...eq, categoria: limpo } : eq)));
    }
  }

  async function persistCoresStatus(obj) {
    const prev = coresStatus;
    setCoresStatus(obj);
    try {
      await api.syncCoresStatus(prev, obj);
    } catch (e) {
      console.error("Falha ao salvar cores de status", e);
    }
  }

  function setCorStatus(chave, cor) {
    persistCoresStatus({ ...coresStatus, [chave]: cor });
  }

  async function persistKanbanTasks(list) {
    const prev = kanbanTasks;
    setKanbanTasks(list);
    try {
      await api.syncKanbanTasks(prev, list);
    } catch (e) {
      console.error("Falha ao salvar tarefas do kanban", e);
    }
  }

  function addKanbanTask(data, titulo) {
    const limpo = titulo.trim();
    if (!limpo) return;
    const nova = { id: "k_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7), titulo: limpo, data, concluida: false, clienteId: "", notas: "" };
    persistKanbanTasks([...kanbanTasks, nova]);
  }

  function handleAddQuickNote() {
    addKanbanTask("", quickNoteInput);
    setQuickNoteInput("");
  }

  function updateKanbanTask(id, fields) {
    persistKanbanTasks(kanbanTasks.map((t) => (t.id === id ? { ...t, ...fields } : t)));
  }

  function toggleKanbanTask(id) {
    persistKanbanTasks(kanbanTasks.map((t) => (t.id === id ? { ...t, concluida: !t.concluida } : t)));
  }

  function removeKanbanTask(id) {
    persistKanbanTasks(kanbanTasks.filter((t) => t.id !== id));
  }

  function moveKanbanTask(id, novaData) {
    persistKanbanTasks(kanbanTasks.map((t) => (t.id === id ? { ...t, data: novaData } : t)));
  }

  function trocarDemanda(demandId, mudar) {
    persistDemands(demandsRef.current.map((d) => (d.id === demandId ? mudar(d) : d)));
  }

  // alvo = { demandaId, itemId, parte: "video" | "cortes" }
  function mudarEntregaDaDemanda(alvo, campos) {
    trocarDemanda(alvo.demandaId, (d) => mudarEntrega(d, alvo.itemId, alvo.parte, campos, todayISO()));
  }

  function pausarDemanda(demanda, pausar) {
    trocarDemanda(demanda.id, (d) => (pausar ? { ...d, status: "Standby" } : retomarDemanda(d)));
  }

  function confirmarFinalizacao(demandId) {
    setDemandaAFinalizar(null);
    trocarDemanda(demandId, (d) => finalizarDemanda(d, todayISO()));
  }

  function updateDemandField(demandId, field, value) {
    const list = demandsRef.current.map((d) => {
      if (d.id !== demandId) return d;
      const atualizado = { ...d, [field]: value };
      if (field === "status" && (value === "Aguardando aprovação" || value === "Finalizada")) {
        atualizado.dataEnvioAprovacao = atualizado.dataEnvioAprovacao || todayISO();
      }
      if (field === "status" && value === "Finalizada") {
        atualizado.dataAprovacao = atualizado.dataAprovacao || todayISO();
      }
      return atualizado;
    });
    persistDemands(list);
  }

  async function persistDemands(listaPedida) {
    const prev = demandsRef.current;
    // Toda demanda alterada tem o status recalculado pelos vídeos (depois da migração 030).
    const antes = new Map(prev.map((d) => [d.id, d]));
    const list = prev.some((d) => d.temCortes !== undefined)
      ? listaPedida.map((d) => (antes.get(d.id) === d ? d : comStatusCalculado(d, todayISO())))
      : listaPedida;
    setDemands(list);
    salvandoDemandas.current += 1;
    try {
      await api.syncDemandas(prev, list);
    } catch (e) {
      console.error("Falha ao salvar demandas", e);
    } finally {
      salvandoDemandas.current -= 1;
    }
  }

  async function persistClients(list) {
    const prev = clientsRef.current;
    setClients(list);
    try {
      await api.syncClientes(prev, list);
    } catch (e) {
      console.error("Falha ao salvar clientes", e);
    }
  }

  async function handleCapaClienteUpload(file) {
    if (!file) return;
    setCapaUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const url = await api.uploadCapaCliente(user.id, clientForm.id, file);
      setClientForm((f) => (f ? { ...f, capaUrl: url } : f));
    } catch (e) {
      console.error("Falha ao enviar imagem de capa", e);
      setToast("Não consegui enviar a imagem de capa.");
      setTimeout(() => setToast(null), 6000);
    } finally {
      setCapaUploading(false);
    }
  }

  async function carregarEquipe() {
    try {
      setEquipeMembros(await api.listEquipeMembros());
      setEquipeErro("");
    } catch (e) {
      console.error("Falha ao carregar equipe", e);
      setEquipeErro(e?.message || "erro desconhecido");
    }
  }

  async function carregarColaboracao() {
    try {
      const [mat, ag, rec] = await Promise.all([api.listMateriais(), api.listAgendaCliente(), api.listRecados()]);
      setMateriais(mat);
      setAgendaCliente(ag);
      setRecadosRows(rec);
      setColabErro("");
    } catch (e) {
      console.error("Falha ao carregar cronograma, materiais e recados", e);
      setColabErro(e?.message || "erro desconhecido");
    }
  }

  // Traz as aprovações da equipe. Não mexe na lista enquanto há algo sendo salvo ou o
  // formulário de demanda está aberto, pra não sobrepor o que está sendo editado.
  async function atualizarDemandas() {
    if (salvandoDemandas.current > 0 || demandFormAberto.current) return;
    const antes = demandsRef.current;
    try {
      const lista = await api.listDemandas();
      if (salvandoDemandas.current > 0 || demandFormAberto.current || demandsRef.current !== antes) return;
      if (JSON.stringify(lista) !== JSON.stringify(antes)) setDemands(lista);
    } catch (e) {
      console.error("Falha ao atualizar demandas", e);
    }
  }

  // A equipe grava coisas enquanto o painel está aberto: atualiza ao voltar pra aba e a cada minuto.
  useEffect(() => {
    if (loading) return undefined;
    async function atualizar() {
      carregarColaboracao();
      atualizarDemandas();
      try {
        setNotasReuniao(await api.listNotasReuniao());
      } catch (e) {
        console.error("Falha ao atualizar notas de reunião", e);
      }
    }
    const timer = setInterval(() => { carregarColaboracao(); atualizarDemandas(); }, 60000);
    window.addEventListener("focus", atualizar);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", atualizar);
    };
  }, [loading]);

  demandFormAberto.current = !!demandForm;

  const gravarColab = (fn) => async (arg) => {
    await fn(arg);
    await carregarColaboracao();
  };

  // Recados que o dono enviou ou recebeu.
  const nomeMembro = (id) => equipeMembros.find((m) => m.id === id)?.nome || "Equipe";
  const meusRecados = recadosRows
    .filter((r) => !r.de_membro_id || r.para_todos || !r.para_membro_id)
    .map((r) => ({
      id: r.id,
      texto: r.texto,
      deNome: r.de_membro_id ? nomeMembro(r.de_membro_id) : "Você",
      paraNome: r.para_todos ? "Todos" : r.para_membro_id ? nomeMembro(r.para_membro_id) : "Você",
      clienteNome: clients.find((c) => c.id === r.cliente_id)?.nome || "",
      criadoEm: r.created_at,
      enviadoPorMim: !r.de_membro_id,
      lido: (r.lido_por || []).includes("dono"),
    }));
  const recadosNovos = recadosNaoLidos(meusRecados);
  const pessoasRecado = equipeMembros.filter((m) => m.ativo).map((m) => ({ id: m.id, nome: m.nome }));
  const clientesAtivos = clients.filter((c) => !c.rascunho);

  // Define de uma vez quais demandas ficam com uma pessoa (tela Equipe e acessos).
  async function atribuirDemandas(membroId, nome, ids) {
    let mudou = false;
    const lista = demandsRef.current.map((d) => {
      if (ids.includes(d.id) && d.editorMembroId !== membroId) {
        mudou = true;
        return { ...d, editorMembroId: membroId, editor: d.editor || nome };
      }
      if (!ids.includes(d.id) && d.editorMembroId === membroId) {
        mudou = true;
        return { ...d, editorMembroId: "" };
      }
      return d;
    });
    if (mudou) await persistDemands(lista);
  }

  // O banco já solta a atribuição ao excluir um acesso; aqui só acompanha na tela.
  function soltarDemandasDoMembro(membroId) {
    setDemands((lista) => lista.map((d) => (d.editorMembroId === membroId ? { ...d, editorMembroId: "" } : d)));
  }

  function saveDemand(d) {
    const exists = demands.some((x) => x.id === d.id);
    if (exists) {
      persistDemands(demands.map((x) => (x.id === d.id ? d : x)));
    } else {
      const menorOrdem = demands.reduce((min, x) => Math.min(min, x.ordem || 0), 0);
      persistDemands([{ ...d, ordem: menorOrdem - 10 }, ...demands]);
    }
    setDemandForm(null);
  }

  function reordenarDemandas(idArrastado, idAlvo) {
    if (idArrastado === idAlvo) return;
    const atual = [...demands].sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
    const fromIdx = atual.findIndex((d) => d.id === idArrastado);
    const toIdx = atual.findIndex((d) => d.id === idAlvo);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = atual.splice(fromIdx, 1);
    atual.splice(toIdx, 0, moved);
    const renumerado = atual.map((d, i) => ({ ...d, ordem: i * 10 }));
    persistDemands(renumerado);
  }

  function reordenarVideos(demandId, idArrastado, idAlvo) {
    if (idArrastado === idAlvo) return;
    const list = demands.map((d) => {
      if (d.id !== demandId) return d;
      const itens = [...(d.itens || [])];
      const fromIdx = itens.findIndex((v) => v.id === idArrastado);
      const toIdx = itens.findIndex((v) => v.id === idAlvo);
      if (fromIdx === -1 || toIdx === -1) return d;
      const [moved] = itens.splice(fromIdx, 1);
      itens.splice(toIdx, 0, moved);
      return { ...d, itens: itens.map((v, i) => ({ ...v, ordem: i })) };
    });
    persistDemands(list);
  }

  function saveClient(c) {
    const exists = clients.some((x) => x.id === c.id);
    const list = exists ? clients.map((x) => (x.id === c.id ? c : x)) : [c, ...clients];
    persistClients(list);
    setClientForm(null);
  }

  function removeDemand(id) {
    persistDemands(demands.filter((d) => d.id !== id));
    setConfirmDelete(null);
  }

  function removeClient(id) {
    persistClients(clients.filter((c) => c.id !== id));
    setConfirmDelete(null);
  }

  async function persistEquipamentos(list) {
    const prev = equipamentos;
    setEquipamentos(list);
    try {
      await api.syncEquipamentos(prev, list);
    } catch (e) {
      console.error("Falha ao salvar equipamentos", e);
    }
  }

  function saveEquipamento(eq) {
    const exists = equipamentos.some((x) => x.id === eq.id);
    const list = exists ? equipamentos.map((x) => (x.id === eq.id ? eq : x)) : [eq, ...equipamentos];
    persistEquipamentos(list);
    setEquipamentoForm(null);
  }

  function removeEquipamento(id) {
    persistEquipamentos(equipamentos.filter((e) => e.id !== id));
    setConfirmDelete(null);
  }

  function importarEquipamentosArquivo(file) {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const XLSX = await loadXLSX();
        const wb = XLSX.read(ev.target.result, { type: "array", cellDates: true });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: true });
        const { novos, ignoradas } = parseEquipamentosSheet(rows, categoriasEquipamento);
        if (novos.length > 0) {
          persistEquipamentos([...novos, ...equipamentos]);
        }
        setToast(
          novos.length + " equipamento(s) importado(s)" + (ignoradas > 0 ? " · " + ignoradas + " linha(s) sem nome ignorada(s)" : "") + "."
        );
        setTimeout(() => setToast(null), 6000);
      } catch (e) {
        console.error("Falha ao importar planilha de equipamentos", e);
        setToast("Não consegui ler essa planilha. Confira se o arquivo é .xlsx, .xls ou .csv.");
        setTimeout(() => setToast(null), 6000);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async function persistProcessosCategorias(list) {
    const prev = processosCategorias;
    setProcessosCategorias(list);
    try {
      await api.syncProcessosCategorias(prev, list);
    } catch (e) {
      console.error("Falha ao salvar categorias de processos", e);
    }
  }

  function addProcessoCategoria(nome) {
    const limpo = nome.trim();
    if (!limpo || processosCategorias.includes(limpo)) return;
    persistProcessosCategorias([...processosCategorias, limpo]);
  }

  function removeProcessoCategoria(nome) {
    persistProcessosCategorias(processosCategorias.filter((c) => c !== nome));
    if (processoFiltroCategoria === nome) setProcessoFiltroCategoria("");
  }

  async function persistProcessosDocumentos(list) {
    const prev = processosDocumentos;
    setProcessosDocumentos(list);
    try {
      await api.syncProcessosDocumentos(prev, list);
    } catch (e) {
      console.error("Falha ao salvar documentos de processos", e);
    }
  }

  async function saveProcessoDocumento(doc, novoArquivo) {
    let arquivoPath = doc.arquivoPath;
    let arquivoNome = doc.arquivoNome;
    if (novoArquivo) {
      if (novoArquivo.size > PROCESSO_ARQUIVO_MAX_BYTES) {
        setToast("Arquivo maior que 25MB — escolha um arquivo menor.");
        setTimeout(() => setToast(null), 6000);
        return;
      }
      try {
        const { data: { user } } = await supabase.auth.getUser();
        const antigo = arquivoPath;
        const up = await api.uploadProcessoArquivo(user.id, doc.id, novoArquivo);
        arquivoPath = up.path;
        arquivoNome = up.nome;
        if (antigo && antigo !== arquivoPath) await api.deleteProcessoArquivo(antigo);
      } catch (e) {
        console.error("Falha ao enviar arquivo", e);
        setToast("Não consegui enviar o arquivo: " + (e?.message || e?.error_description || JSON.stringify(e)));
        setTimeout(() => setToast(null), 12000);
        return;
      }
    }
    const registro = { ...doc, arquivoPath, arquivoNome };
    const exists = processosDocumentos.some((d) => d.id === registro.id);
    const list = exists ? processosDocumentos.map((d) => (d.id === registro.id ? registro : d)) : [registro, ...processosDocumentos];
    persistProcessosDocumentos(list);
    setProcessoForm(null);
    setProcessoNovoArquivo(null);
  }

  function removeProcessoDocumento(doc) {
    (async () => {
      if (doc.arquivoPath) {
        try {
          await api.deleteProcessoArquivo(doc.arquivoPath);
        } catch (e) {
          console.error("Falha ao remover arquivo do storage", e);
        }
      }
      persistProcessosDocumentos(processosDocumentos.filter((d) => d.id !== doc.id));
    })();
    setConfirmDelete(null);
  }

  async function baixarArquivoProcesso(doc) {
    try {
      const blob = await api.downloadProcessoArquivo(doc.arquivoPath);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.arquivoNome || "arquivo";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Falha ao baixar arquivo", e);
      setToast("Não consegui baixar esse arquivo.");
      setTimeout(() => setToast(null), 6000);
    }
  }

  async function baixarArquivoCliente(a) {
    try {
      const blob = await api.downloadArquivoCliente(a.arquivoPath);
      const url = URL.createObjectURL(blob);
      const el = document.createElement("a");
      el.href = url;
      el.download = a.nome || "arquivo.pdf";
      document.body.appendChild(el);
      el.click();
      el.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Falha ao baixar arquivo do cliente", e);
      setToast("Não consegui baixar esse arquivo.");
      setTimeout(() => setToast(null), 6000);
    }
  }

  async function removerArquivoCliente(a) {
    try {
      await api.deleteArquivoCliente(a.id, a.arquivoPath);
      setClientArquivos((lista) => lista.filter((x) => x.id !== a.id));
    } catch (e) {
      console.error("Falha ao remover arquivo do cliente", e);
      setToast("Não consegui remover esse arquivo.");
      setTimeout(() => setToast(null), 6000);
    }
  }

  function baixarTextoProcesso(doc) {
    const blob = new Blob([doc.conteudoTexto || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (doc.titulo || "documento").replace(/[^a-z0-9\-_ ]/gi, "") + ".txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function copiarTextoProcesso(doc) {
    navigator.clipboard.writeText(doc.conteudoTexto || "");
    setToast("Texto copiado.");
    setTimeout(() => setToast(null), 3000);
  }


  const clientName = (id) => clients.find((c) => c.id === id)?.nome || "—";
  const corStatusDemanda = (nome) => statusDemandas.find((s) => s.nome === nome)?.cor || "#8a8f98";


  const filteredProposals = useMemo(() => {
    let list = proposals.filter((p) => {
      if (proposalClienteFilter && p.clienteId !== proposalClienteFilter) return false;
      if (proposalStatusFilter && p.status !== proposalStatusFilter) return false;
      return true;
    });
    if (proposalValorSort) {
      list = [...list].sort((a, b) => {
        const diff = Number(a.valorTotal || 0) - Number(b.valorTotal || 0);
        return proposalValorSort === "asc" ? diff : -diff;
      });
    }
    return list;
  }, [proposals, proposalClienteFilter, proposalStatusFilter, proposalValorSort]);

  const stats = useMemo(() => statsDeProducao(demands), [demands]);
  const temCortesNoBanco = demands.some((d) => d.temCortes !== undefined); // migração 030
  // false enquanto a migração 028 não for rodada (a coluna ainda não existe)
  const temLinkPorVideo = demands.some((d) => (d.itens || []).some((it) => it.link !== undefined));

  const demandasStatsMes = useMemo(() => {
    const lista = entregasDoMesPorVideo(demands, monthAnchor);
    return { total: lista.length, finalizadas: lista.filter((e) => e.concluida).length };
  }, [demands, monthAnchor]);

  const proposalStats = useMemo(() => {
    const pendentes = proposals.filter((p) => p.status === "Pendente").length;
    const confirmadas = proposals.filter((p) => p.status === "Confirmada").length;
    const recusadas = proposals.filter((p) => p.status === "Recusada").length;
    return { total: proposals.length, pendentes, confirmadas, recusadas };
  }, [proposals]);

  const followUps = useMemo(() => proposals.filter(precisaFollowUp), [proposals]);

  const notifications = useMemo(() => {
    const list = [];
    if (followUps.length > 0) {
      const quantas = followUps.length === 1 ? "1 proposta" : followUps.length + " propostas";
      list.push({
        id: "followup",
        tone: "wait",
        text: followUps.some((p) => p.retornoPrevisto)
          ? quantas + " para retomar contato — hora de um follow up."
          : quantas + " sem resposta há mais de " + FOLLOWUP_DIAS + " dias — hora de um follow up.",
        goto: "propostas-lista",
        label: "Ver propostas",
      });
    }
    const contarUnidades = (lista, teste) => lista.reduce((s, d) => s + unidadesDoTrabalho(d).filter(teste).length, 0);
    const detalheVideos = (lista, teste) => {
      const unidades = contarUnidades(lista, teste);
      return unidades > lista.length ? " (" + unidades + " vídeos pendentes)" : "";
    };
    const unidadeAtrasada = (u) => urgenciaDaUnidade(u).tone === "late";
    const demandasAtrasadas = demands.filter((d) => unidadesDoTrabalho(d).some(unidadeAtrasada));
    if (demandasAtrasadas.length > 0) {
      list.push({
        id: "demandas-atrasadas",
        tone: "late",
        text: (demandasAtrasadas.length === 1 ? "1 demanda está atrasada" : demandasAtrasadas.length + " demandas estão atrasadas") + detalheVideos(demandasAtrasadas, unidadeAtrasada) + ".",
        goto: "demandas",
        label: "Ver demandas",
      });
    }
    const unidadeHoje = (u) => u.prazo === todayISO() && u.status !== "Finalizada" && u.status !== "Aprovado";
    const demandasHoje = demands.filter((d) => unidadesDoTrabalho(d).some(unidadeHoje));
    if (demandasHoje.length > 0) {
      list.push({
        id: "demandas-hoje",
        tone: "urgent",
        text: (demandasHoje.length === 1 ? "1 demanda tem entrega hoje" : demandasHoje.length + " demandas têm entrega hoje") + detalheVideos(demandasHoje, unidadeHoje) + ".",
        goto: "demandas",
        label: "Ver demandas",
      });
    }
    const contasHoje = transacoes.filter((t) => t.data === todayISO() && t.statusPagamento === "Pendente");
    if (contasHoje.length > 0) {
      list.push({
        id: "contas-hoje",
        tone: "wait",
        text: contasHoje.length === 1 ? "1 conta vence hoje." : contasHoje.length + " contas vencem hoje.",
        goto: "financeiro",
        label: "Ver financeiro",
      });
    }
    const despesasAtrasadas = transacoes.filter((t) => t.tipo === "Despesa" && getStatusPagamentoEfetivo(t) === "Atrasado");
    if (despesasAtrasadas.length > 0) {
      list.push({
        id: "despesas-atrasadas",
        tone: "late",
        text: despesasAtrasadas.length === 1 ? "1 conta está atrasada." : despesasAtrasadas.length + " contas estão atrasadas.",
        goto: "financeiro",
        label: "Ver financeiro",
      });
    }
    const receitasPendentes = transacoes.filter((t) => t.tipo === "Receita" && getStatusPagamentoEfetivo(t) === "Atrasado");
    if (receitasPendentes.length > 0) {
      list.push({
        id: "receitas-pendentes",
        tone: "late",
        text: receitasPendentes.length === 1 ? "Um pagamento está pendente." : receitasPendentes.length + " pagamentos estão pendentes.",
        goto: "financeiro",
        label: "Ver financeiro",
      });
    }
    return list;
  }, [followUps, demands, transacoes]);

  function computeMonthStats(list, mes) {
    const num = (v) => parseFloat(v) || 0;
    const doMes = list.filter((t) => mesRef(t.data) === mes);
    const receitas = doMes.filter((t) => t.tipo === "Receita");
    const despesas = doMes.filter((t) => t.tipo === "Despesa");
    const totalReceita = receitas.reduce((s, t) => s + num(t.valor), 0);
    const recebido = receitas.filter((t) => t.statusPagamento === "Pago").reduce((s, t) => s + num(t.valor), 0);
    const totalDespesas = despesas.reduce((s, t) => s + num(t.valor), 0);
    const despesasFixas = despesas.filter((t) => t.natureza === "Fixa").reduce((s, t) => s + num(t.valor), 0);
    const despesasVariaveis = totalDespesas - despesasFixas;
    const faturado = faturadoDoMes(list, mes);
    const faturadoMeta = faturadoParaMeta(list, mes);
    // Resultado: mesma conta da tela Financeiro (receitas do mês − despesas do mês).
    const margem = totalReceita - totalDespesas;
    return { mes, totalReceita, faturado, faturadoMeta, recebido, aReceber: totalReceita - recebido, totalDespesas, despesasFixas, despesasVariaveis, margem };
  }

  const financeStats = useMemo(() => {
    const num = (v) => parseFloat(v) || 0;
    const receitas = transacoes.filter((t) => t.tipo === "Receita");
    const despesas = transacoes.filter((t) => t.tipo === "Despesa");
    const totalReceita = receitas.reduce((s, t) => s + num(t.valor), 0);
    const recebido = receitas.filter((t) => t.statusPagamento === "Pago").reduce((s, t) => s + num(t.valor), 0);
    const aReceber = totalReceita - recebido;
    const totalDespesas = despesas.reduce((s, t) => s + num(t.valor), 0);
    const despesasPagas = despesas.filter((t) => t.statusPagamento === "Pago").reduce((s, t) => s + num(t.valor), 0);
    const atrasadas = transacoes.filter((t) => getStatusPagamentoEfetivo(t) === "Atrasado").length;
    const saldo = totalReceita - totalDespesas;
    return { totalReceita, recebido, aReceber, totalDespesas, despesasPagas, atrasadas, saldo };
  }, [transacoes]);

  const financeStatsMes = useMemo(() => computeMonthStats(transacoes, monthAnchor), [transacoes, monthAnchor]);

  function computeUltimosMeses(anchorMes) {
    const meses = [];
    for (let i = 5; i >= 0; i--) meses.push(addMonthsISO(anchorMes, -i));
    return meses.map((m) => ({ ...computeMonthStats(transacoes, m), meta: metas[m] || 0 }));
  }
  const ultimosMeses = useMemo(() => computeUltimosMeses(monthAnchor), [transacoes, monthAnchor, metas]);

  const anoAtual = monthAnchor.slice(0, 4);

  const novosClientesMes = useMemo(
    () => clients.filter((c) => !c.rascunho && mesRef(c.criadoEm) === monthAnchor).length,
    [clients, monthAnchor]
  );

  const metasResumoItems = useMemo(() => {
    const items = [];
    const metaFin = parseFloat(metas[monthAnchor]) || 0;
    items.push({
      key: "meta-financeira",
      label: metaFin > 0 ? "da meta financeira do mês" : "faturado no mês",
      display: metaFin > 0
        ? Math.round((financeStatsMes.faturadoMeta / metaFin) * 100) + "%"
        : (hideValues ? "R$ ••••" : "R$ " + financeStatsMes.faturadoMeta.toLocaleString("pt-BR", { minimumFractionDigits: 0 })),
    });
    const metaNovos = parseFloat(metasClientesNovos[monthAnchor]) || 0;
    items.push({
      key: "meta-novos-clientes",
      label: metaNovos > 0 ? "da meta de novos clientes" : "novos clientes no mês",
      display: metaNovos > 0 ? Math.round((novosClientesMes / metaNovos) * 100) + "%" : String(novosClientesMes),
    });
    return items;
  }, [metas, metasClientesNovos, monthAnchor, financeStatsMes, novosClientesMes, hideValues]);

  const taxaConversaoPropostas = useMemo(() => {
    const decididas = proposalStats.confirmadas + proposalStats.recusadas;
    return decididas > 0 ? Math.round((proposalStats.confirmadas / decididas) * 100) : 0;
  }, [proposalStats]);

  function computeResumoPorCategoria(mes) {
    const num = (v) => parseFloat(v) || 0;
    const doMes = transacoes.filter((t) => t.tipo === "Despesa" && mesRef(t.data) === mes);
    const porCategoria = {};
    doMes.forEach((t) => {
      const chave = t.categoria || "Sem categoria";
      porCategoria[chave] = (porCategoria[chave] || 0) + num(t.valor);
    });
    const linhas = Object.entries(porCategoria).map(([nome, total]) => {
      const tg = tags.find((x) => x.nome === nome);
      return { id: nome, nome, cor: tg?.cor || "#6b7078", total };
    });
    linhas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    return linhas;
  }
  const resumoPorCategoria = useMemo(() => computeResumoPorCategoria(monthAnchor), [transacoes, tags, monthAnchor]);

  const clientesVisiveis = useMemo(
    () => (mostrarClientesRascunho ? clients : clients.filter((c) => !c.rascunho)),
    [clients, mostrarClientesRascunho]
  );

  const filteredEquipamentos = useMemo(() => {
    let list = equipamentos;
    if (equipFiltroCategoria) list = list.filter((e) => e.categoria === equipFiltroCategoria);
    if (equipFiltroStatus) list = list.filter((e) => e.status === equipFiltroStatus);
    return list;
  }, [equipamentos, equipFiltroCategoria, equipFiltroStatus]);

  const equipStats = useMemo(() => {
    const num = (s) => equipamentos.filter((e) => e.status === s).length;
    return {
      total: equipamentos.length,
      disponivel: num("Disponível"),
      emUso: num("Em uso"),
      manutencao: num("Em manutenção"),
      emprestado: num("Emprestado"),
      danificado: num("Danificado"),
    };
  }, [equipamentos]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    clients.forEach((c) => {
      if ((c.nome || "").toLowerCase().includes(q)) {
        results.push({
          type: "cliente",
          id: c.id,
          typeLabel: "Cliente",
          label: c.nome,
          sublabel: c.contatoNome || "",
          action: () => { setTab("clientes"); setClientForm(c); },
        });
      }
    });
    demands.forEach((d) => {
      if ((d.projeto || "").toLowerCase().includes(q)) {
        results.push({
          type: "demanda",
          id: d.id,
          typeLabel: "Demanda",
          label: d.projeto,
          sublabel: clientName(d.clienteId),
          action: () => { setTab("demandas"); setDemandForm(d); },
        });
      }
    });
    proposals.forEach((p) => {
      const nome = (p.cliente && p.cliente.nome) || "";
      if (nome.toLowerCase().includes(q) || (p.titulo || "").toLowerCase().includes(q)) {
        results.push({
          type: "proposta",
          id: p.id,
          typeLabel: "Proposta",
          label: p.titulo || nome,
          sublabel: nome,
          action: () => { setTab("propostas-lista"); },
        });
      }
    });
    equipamentos.forEach((eq) => {
      if ((eq.nome || "").toLowerCase().includes(q)) {
        results.push({
          type: "equipamento",
          id: eq.id,
          typeLabel: "Equipamento",
          label: eq.nome,
          sublabel: eq.categoria,
          action: () => { setTab("equipamentos"); setEquipamentoForm(eq); },
        });
      }
    });
    return results.slice(0, 8);
  }, [searchQuery, clients, demands, proposals, equipamentos]);

  useEffect(() => {
    if (!searchOpen) return;
    function onDocClick() {
      setSearchOpen(false);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [searchOpen]);

  const homeHoje = useMemo(() => {
    const hoje = todayISO();
    const entregas = demands.filter((d) => unidadesDoTrabalho(d).some((u) => u.prazo === hoje));
    const pagamentos = transacoes.filter((t) => t.data === hoje);
    const kanbanHoje = kanbanTasks.filter((k) => k.data === hoje && !k.concluida);
    return { entregas, pagamentos, kanbanHoje };
  }, [demands, transacoes, kanbanTasks]);

  const notasRapidasPendentes = useMemo(
    () => kanbanTasks.filter((k) => !k.data && !k.concluida),
    [kanbanTasks]
  );

  // Lançamentos do mês (tudo que vence no mês), ordenados como na tela Financeiro:
  // receitas: atrasadas → a receber → recebidas; despesas: a pagar (atrasadas primeiro) e pagas.
  const ordemPorStatus = (t) => {
    const st = getStatusPagamentoEfetivo(t);
    return st === "Atrasado" ? 0 : st === "Pendente" ? 1 : 2;
  };
  const ordenarLancamentos = (list) =>
    [...list].sort((a, b) => ordemPorStatus(a) - ordemPorStatus(b) || (a.data || "").localeCompare(b.data || "") || (a.descricao || "").localeCompare(b.descricao || "", "pt-BR"));

  const mesDeHoje = mesRef(todayISO());
  const saldoAcumulado = useMemo(() => calcularCaixa(transacoes, monthAnchor, mesDeHoje), [transacoes, monthAnchor, mesDeHoje]);

  function computeReservaAcumulada(ateMes) {
    const num = (v) => parseFloat(v) || 0;
    return transacoes.reduce((acc, t) => {
      if (!entraNoCaixa(t, ateMes, mesDeHoje)) return acc;
      if (t.tipo === "Despesa" && t.categoria === CATEGORIA_DESPESA_RESERVA) return acc + num(t.valor);
      if (t.tipo === "Receita" && t.tipoReceita === TIPO_RECEITA_RETIRADA_RESERVA) return acc - num(t.valor);
      return acc;
    }, 0);
  }
  const reservaAcumulada = useMemo(() => computeReservaAcumulada(monthAnchor), [transacoes, monthAnchor, mesDeHoje]);

  function computeReservaDoMes(mes) {
    const num = (v) => parseFloat(v) || 0;
    return transacoes
      .filter((t) => t.tipo === "Despesa" && t.categoria === CATEGORIA_DESPESA_RESERVA && t.statusPagamento === "Pago" && mesRef(t.data) === mes)
      .reduce((s, t) => s + num(t.valor), 0);
  }
  const reservaDoMes = useMemo(() => computeReservaDoMes(monthAnchor), [transacoes, monthAnchor]);

  // Custo médio dos últimos 6 meses: base do "fôlego" no Financeiro.
  const mediaDespesas6m = ultimosMeses.reduce((s, m) => s + m.totalDespesas, 0) / (ultimosMeses.length || 1);
  const hojeISO = todayISO();
  const painelFin = useMemo(
    () =>
      calcularPainelFinanceiro({
        transacoes,
        mes: monthAnchor,
        hoje: hojeISO,
        caixaHoje: saldoAcumulado,
        faturadoNotas: financeStatsMes.faturado,
        mediaDespesas6m,
        pctImposto: parametrosFinanceiros.pctImposto,
        pctReserva: parametrosFinanceiros.pctReserva,
        reservaDoMes,
      }),
    [transacoes, monthAnchor, hojeISO, saldoAcumulado, financeStatsMes, mediaDespesas6m, parametrosFinanceiros, reservaDoMes]
  );
  const finReceitasLista = useMemo(() => {
    const l = painelFin.receitas.filter((t) => !financeClienteFilter || t.clienteId === financeClienteFilter);
    return ordenarLancamentos(l);
  }, [painelFin, financeClienteFilter]);
  const finDespesasLista = useMemo(() => {
    const l = painelFin.despesas.filter((t) => !financeClienteFilter || t.clienteId === financeClienteFilter);
    return ordenarLancamentos(l);
  }, [painelFin, financeClienteFilter]);


  return (
    <div className="app">
      <style>{APP_CSS}</style>



      <div className="shell">
        <div className={"rail" + (railCollapsed ? " collapsed" : "")}>
          <div className="brand-block">
            <img src={fuzzLogo} alt="fuzz" className="brand-logo-img" />
          </div>
          <button
            className="rail-collapse-btn"
            onClick={() => setRailCollapsed(!railCollapsed)}
            title={railCollapsed ? "Expandir menu" : "Recolher menu"}
          >
            {railCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
          {MENU.map((item) => {
            if (item.divisor) return <div className="rail-divider" key={item.divisor} />;
            const aviso =
              item.id === "propostas-lista" ? followUps.length
              : item.id === "financeiro" ? financeStats.atrasadas
              : item.id === "recados" ? recadosNovos.length
              : 0;
            return (
              <button key={item.id} className={"rail-btn " + (tab === item.id || item.abas?.includes(tab) ? "active" : "")} onClick={() => setTab(item.id)}>
                <item.Icone size={16} /> <span className="rail-label">{item.nome}</span>
                {aviso > 0 && <span className="rail-tag rail-tag-alert">{aviso}</span>}
              </button>
            );
          })}
        </div>

        <div className="right-col">
          <div className={"topbar" + (tab === "inicio" ? "" : " compacta")}>
            <div>
              <p className="slate-title">Painel de Gestão</p>
            </div>
            <div className="topbar-icons">
              {tab !== "inicio" && (
                <SinoAvisos
                  avisos={notifications.filter((n) => !dismissedNotifications.has(n.id)).map((n) => ({
                    ...n,
                    onIr: () => setTab(n.goto),
                    onDispensar: () => setDismissedNotifications((prev) => new Set(prev).add(n.id)),
                  }))}
                />
              )}
              <button
                className={"icon-circle" + (hideValues ? " active" : "")}
                title={hideValues ? "Mostrar valores" : "Ocultar valores"}
                onClick={() => setHideValues(!hideValues)}
              >
                {hideValues ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              <button
                className="icon-circle"
                title="Sair"
                onClick={() => supabase.auth.signOut()}
              >
                <LogOut size={16} />
              </button>
              <div className="topbar-search-wrap">
                <button
                  className={"icon-circle" + (searchOpen ? " active" : "")}
                  title="Buscar"
                  onClick={(e) => { e.stopPropagation(); setSearchOpen(!searchOpen); }}
                >
                  <Search size={16} />
                </button>
                {searchOpen && (
                  <div className="topbar-search-pop" onClick={(e) => e.stopPropagation()}>
                    <input
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar clientes, demandas, propostas…"
                    />
                    {searchQuery.trim() && (
                      <div className="topbar-search-results">
                        {searchResults.length === 0 ? (
                          <div className="topbar-search-empty">Nada encontrado.</div>
                        ) : (
                          searchResults.map((r) => (
                            <button
                              key={r.type + r.id}
                              className="topbar-search-result"
                              onClick={() => { r.action(); setSearchOpen(false); setSearchQuery(""); }}
                            >
                              <span className="tsr-type">{r.typeLabel}</span>
                              <span className="tsr-label">{r.label}</span>
                              {r.sublabel && <span className="tsr-sub">{r.sublabel}</span>}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {tab === "inicio" && (
            <div className="slate">
              {notifications.filter((n) => !dismissedNotifications.has(n.id)).length > 0 && (
                <div className="notifications-row">
                  {notifications.filter((n) => !dismissedNotifications.has(n.id)).map((n) => (
                    <div key={n.id} className={"followup-banner tone-" + n.tone}>
                      <AlertTriangle size={13} />
                      <span>{n.text}</span>
                      <button className="followup-link" onClick={() => setTab(n.goto)}>{n.label}</button>
                      <button
                        className="followup-dismiss"
                        title="Remover notificação"
                        onClick={() => setDismissedNotifications((prev) => new Set(prev).add(n.id))}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <StatsCarousel
                panels={[
                  {
                    key: "producao",
                    label: "Resultados de produção",
                    content: (
                      <div className="stats-row">
                        <div className="stat"><div className="n">{stats.emAndamento}</div><div className="l">em andamento</div></div>
                        <div className="stat warn"><div className="n">{stats.atrasado}</div><div className="l">atrasadas</div></div>
                        <div className="stat wait"><div className="n">{stats.aguardando}</div><div className="l">aguard. cliente</div></div>
                      </div>
                    ),
                  },
                  {
                    key: "metas",
                    label: "Metas e conversão de propostas",
                    content: (
                      <div className="stats-row">
                        <div className="stat"><div className="n">{demandasStatsMes.finalizadas}/{demandasStatsMes.total}</div><div className="l">entregas no mês</div></div>
                        <div className="stat ready"><div className="n">{taxaConversaoPropostas}%</div><div className="l">conversão de propostas</div></div>
                        {metasResumoItems.map((m) => (
                          <div className="stat" key={m.key}><div className="n">{m.display}</div><div className="l">{m.label}</div></div>
                        ))}
                      </div>
                    ),
                  },
                ]}
              />

              <div className="slate-stripe" />
            </div>
          )}

          <div className={"main" + (tab === "propostas" || tab === "calculadora" || tab === "contratos" ? " tool-frame-wrap" : "")}>
            {!loading && FERRAMENTAS.some((f) => f.id === tab) && (
              <button type="button" className="config-back voltar-ferramentas" onClick={() => setTab("ferramentas")}><ChevronLeft size={14} /> Ferramentas</button>
            )}
            {!loading && (tab === "metas" || tab === "relatorios") && (
              <div className="sub-abas" role="tablist" aria-label="Metas e relatórios">
                {[["metas", "Metas"], ["relatorios", "Relatórios"]].map(([id, nome]) => (
                  <button type="button" key={id} role="tab" aria-selected={tab === id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{nome}</button>
                ))}
              </div>
            )}
            {loading ? (
            <div className="empty">Carregando…</div>
          ) : tab === "ferramentas" ? (
            <div className="config-cards">
              {FERRAMENTAS.map((f) => (
                <button type="button" key={f.id} className="config-card" onClick={() => (f.id === "propostas" ? abrirGeradorNovo() : setTab(f.id))}>
                  <f.Icone size={20} />
                  <span className="config-card-title">{f.nome}</span>
                  <span className="config-card-sub">{f.resumo}</span>
                </button>
              ))}
            </div>
          ) : tab === "inicio" ? (
            <>
              <div className="home-grid">
                <div className="home-left">
                  <h2 className="home-greeting">Bom trabalho, Vítor</h2>
                  <p className="home-date">{new Date(todayISO() + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</p>
                  <div className="home-quick-stats">
                    <div className="stat warn"><div className="n">{stats.atrasado}</div><div className="l">demandas atrasadas</div></div>
                    <div className="stat wait"><div className="n">{followUps.length}</div><div className="l">propostas p/ follow up</div></div>
                    <div className="stat ready"><div className="n">{hideValues ? "••••" : "R$ " + financeStatsMes.recebido.toLocaleString("pt-BR", { minimumFractionDigits: 0 })}</div><div className="l">recebido no mês</div></div>
                  </div>
                  <div className="home-quick-actions">
                    <button className="btn-ghost" onClick={() => { setTab("demandas"); setDemandForm(emptyDemand()); }}><Plus size={14} />Nova demanda</button>
                    <button className="btn-ghost" onClick={() => { setTab("clientes"); setClientForm(emptyClient()); }}><Plus size={14} />Novo cliente</button>
                    <button className="btn-ghost" onClick={() => { setTab("financeiro"); setTransacaoForm({ ...emptyTransacao("Despesa"), data: todayISO() }); }}><Plus size={14} />Nova despesa</button>
                    <button className="btn-ghost" onClick={abrirGeradorNovo}><Plus size={14} />Nova proposta</button>
                  </div>
                </div>
                <div className="home-right">
                  {!colabErro && (
                    <>
                      <div className="home-card">
                        <h4><Calendar size={14} /> Agenda</h4>
                        <AvisosCronograma itens={agendaCliente} clientes={clients} onAbrir={() => setTab("cronograma")} />
                        <button className="btn-ghost" style={{ width: "100%", marginTop: 8 }} onClick={() => setTab("cronograma")}>Abrir agenda</button>
                      </div>
                      <div className="home-card">
                        <h4><MessageCircle size={14} /> Recados{recadosNovos.length > 0 ? " · " + recadosNovos.length + (recadosNovos.length === 1 ? " novo" : " novos") : ""}</h4>
                        <div className="tm">
                          {recadosNovos.slice(0, 3).map((r) => (
                            <Recado key={r.id} r={r} onLido={(id) => gravarColab(api.marcarRecadoLido)(id).catch((e) => console.error("Falha ao marcar recado", e))} />
                          ))}
                          {recadosNovos.length === 0 && <div className="home-card-empty">Nenhum recado novo.</div>}
                        </div>
                        <button className="btn-ghost" style={{ width: "100%", marginTop: 8 }} onClick={() => setTab("recados")}>Escrever / ver todos</button>
                      </div>
                    </>
                  )}
                  <div className="home-card">
                    <h4><Film size={14} /> Entregas de hoje</h4>
                    {homeHoje.entregas.length === 0 ? (
                      <div className="home-card-empty">Nenhuma entrega marcada para hoje.</div>
                    ) : (
                      homeHoje.entregas.map((d) => (
                        <div key={d.id} className="home-row" onClick={() => setDemandForm(d)}>
                          <span className={"home-row-dot tone-" + getUrgencia(d).tone} />
                          <span className="home-row-title">{d.projeto}</span>
                          <span className="home-row-sub">
                            {clientName(d.clienteId)}
                            {videoProgress(d) ? " · " + videoProgress(d).done + "/" + videoProgress(d).total + " vídeos" : ""}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="home-card">
                    <h4><DollarSign size={14} /> Pagamentos de hoje</h4>
                    {homeHoje.pagamentos.length === 0 ? (
                      <div className="home-card-empty">Nenhum pagamento previsto para hoje.</div>
                    ) : (
                      homeHoje.pagamentos.map((t) => (
                        <div key={t.id} className="home-row" onClick={() => setTransacaoForm(t)}>
                          <span className={"home-row-dot tone-" + (t.tipo === "Receita" ? "ok" : "late")} />
                          <span className="home-row-title">{t.descricao || "(sem descrição)"}</span>
                          <span className="home-row-sub">{hideValues ? "••••" : "R$ " + (parseFloat(t.valor) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="home-card">
                    <h4><LayoutGrid size={14} /> Kanban de hoje</h4>
                    {homeHoje.kanbanHoje.length === 0 ? (
                      <div className="home-card-empty">Nenhuma tarefa pendente para hoje.</div>
                    ) : (
                      homeHoje.kanbanHoje.map((k) => (
                        <div key={k.id} className="home-row home-row-kanban">
                          <input
                            type="checkbox"
                            checked={false}
                            onChange={(e) => { e.stopPropagation(); toggleKanbanTask(k.id); }}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <span className="home-row-title" onClick={() => setTab("kanban")}>{k.titulo}</span>
                          <span className="home-row-sub">{clientName(k.clienteId)}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="home-card">
                    <h4><StickyNote size={14} /> Nota rápida</h4>
                    <div className="home-quicknote-row">
                      <input
                        value={quickNoteInput}
                        onChange={(e) => setQuickNoteInput(e.target.value)}
                        placeholder="Anotar algo pra direcionar depois…"
                        onKeyDown={(e) => { if (e.key === "Enter") handleAddQuickNote(); }}
                      />
                      <button className="icon-btn" onClick={handleAddQuickNote} disabled={!quickNoteInput.trim()}>
                        <Plus size={14} />
                      </button>
                    </div>
                    {notasRapidasPendentes.length === 0 ? (
                      <div className="home-card-empty">Nenhuma nota pendente de direcionamento.</div>
                    ) : (
                      notasRapidasPendentes.map((n) => (
                        <div key={n.id} className="home-row" onClick={() => setTab("kanban")}>
                          <span className="home-row-dot tone-wait" />
                          <span className="home-row-title">{n.titulo}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : tab === "demandas" ? (
            <ListaDemandas
              demandas={demands}
              clientes={clients}
              nomeCliente={(d) => clientName(d.clienteId)}
              tipos={tiposProducao}
              statusLista={statusDemandas}
              vazio="Nenhuma demanda cadastrada ainda. Crie a primeira."
              acoes={{
                nova: () => setDemandForm(emptyDemand()),
                editar: setDemandForm,
                excluir: (d) => setConfirmDelete({ type: "demand", id: d.id, label: d.projeto }),
                status: (d, status) => updateDemandField(d.id, "status", status),
                entrega: mudarEntregaDaDemanda,
                temLink: temLinkPorVideo,
                finalizar: setDemandaAFinalizar,
                standby: pausarDemanda,
                reordenarDemandas,
                reordenarVideos,
              }}
            />
          ) : tab === "cronograma" ? (
            <>
              {colabErro && <p className="config-hint" style={{ color: "var(--amber)" }}>Para salvar itens, rode a migração 025 no Supabase e recarregue a página.</p>}
              <Calendario
                itens={agendaCliente}
                entregas={entregasNaAgenda}
                onAbrirEntrega={(id) => { const d = demands.find((x) => x.id === id); if (d) setDemandForm(d); }}
                clientes={clientesAtivos}
                podeEditar
                semCliente
                onSalvar={gravarColab(api.salvarAgenda)}
                onExcluir={gravarColab(api.excluirAgenda)}
              />
            </>
          ) : tab === "recados" ? (
            <div style={{ maxWidth: 720 }}>
              {colabErro ? (
                <p className="config-hint" style={{ color: "var(--amber)" }}>Para usar os recados, rode a migração 025 no Supabase e recarregue a página.</p>
              ) : (
                <Recados
                  recados={meusRecados}
                  pessoas={pessoasRecado}
                  clientes={clientesAtivos}
                  onEnviar={gravarColab(api.enviarRecadoDono)}
                  onLido={gravarColab(api.marcarRecadoLido)}
                  onExcluir={gravarColab(api.excluirRecado)}
                />
              )}
            </div>
          ) : tab === "clientes" ? (
            <>
              <div className="toolbar">
                <AlternarVisao visao={clientView} onMudar={setClientView} />
                <button className="btn-primary" onClick={() => setClientForm(emptyClient())}>
                  <Plus size={15} /> Novo cliente
                </button>
              </div>
              {clients.some((c) => c.rascunho) && (
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--text-dim)", margin: "-6px 0 12px" }}>
                  <input type="checkbox" checked={mostrarClientesRascunho} onChange={(e) => setMostrarClientesRascunho(e.target.checked)} />
                  Mostrar clientes em rascunho (proposta ainda não confirmada)
                </label>
              )}
              {clientesVisiveis.length === 0 ? (
                <div className="empty">Nenhum cliente cadastrado ainda. Crie o primeiro.</div>
              ) : (
                <ListaClientes
                  clientes={clientesVisiveis}
                  visao={clientView}
                  totalDemandas={(id) => demands.filter((d) => d.clienteId === id).length}
                  onAbrir={setClientViewInfo}
                  acoesDaLinha={(c) => (
                    <div className="row-actions">
                      <button className="icon-btn" onClick={() => setClientForm(c)}><Pencil size={13} /></button>
                      <button className="icon-btn" onClick={() => setConfirmDelete({ type: "client", id: c.id, label: c.nome })}><Trash2 size={13} /></button>
                    </div>
                  )}
                />
              )}
            </>
          ) : tab === "propostas-lista" ? (
            <>
              {proposals.length === 0 ? (
                <>
                  <div className="toolbar">
                    <button className="btn-primary" onClick={abrirGeradorNovo}><Plus size={15} /> Nova proposta</button>
                  </div>
                  <div className="empty">Nenhuma proposta ainda. Ao clicar em "Salvar cliente e proposta no Painel" dentro do gerador, ela aparece aqui.</div>
                </>
              ) : (
                <>
                  <div className="toolbar">
                    <FilterMenu
                      id="propostas"
                      openId={openFilterMenu}
                      setOpenId={setOpenFilterMenu}
                      activeCount={(proposalClienteFilter ? 1 : 0) + (proposalStatusFilter !== "Pendente" ? 1 : 0)}
                    >
                      <div className="filter-menu-field">
                        <label>Cliente</label>
                        <select value={proposalClienteFilter} onChange={(e) => setProposalClienteFilter(e.target.value)}>
                          <option value="">Todos os clientes</option>
                          {clients.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                        </select>
                      </div>
                      <div className="filter-menu-field">
                        <label>Status</label>
                        <select value={proposalStatusFilter} onChange={(e) => setProposalStatusFilter(e.target.value)}>
                          <option value="Pendente">Aguardando</option>
                          <option value="Confirmada">Aprovadas</option>
                          <option value="Recusada">Recusadas</option>
                          <option value="">Todos os status</option>
                        </select>
                      </div>
                      {(proposalClienteFilter || proposalStatusFilter !== "Pendente") && (
                        <button className="filter-menu-clear" onClick={() => { setProposalClienteFilter(""); setProposalStatusFilter("Pendente"); }}>
                          Limpar filtros
                        </button>
                      )}
                    </FilterMenu>
                    <button className="btn-primary" onClick={abrirGeradorNovo}><Plus size={15} /> Nova proposta</button>
                  </div>
                <div className="table-scroll"><table>
                  <thead>
                    <tr>
                      <th>Número</th>
                      <th>Cliente</th>
                      <th>Tipo</th>
                      <th>Data de geração</th>
                      <th
                        onClick={() => setProposalValorSort(proposalValorSort === "desc" ? "asc" : "desc")}
                        style={{ cursor: "pointer", userSelect: "none" }}
                        title="Ordenar por valor"
                      >
                        Valor {proposalValorSort === "asc" ? "▲" : proposalValorSort === "desc" ? "▼" : ""}
                      </th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProposals.length === 0 ? (
                      <tr><td colSpan={7} className="empty">Nenhuma proposta encontrada com esses filtros.</td></tr>
                    ) : filteredProposals.map((p) => {
                      const alerta = precisaFollowUp(p);
                      return (
                        <tr key={p.id}>
                          <td className="mono">{p.numero || "—"}</td>
                          <td className="proj">{p.clienteNome}</td>
                          <td>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              <span style={{ width: 8, height: 8, borderRadius: "50%", background: corDoStatusComMapa(coresStatus, "tipo", p.tipo), flexShrink: 0 }} />
                              {p.tipo}
                            </span>
                          </td>
                          <td className="mono">{fmtDate(p.dataGeracao)}{alerta && <span className="badge badge-late" style={{ marginLeft: 8 }}>follow up</span>}</td>
                          <td className="mono">R$ {Number(p.valorTotal || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                          <td>
                            <span className={"badge " + (p.status === "Confirmada" ? "badge-done" : p.status === "Recusada" ? "badge-neutral" : "badge-wait")}>
                              {p.status}
                            </span>
                            {p.status === "Pendente" && p.retornoPrevisto > todayISO() && (
                              <span className="retorno-previsto">retorno em {fmtDate(p.retornoPrevisto)}</span>
                            )}
                          </td>
                          <td>
                            <div className="row-actions">
                              {p.status === "Pendente" && (
                                <button className="icon-btn" title={p.retornoPrevisto ? "Mudar a data do follow-up" : "Adiar follow-up"} onClick={() => setPropostaModal({ tipo: "adiar", id: p.id })}><Clock size={13} /></button>
                              )}
                              {p.status !== "Confirmada" && (
                                <button className="icon-btn" title="Aprovar proposta" onClick={() => setPropostaModal({ tipo: "aprovar", id: p.id })}><CheckCircle2 size={13} /></button>
                              )}
                              {p.status !== "Recusada" && (
                                <button
                                  className="icon-btn"
                                  title="Recusar proposta"
                                  onClick={() => (p.status === "Confirmada" ? setPropostaModal({ tipo: "recusar", id: p.id }) : recusarProposta(p))}
                                >
                                  <X size={13} />
                                </button>
                              )}
                              {/* Com o texto salvo, editar é no gerador (lista e PDF nunca divergem). */}
                              <button
                                className="icon-btn"
                                title={p.dados ? "Editar no gerador / baixar PDF" : "Editar dados da proposta"}
                                onClick={() => (p.dados ? reabrirProposta(p) : setPropostaModal({ tipo: "editar", id: p.id }))}
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                className="icon-btn"
                                title="Importar para contrato"
                                onClick={() => importarPropostaParaContrato(p)}
                              >
                                <FileSignature size={13} />
                              </button>
                              <button
                                className="icon-btn"
                                title="Excluir proposta"
                                onClick={() => setConfirmDelete({ type: "proposta", id: p.id, label: p.clienteNome + " — " + (p.numero || "sem número") })}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table></div>
                </>
              )}
            </>
          ) : tab === "financeiro" ? (
            (() => {
              const brl = (v) => "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
              const brlSinal = (v) => (v < 0 ? "−" : "+") + brl(Math.abs(v));
              const fmtDM = (iso) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "");
              const [anoSel, mesSel] = monthAnchor.split("-").map(Number);
              const mesLongo = MESES_LONGOS[mesSel - 1];
              const ehMesAtual = monthAnchor === mesRef(hojeISO);
              const p = painelFin;
              const pr = p.provisao;
              const mesSeguinteLongo = MESES_LONGOS[Number(pr.mesSeguinte.slice(5, 7)) - 1].toLowerCase();
              const negativo = p.saldoPrevisto < 0;
              const dep = p.dependencia;
              const corCategoria = (nome) => tags.find((x) => x.nome === nome)?.cor || "#6b7078";
              const pagasDespesas = finDespesasLista.filter((t) => t.statusPagamento === "Pago");
              const aPagarDespesas = finDespesasLista.filter((t) => t.statusPagamento !== "Pago");
              const somaLista = (l) => l.reduce((s, t) => s + (parseFloat(t.valor) || 0), 0);
              // Sem vencimento não entra em nenhum mês: fica visível aqui, em qualquer mês, até receber data.
              const semData = transacoes
                .filter((t) => !t.data && (!financeClienteFilter || t.clienteId === financeClienteFilter))
                .sort((a, b) => (a.descricao || "").localeCompare(b.descricao || "", "pt-BR") || (a.parcelaAtual || 0) - (b.parcelaAtual || 0));
              const totalSemData = (tipo) => semData.filter((t) => t.tipo === tipo && t.statusPagamento !== "Pago").reduce((acc, t) => acc + (parseFloat(t.valor) || 0), 0);
              const abrirExcluir = (t) => setConfirmDelete({ type: "transacao", id: t.id, label: t.descricao, parcelaGrupoId: t.parcelaGrupoId });
              const transacaoPorId = (id) => transacoes.find((x) => x.id === id);

              function acaoAlerta(a) {
                const t = a.transacaoId ? transacaoPorId(a.transacaoId) : null;
                if (a.acao === "cobrar" && t) {
                  const cli = clients.find((c) => c.id === t.clienteId);
                  const link = cli ? linkWhatsApp(cli.telefone) : "";
                  if (link) {
                    const msg = "Olá! Tudo bem? Passando para lembrar do pagamento de " + (t.descricao || "nossa última entrega") + ", no valor de " + brl(parseFloat(t.valor) || 0) + " (vencimento " + fmtDate(t.data) + "). Qualquer dúvida é só falar!";
                    window.open(link + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
                  } else {
                    setTransacaoForm(t);
                  }
                } else if (a.acao === "pagar" && t) {
                  toggleStatusPagamento(t);
                } else if (a.acao === "emitir-nota" && t) {
                  toggleNotaEmitida(t);
                } else if (a.acao === "categorizar" && t) {
                  setTransacaoForm(t);
                } else if (a.acao === "guardar") {
                  setTransacaoForm({
                    ...emptyTransacao("Despesa"),
                    categoria: CATEGORIA_DESPESA_RESERVA,
                    descricao: "Reserva " + mesLabel(monthAnchor),
                    valor: String(a.valor),
                    data: ehMesAtual ? hojeISO : monthAnchor + "-05",
                  });
                }
              }
              const ROTULO_ACAO = { cobrar: "Cobrar", pagar: "Pagar", "emitir-nota": "Emitir nota", categorizar: "Categorizar", guardar: "Guardar" };
              function subtituloAlerta(a) {
                if (a.id.startsWith("rec-atr-")) return [clientName(a.clienteId) !== "—" ? clientName(a.clienteId) : null, "há " + a.dias + (a.dias === 1 ? " dia" : " dias"), brl(a.valor)].filter(Boolean).join(" · ");
                if (a.id.startsWith("desp-atr-")) return "há " + a.dias + (a.dias === 1 ? " dia" : " dias") + " · " + brl(a.valor);
                if (a.id.startsWith("sem-nf-")) return [clientName(a.clienteId) !== "—" ? clientName(a.clienteId) : null, brl(a.valor) + " vence " + fmtDM(a.data)].filter(Boolean).join(" · ");
                if (a.id === "sem-categoria") return a.nomes.slice(0, 3).join(", ") + (a.nomes.length > 3 ? "…" : "") + " · " + brl(a.valor);
                if (a.id === "reserva") return "Sugestão: " + brl(a.valor) + " (" + a.pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "% do faturado)";
                return "";
              }

              function renderLinha(t, receita) {
                const st = getStatusPagamentoEfetivo(t);
                const pago = st === "Pago";
                const demanda = demands.find((d) => d.id === t.demandaId);
                const [, mm, dd] = (t.data || "--").split("-");
                const retirada = t.tipoReceita === TIPO_RECEITA_RETIRADA_RESERVA;
                const cliente = clientName(t.clienteId);
                const partesSub = [];
                if (receita) {
                  if (cliente !== "—") partesSub.push(cliente + (demanda ? " · " + demanda.projeto : ""));
                  else if (demanda) partesSub.push(demanda.projeto);
                  else if (retirada) partesSub.push("Retirada da reserva");
                }
                return (
                  <div key={t.id} className={"fz-lrow" + (pago ? " is-dim" : "")}>
                    <div className={"fz-date" + (st === "Atrasado" ? " late" : "")}>
                      <b>{dd || "—"}</b>
                      <span>{mm ? MONTH_LABELS_SHORT[Number(mm) - 1] : ""}</span>
                    </div>
                    <div className="fz-lmain">
                      <p className="fz-ttl">
                        {t.descricao || "(sem descrição)"}
                        {t.parcelaGrupoId && <span className="fz-parcela">{t.parcelaAtual}/{t.parcelaTotal}</span>}
                      </p>
                      <p className="fz-sub">
                        {receita ? (
                          <>
                            {partesSub.length > 0 && <span>{partesSub.join(" · ")}</span>}
                            {t.formaPagamento && !ehEmDinheiro(t) && <span>{partesSub.length > 0 ? "· " : ""}{t.formaPagamento}</span>}
                            {!retirada && ehEmDinheiro(t) && <span className="fz-nf dinheiro">Dinheiro · sem imposto</span>}
                            {!retirada && !ehEmDinheiro(t) && (
                              <button
                                type="button"
                                className={"fz-nf " + (t.notaEmitida ? "ok" : "sem")}
                                onClick={() => toggleNotaEmitida(t)}
                                title={t.notaEmitida ? "Nota emitida em " + fmtDate(t.dataNotaEmitida) + " — clique para desmarcar" : "Clique para marcar a nota como emitida hoje"}
                              >
                                {t.notaEmitida ? "NF " + fmtDM(t.dataNotaEmitida) : "Sem NF"}
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            {t.categoria ? <span>{t.categoria}</span> : <span className="fz-sem-cat">{CATEGORIA_SEM}</span>}
                            {t.natureza === "Fixa" && <span> · fixa</span>}
                          </>
                        )}
                      </p>
                    </div>
                    <div className="fz-lvalor">{brl(parseFloat(t.valor) || 0)}</div>
                    <button
                      type="button"
                      className={"fz-chip " + (pago ? "ok" : st === "Atrasado" ? "late" : "wait")}
                      onClick={() => toggleStatusPagamento(t)}
                      title={receita ? "Clique para alternar recebido/pendente" : "Clique para alternar pago/pendente"}
                    >
                      {pago ? (receita ? "Recebido" : "Pago") : st === "Atrasado" ? "Atrasado" : receita ? "A receber" : "A pagar"}
                    </button>
                    <div className="fz-lactions">
                      <button className="icon-btn" onClick={() => setTransacaoForm(t)} title="Editar"><Pencil size={13} /></button>
                      <button className="icon-btn" onClick={() => abrirExcluir(t)} title="Excluir"><Trash2 size={13} /></button>
                    </div>
                  </div>
                );
              }

              return (
                <div className="fz-fin">
                  <div className="fz-head">
                    <div>
                      <div className="fz-eyebrow">Financeiro</div>
                      <div className="fz-title-row">
                        <button className="icon-btn" onClick={() => setMonthAnchor(addMonthsISO(monthAnchor, -1))} title="Mês anterior"><ChevronLeft size={14} /></button>
                        <h2 className="fz-title">{mesLongo} {anoSel}</h2>
                        <button className="icon-btn" onClick={() => setMonthAnchor(addMonthsISO(monthAnchor, 1))} title="Próximo mês"><ChevronRight size={14} /></button>
                        {!ehMesAtual && (
                          <button className="btn-ghost kanban-today-btn" onClick={() => setMonthAnchor(mesRef(hojeISO))}>Mês atual</button>
                        )}
                      </div>
                    </div>
                    <div className="fz-head-actions">
                      <FilterMenu
                        id="financeiro"
                        openId={openFilterMenu}
                        setOpenId={setOpenFilterMenu}
                        align="right"
                        activeCount={financeClienteFilter ? 1 : 0}
                      >
                        <div className="filter-menu-field">
                          <label>Cliente (só nas listas de lançamentos)</label>
                          <select value={financeClienteFilter} onChange={(e) => setFinanceClienteFilter(e.target.value)}>
                            <option value="">Todos os clientes</option>
                            {clients.map((c) => (
                              <option key={c.id} value={c.id}>{c.nome}</option>
                            ))}
                          </select>
                        </div>
                        {financeClienteFilter && (
                          <button className="filter-menu-clear" onClick={() => setFinanceClienteFilter("")}>Limpar filtros</button>
                        )}
                      </FilterMenu>
                      <button className="fz-btn fz-btn-in" onClick={() => setTransacaoForm({ ...emptyTransacao("Receita"), categoria: tiposProducao[0] || "", tipoReceita: tiposReceita[0] || "", data: monthAnchor + "-05" })}>
                        <Plus size={15} /> Receita
                      </button>
                      <button className="fz-btn fz-btn-out" onClick={() => setTransacaoForm({ ...emptyTransacao("Despesa"), data: todayISO() })}>
                        <span className="fz-minus">−</span> Despesa
                      </button>
                    </div>
                  </div>

                  {/* A conta do mês */}
                  <div className="fz-hero">
                    <div className="fz-card fz-hero-card">
                      <div className="fz-label">{monthAnchor < mesRef(hojeISO) ? "Caixa acumulado" : "Caixa hoje"}</div>
                      <div className={"fz-big" + (p.caixaHoje < 0 ? " neg" : "")}>{brl(p.caixaHoje)}</div>
                      <div className="fz-hint">{monthAnchor < mesRef(hojeISO) ? "Saldo acumulado até " + fmtDM(p.fimMes) : "Tudo o que está marcado como pago"}</div>
                    </div>
                    <span className="fz-op">+</span>
                    <div className="fz-card fz-hero-card">
                      <div className="fz-label in">A receber</div>
                      <div className="fz-big in">{brl(p.aReceber)}</div>
                      <div className="fz-bar"><i className="in" style={{ width: p.pctRecebido + "%" }} /></div>
                      <div className="fz-hint">{brl(p.recebido)} recebido de {brl(p.totalReceitas)} ({p.pctRecebido}%)</div>
                    </div>
                    <span className="fz-op">−</span>
                    <div className="fz-card fz-hero-card">
                      <div className="fz-label out">A pagar</div>
                      <div className="fz-big out">{brl(p.aPagar)}</div>
                      <div className="fz-bar"><i className="out" style={{ width: p.pctPago + "%" }} /></div>
                      <div className="fz-hint">{brl(p.pago)} pago de {brl(p.totalDespesas)} ({p.pctPago}%)</div>
                    </div>
                    <span className="fz-op">=</span>
                    <div className={"fz-card fz-hero-card fz-hero-main" + (negativo ? " neg" : "")}>
                      <div className="fz-label">Saldo previsto em {fmtDM(p.fimMes)}</div>
                      <div className={"fz-big" + (negativo ? " neg" : "")}>{brl(p.saldoPrevisto)}</div>
                      <div className="fz-hint">
                        Resultado do mês: <b className={p.resultadoMes < 0 ? "out" : "in"}>{brlSinal(p.resultadoMes)}</b>
                      </div>
                      <div className="fz-hint">receitas {brl(p.totalReceitas)} − despesas {brl(p.totalDespesas)}</div>
                      {p.anterioresAbertos > 0 && (
                        <div className="fz-hint warn">Inclui {p.anterioresAbertos} {p.anterioresAbertos === 1 ? "lançamento aberto" : "lançamentos abertos"} de meses anteriores ({brlSinal(p.anterioresLiquido)})</div>
                      )}
                    </div>
                  </div>

                  {/* Agenda + atenção */}
                  <div className="fz-row-2">
                    <div className="fz-card">
                      <div className="fz-card-title">{ehMesAtual ? "Daqui até o fim do mês" : "Pendências até o fim do mês"}</div>
                      {dep && dep.tipo === "negativo" && (
                        <div className="fz-alert-box red">
                          O caixa fica negativo em <b>{fmtDM(dep.data)}</b>{dep.causa ? <>, quando sai <b>{dep.causa}</b></> : null}.
                        </div>
                      )}
                      {dep && dep.tipo === "depende" && (
                        <div className="fz-alert-box">
                          O mês depende da <b>{(dep.cliente && clientName(dep.cliente) !== "—" ? clientName(dep.cliente) : dep.descricao) + " (" + brl(dep.valor) + " em " + fmtDM(dep.dataReceita) + ")"}</b>{dep.dataReceita < hojeISO
                            ? <>, que está atrasado. Sem esse valor, o caixa não cobre {dep.causa ? <b>{dep.causa}</b> : "as saídas do mês"}.</>
                            : <>. Se atrasar, o caixa fica negativo a partir de {fmtDM(dep.dataNegativo)}{dep.causa ? <>, quando sai <b>{dep.causa}</b></> : null}.</>}
                        </div>
                      )}
                      {p.agenda.length === 0 ? (
                        <div className="empty">Nada pendente até o fim do mês.</div>
                      ) : (
                        <div className="fz-agenda">
                          <div className="fz-trow fz-thead">
                            <span>Data</span><span>Lançamento</span><span className="r">Valor</span><span className="r fz-col-saldo">Saldo após</span>
                          </div>
                          {p.agenda.map((a) => (
                            <div className="fz-trow" key={a.t.id}>
                              <span className={"num" + (a.atrasado ? " late" : " muted")}>{fmtDM(a.data)}</span>
                              <span className="fz-trow-desc">
                                {a.t.descricao || "(sem descrição)"}
                                {a.atrasado && <span className="fz-chip late fz-chip-sm">Atrasado</span>}
                              </span>
                              <span className={"num r " + (a.sinal > 0 ? "in" : "out")}>{brlSinal(a.sinal * a.valor)}</span>
                              <span className={"num r bal fz-col-saldo" + (a.saldoApos < 0 ? " neg" : "")}>{brl(a.saldoApos)}</span>
                            </div>
                          ))}
                          <div className="fz-trow fz-tfoot">
                            <span />
                            <span>Saldo previsto em {fmtDM(p.fimMes)}</span>
                            <span />
                            <span className={"num r bal fz-col-saldo" + (negativo ? " neg" : "")}>{brl(p.saldoPrevisto)}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="fz-card">
                      <div className="fz-card-title">Precisa de atenção</div>
                      {p.alertas.length === 0 && semData.length === 0 && <div className="fz-ok-state">Tudo em dia ✓</div>}
                      {p.alertas.length > 0 && (
                        <div className="fz-alerts">
                          {p.alertas.map((a) => (
                            <div className="fz-alert" key={a.id}>
                              <i className={"fz-dot " + a.nivel} />
                              <div className="fz-alert-body">
                                <p className="fz-ttl">{a.titulo}</p>
                                <p className="fz-sub">{subtituloAlerta(a)}</p>
                              </div>
                              <button className="fz-alert-btn" onClick={() => acaoAlerta(a)}>{ROTULO_ACAO[a.acao]}</button>
                            </div>
                          ))}
                        </div>
                      )}
                      {semData.length > 0 && (
                        <div className="fz-espera">
                          <div className="fz-group-head">
                            <span>Aguardando data de pagamento</span>
                            <span>
                              {totalSemData("Receita") > 0 && <span className="in">{brl(totalSemData("Receita"))} a receber</span>}
                              {totalSemData("Despesa") > 0 && <span className="out"> {brl(totalSemData("Despesa"))} a pagar</span>}
                            </span>
                          </div>
                          <p className="fz-hint">Só entram na conta do mês depois de informar o vencimento.</p>
                          {semData.map((t) => {
                            const receita = t.tipo === "Receita";
                            const detalhes = [
                              clientName(t.clienteId) !== "—" ? clientName(t.clienteId) : "",
                              t.parcelaGrupoId ? "parcela " + t.parcelaAtual + "/" + t.parcelaTotal : "",
                              t.formaPagamento || "",
                              !receita ? "despesa" : "",
                              t.statusPagamento === "Pago" ? (receita ? "marcada como recebida" : "marcada como paga") : "",
                            ].filter(Boolean).join(" · ");
                            return (
                              <form
                                key={t.id}
                                className="fz-wrow"
                                onSubmit={(e) => { e.preventDefault(); const v = e.currentTarget.elements.vencimento.value; if (v) definirVencimento(t, v); }}
                              >
                                <i className="fz-dot pendencia" />
                                <div className="fz-lmain">
                                  <p className="fz-ttl">{t.descricao || "(sem descrição)"}</p>
                                  <p className="fz-sub"><b className={receita ? "in" : "out"}>{brl(parseFloat(t.valor) || 0)}</b>{detalhes ? " · " + detalhes : ""}</p>
                                </div>
                                <span className="fz-wacoes">
                                  <button type="button" className="icon-btn" onClick={() => setTransacaoForm(t)} title="Editar"><Pencil size={13} /></button>
                                  <button type="button" className="icon-btn" onClick={() => abrirExcluir(t)} title="Excluir"><Trash2 size={13} /></button>
                                </span>
                                <span className="fz-wdata">
                                  <input type="date" name="vencimento" aria-label={"Vencimento de " + (t.descricao || "lançamento")} required />
                                  <button type="submit" className="fz-alert-btn">Confirmar data</button>
                                </span>
                              </form>
                            );
                          })}
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Lançamentos */}
                  <div className="fz-row-2 even">
                    <div className="fz-col">
                      <div className="fz-card">
                        <div className="fz-card-title fz-card-title-row">
                          <span>Receitas</span>
                          <span className="fz-total in">{brl(somaLista(finReceitasLista))}</span>
                        </div>
                        {finReceitasLista.length === 0 ? (
                          <div className="empty">Nenhuma receita neste mês. Receitas de propostas confirmadas aparecem automaticamente.</div>
                        ) : (
                          <div className="fz-list">
                            {finReceitasLista.map((t) => renderLinha(t, true))}
                          </div>
                        )}
                      </div>


                    <div className="fz-card">
                      <div className="fz-card-title">Para onde vai o dinheiro</div>
                      {p.categorias.length === 0 ? (
                        <div className="empty">Sem despesas neste mês.</div>
                      ) : (
                        <div className="fz-cats">
                          {p.categorias.map((c) => {
                            const sem = c.nome === CATEGORIA_SEM;
                            return (
                              <div className="fz-cat" key={c.nome}>
                                <div className="fz-cat-head">
                                  <span className={"fz-cat-nome" + (sem ? " sem" : "")}>{c.nome}</span>
                                  <span className="fz-cat-val">{c.pct.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% · {brl(c.total)}</span>
                                </div>
                                <div className="fz-bar"><i style={{ width: c.pct + "%", background: sem ? "var(--amber)" : corCategoria(c.nome) }} /></div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    </div>
                    <div className="fz-card">
                      <div className="fz-card-title fz-card-title-row">
                        <span>Despesas</span>
                        <span className="fz-total out">{brl(somaLista(finDespesasLista))}</span>
                      </div>
                      {finDespesasLista.length === 0 ? (
                        <div className="empty">Nenhuma despesa neste mês.</div>
                      ) : (
                        <>
                          {aPagarDespesas.length > 0 && (
                            <>
                              <div className="fz-group-head"><span>A pagar · {brl(somaLista(aPagarDespesas))}</span></div>
                              <div className="fz-list">
                                {aPagarDespesas.map((t) => renderLinha(t, false))}
                              </div>
                            </>
                          )}
                          {pagasDespesas.length > 0 && (
                            <>
                              <div className="fz-group-head">
                                <span>Pagas · {brl(somaLista(pagasDespesas))}</span>
                                <button
                                  type="button"
                                  className="fz-link-btn"
                                  onClick={() => {
                                    const novo = !despesasPagasOcultas;
                                    setDespesasPagasOcultas(novo);
                                    try { localStorage.setItem("fin_despesas_pagas_ocultas", novo ? "1" : "0"); } catch {}
                                  }}
                                >
                                  {despesasPagasOcultas ? "Mostrar" : "Ocultar"}
                                </button>
                              </div>
                              {!despesasPagasOcultas && (
                                <div className="fz-list">
                                  {pagasDespesas.map((t) => renderLinha(t, false))}
                                </div>
                              )}
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Fôlego + provisão */}
                  <div className="fz-row-2 even">
                    <div className="fz-card">
                      <div className="fz-card-title fz-card-title-row">
                        <span>Fôlego da empresa</span>
                        <div className="filter-menu">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Mais ações"
                            onClick={(e) => { e.stopPropagation(); setOpenFilterMenu(openFilterMenu === "folego-menu" ? null : "folego-menu"); }}
                          >
                            <MoreHorizontal size={14} />
                          </button>
                          {openFilterMenu === "folego-menu" && (
                            <div className="filter-menu-popover align-right" onClick={(e) => e.stopPropagation()}>
                              <button
                                className="btn-ghost"
                                style={{ width: "100%" }}
                                onClick={() => { setOpenFilterMenu(null); setRetiradaReservaForm({ valor: "", data: todayISO(), descricao: "" }); }}
                              >
                                Retirar da poupança
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      {p.folego.meses == null ? (
                        <div className="fz-hint">Ainda não há despesas suficientes nos últimos 6 meses para calcular.</div>
                      ) : (
                        <>
                          <p className="fz-folego-txt">
                            {p.folego.caixa <= 0
                              ? <>O caixa de hoje <b>não cobre</b> os custos</>
                              : <>O caixa de hoje cobre <b>{p.folego.meses.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} {p.folego.meses >= 2 ? "meses" : "mês"}</b> de custos</>}
                          </p>
                          <div className="fz-bar big"><i className={p.folego.pct >= 100 ? "in" : "amber"} style={{ width: p.folego.pct + "%" }} /></div>
                          <div className="fz-hint">
                            {brl(p.folego.caixa)} de {brl(p.folego.meta)} (meta de 6 meses · custo médio {brl(p.folego.media)}/mês)
                          </div>
                        </>
                      )}
                      <div className="fz-hint" style={{ marginTop: 8 }}>Guardado na reserva: {brl(reservaAcumulada)}</div>
                    </div>
                    <div className="fz-card">
                      <div className="fz-card-title">Separar para {mesSeguinteLongo}</div>
                      <div className="fz-prov">
                        <div className="fz-prov-line">
                          <div>
                            <p className="fz-ttl">Simples Nacional</p>
                            <p className="fz-sub">{pr.pctImposto.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% de {brl(pr.faturadoNotas)} em notas · vence {fmtDM(pr.vencimento)}</p>
                          </div>
                          <b className="num">{brl(pr.simples)}</b>
                        </div>
                        <div className="fz-prov-line">
                          <div>
                            <p className="fz-ttl">INSS</p>
                            <p className="fz-sub">{pr.temInss ? "lançado no Financeiro · vence " + fmtDM(pr.vencimentoInss) : "nenhum lançado para " + mesSeguinteLongo + " · lance como despesa na categoria INSS"}</p>
                          </div>
                          <b className="num">{brl(pr.inss)}</b>
                        </div>
                        <div className="fz-prov-line total">
                          <p className="fz-ttl">Total a provisionar</p>
                          <b className="num">{brl(pr.total)}</b>
                        </div>
                        {pr.emDinheiro > 0 && (
                          <p className="fz-hint">{brl(pr.emDinheiro)} em dinheiro neste mês ficam fora do imposto.</p>
                        )}
                      </div>
                      {!parametrosFinanceiros.pctImposto && (
                        <p className="config-hint" style={{ marginTop: 12 }}>Configure o imposto em Configurações → Saúde financeira para calcular a provisão.</p>
                      )}
                    </div>

                  </div>
                </div>
              );
            })()
          ) : tab === "metas" ? (
            <Metas
              mes={monthAnchor}
              onMudarMes={setMonthAnchor}
              hoje={todayISO()}
              metas={metas}
              metasAnuais={metasAnuais}
              metasClientesNovos={metasClientesNovos}
              faturadoDoMes={(m) => faturadoParaMeta(transacoes, m)}
              transacoes={transacoes}
              propostas={proposals}
              clientes={clients}
              ocultarValores={hideValues}
              onDefinirMetas={() => { setConfigSecaoAtiva("metas"); setTab("config"); }}
              onAbrirFinanceiro={() => setTab("financeiro")}
            />
          ) : tab === "equipamentos" ? (
            <>
              <div className="finance-cards" style={{ marginBottom: 16 }}>
                <div className="stat"><div className="n">{equipStats.total}</div><div className="l">total</div></div>
                <div className="stat ready"><div className="n">{equipStats.disponivel}</div><div className="l">disponíveis</div></div>
                <div className="stat wait"><div className="n">{equipStats.emUso}</div><div className="l">em uso</div></div>
                <div className="stat warn"><div className="n">{equipStats.manutencao}</div><div className="l">em manutenção</div></div>
                <div className="stat"><div className="n">{equipStats.emprestado}</div><div className="l">emprestados</div></div>
              </div>
              <div className="toolbar">
                <FilterMenu
                  id="equipamentos"
                  openId={openFilterMenu}
                  setOpenId={setOpenFilterMenu}
                  activeCount={[equipFiltroCategoria, equipFiltroStatus].filter(Boolean).length}
                >
                  <div className="filter-menu-field">
                    <label>Categoria</label>
                    <select value={equipFiltroCategoria} onChange={(e) => setEquipFiltroCategoria(e.target.value)}>
                      <option value="">Todas as categorias</option>
                      {categoriasEquipamento.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="filter-menu-field">
                    <label>Status</label>
                    <select value={equipFiltroStatus} onChange={(e) => setEquipFiltroStatus(e.target.value)}>
                      <option value="">Todos os status</option>
                      {STATUS_EQUIP.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  {(equipFiltroCategoria || equipFiltroStatus) && (
                    <button className="filter-menu-clear" onClick={() => { setEquipFiltroCategoria(""); setEquipFiltroStatus(""); }}>
                      Limpar filtros
                    </button>
                  )}
                </FilterMenu>
                <button className="btn-ghost" onClick={baixarModeloEquipamentos}>
                  <FileText size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Baixar modelo
                </button>
                <button className="btn-ghost" onClick={() => equipFileInputRef.current?.click()}>
                  <Archive size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />Importar planilha
                </button>
                <input
                  type="file"
                  ref={equipFileInputRef}
                  accept=".xlsx,.xls,.csv"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) importarEquipamentosArquivo(file);
                    e.target.value = "";
                  }}
                />
                <button className="btn-primary" onClick={() => setEquipamentoForm(emptyEquipamento())}>
                  <Plus size={15} /> Novo equipamento
                </button>
              </div>
              {filteredEquipamentos.length === 0 ? (
                <div className="empty">Nenhum equipamento cadastrado ainda.</div>
              ) : (
                <div className="table-scroll"><table>
                  <thead>
                    <tr>
                      <th>Nome</th>
                      <th>Categoria</th>
                      <th>Status</th>
                      <th>Responsável / Local</th>
                      <th>Nº Série</th>
                      <th>Qtd.</th>
                      <th>Valor</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEquipamentos.map((eq) => (
                      <tr key={eq.id}>
                        <td className="proj">
                          <Package size={13} style={{ verticalAlign: "-2px", marginRight: 6, color: "var(--text-dim)" }} />
                          {eq.nome || "(sem nome)"}
                        </td>
                        <td>{eq.categoria}</td>
                        <td>
                          <span
                            className={
                              "badge " +
                              (eq.status === "Disponível" ? "badge-ready" : eq.status === "Em uso" ? "badge-wait" : eq.status === "Em manutenção" ? "badge-late" : eq.status === "Emprestado" ? "badge-standby" : "badge-late")
                            }
                          >
                            {eq.status}
                          </span>
                        </td>
                        <td>{eq.responsavel || eq.local || "—"}</td>
                        <td className="mono">{eq.numeroSerie || "—"}</td>
                        <td className="mono">{eq.quantidade || 1}</td>
                        <td className="mono">R$ {((parseFloat(eq.valorCompra) || 0) * (eq.quantidade || 1)).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                        <td>
                          <div className="row-actions">
                            <button className="icon-btn" onClick={() => setEquipamentoForm(eq)}><Pencil size={13} /></button>
                            <button className="icon-btn" onClick={() => setConfirmDelete({ type: "equipamento", id: eq.id, label: eq.nome })}><Trash2 size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={6} style={{ textAlign: "right", fontWeight: 600 }}>Total do que está em visualização:</td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        R$ {filteredEquipamentos.reduce((s, eq) => s + (parseFloat(eq.valorCompra) || 0) * (eq.quantidade || 1), 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table></div>
              )}
            </>
          ) : tab === "kanban" ? (
            <KanbanBoard
              tasks={kanbanTasks}
              clients={clients}
              onAdd={addKanbanTask}
              onToggle={toggleKanbanTask}
              onDelete={removeKanbanTask}
              onMove={moveKanbanTask}
              onUpdate={updateKanbanTask}
            />
          ) : tab === "relatorios" ? (
            <Relatorios
              demandas={demands}
              clientes={clients}
              transacoes={transacoes}
              propostas={proposals}
              tipos={tiposProducao}
              mesAtual={mesRef(todayISO())}
              ocultarValores={hideValues}
              onAbrirDemanda={setDemandForm}
            />
          ) : tab === "config" ? (
            configSecaoAtiva === null ? (
              <div className="config-cards">
                <button className="config-card" onClick={() => setConfigSecaoAtiva("tipos")}>
                  <Film size={20} />
                  <span className="config-card-title">Tipos de produção</span>
                  <span className="config-card-sub">{tiposProducao.length} cadastrados</span>
                </button>
                <button className="config-card" onClick={() => setConfigSecaoAtiva("tiposReceita")}>
                  <DollarSign size={20} />
                  <span className="config-card-title">Tipos de receita</span>
                  <span className="config-card-sub">{tiposReceita.length} cadastrados</span>
                </button>
                <button className="config-card" onClick={() => setConfigSecaoAtiva("categoriasDespesa")}>
                  <CreditCard size={20} />
                  <span className="config-card-title">Categorias de despesa</span>
                  <span className="config-card-sub">{tags.length} cadastradas</span>
                </button>
                <button className="config-card" onClick={() => setConfigSecaoAtiva("categoriasEquip")}>
                  <Camera size={20} />
                  <span className="config-card-title">Categorias de equipamentos</span>
                  <span className="config-card-sub">{categoriasEquipamento.length} cadastradas</span>
                </button>
                <button className="config-card" onClick={() => setConfigSecaoAtiva("statusDemandas")}>
                  <LayoutGrid size={20} />
                  <span className="config-card-title">Status de demandas</span>
                  <span className="config-card-sub">{statusDemandas.length} cadastrados</span>
                </button>
                <button className="config-card" onClick={() => setConfigSecaoAtiva("metas")}>
                  <Target size={20} />
                  <span className="config-card-title">Metas</span>
                  <span className="config-card-sub">Faturamento, anual e novos clientes</span>
                </button>
                <button className="config-card" onClick={() => setConfigSecaoAtiva("saudeFinanceira")}>
                  <TrendingUp size={20} />
                  <span className="config-card-title">Saúde financeira</span>
                  <span className="config-card-sub">Imposto, pró-labore e reserva</span>
                </button>
                <button className="config-card" onClick={() => setConfigSecaoAtiva("equipe")}>
                  <Users size={18} />
                  <span className="config-card-title">Equipe e acessos</span>
                  <span className="config-card-sub">{equipeMembros.length === 0 ? "Editores e social media" : equipeMembros.length + (equipeMembros.length === 1 ? " pessoa" : " pessoas")}</span>
                </button>
              </div>
            ) : configSecaoAtiva === "equipe" ? (
              <EquipeAcessos
                membros={equipeMembros}
                clientes={clients.filter((c) => !c.rascunho)}
                demandas={demands}
                status={statusDemandas}
                materiais={materiais}
                notas={notasReuniao}
                agenda={agendaCliente}
                erroCarga={equipeErro}
                onRecarregar={carregarEquipe}
                onAtribuir={atribuirDemandas}
                onExcluido={soltarDemandasDoMembro}
                onVoltar={() => setConfigSecaoAtiva(null)}
              />
            ) : configSecaoAtiva === "saudeFinanceira" ? (
              <div className="config-panel">
                <button className="config-back" onClick={() => setConfigSecaoAtiva(null)}><ChevronLeft size={14} /> Voltar</button>
                <h3 className="config-section-title">Saúde financeira</h3>
                <p className="config-hint">Esses parâmetros alimentam o resumo financeiro na aba Financeiro — deixe em branco (0) o que ainda não se aplica.</p>
                <div className="metas-grid">
                  <div className="metas-card">
                    <h4>Imposto sobre faturamento</h4>
                    <div className="metas-input-row">
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="Ex: 6 (%)"
                        value={pctImpostoInput}
                        onChange={(e) => setPctImpostoInput(e.target.value)}
                      />
                      <button
                        className="btn-primary"
                        style={{ marginLeft: 0 }}
                        onClick={() => salvarParametrosFinanceiros({ pctImposto: parseFloat(pctImpostoInput) || 0 })}
                      >
                        Salvar
                      </button>
                    </div>
                    <p className="config-hint" style={{ marginTop: 8 }}>% do faturamento do mês reservado pro Simples Nacional / DAS.</p>
                  </div>
                  <div className="metas-card">
                    <h4>Reserva / investimento</h4>
                    <div className="metas-input-row">
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="Ex: 10 (%)"
                        value={pctReservaInput}
                        onChange={(e) => setPctReservaInput(e.target.value)}
                      />
                      <button
                        className="btn-primary"
                        style={{ marginLeft: 0 }}
                        onClick={() => salvarParametrosFinanceiros({ pctReserva: parseFloat(pctReservaInput) || 0 })}
                      >
                        Salvar
                      </button>
                    </div>
                    <p className="config-hint" style={{ marginTop: 8 }}>% do faturamento do mês reservado pra investir ou guardar de reserva.</p>
                  </div>
                </div>
                <p className="config-hint" style={{ marginTop: 24, fontWeight: 600, color: "var(--text)" }}>Pró-labore mensal</p>
                <div className="month-nav" style={{ margin: "12px 0" }}>
                  <button className="icon-btn" onClick={() => setMonthAnchor(addMonthsISO(monthAnchor, -1))}><ChevronLeft size={14} /></button>
                  <div className="month-nav-label">{mesLabel(monthAnchor)}</div>
                  <button className="icon-btn" onClick={() => setMonthAnchor(addMonthsISO(monthAnchor, 1))}><ChevronRight size={14} /></button>
                  <button className="btn-ghost kanban-today-btn" onClick={() => setMonthAnchor(mesRef(todayISO()))}>Mês atual</button>
                </div>
                <div className="metas-grid">
                  <div className="metas-card">
                    <h4>Pró-labore — {mesLabel(monthAnchor)}</h4>
                    <div className="metas-input-row">
                      <input
                        type="number"
                        min="0"
                        step="100"
                        placeholder="Ex: 3000"
                        value={proLaboreMesInput}
                        onChange={(e) => setProLaboreMesInput(e.target.value)}
                      />
                      <button
                        className="btn-primary"
                        style={{ marginLeft: 0 }}
                        onClick={() => confirmarProLaboreMes(monthAnchor, proLaboreMesInput)}
                      >
                        Confirmar
                      </button>
                    </div>
                    <p className="config-hint" style={{ marginTop: 8 }}>
                      Valor que você retira nesse mês. Ao confirmar, uma despesa "Pró-labore" é lançada automaticamente no Financeiro.
                    </p>
                  </div>
                </div>
              </div>
            ) : configSecaoAtiva === "metas" ? (
              <div className="config-panel">
                <button className="config-back" onClick={() => setConfigSecaoAtiva(null)}><ChevronLeft size={14} /> Voltar</button>
                <h3 className="config-section-title">Metas</h3>
                <p className="config-hint">Defina as metas que aparecem na tela Metas.</p>
                <div className="month-nav" style={{ margin: "16px 0" }}>
                  <button className="icon-btn" onClick={() => setMonthAnchor(addMonthsISO(monthAnchor, -1))}><ChevronLeft size={14} /></button>
                  <div className="month-nav-label">{mesLabel(monthAnchor)}</div>
                  <button className="icon-btn" onClick={() => setMonthAnchor(addMonthsISO(monthAnchor, 1))}><ChevronRight size={14} /></button>
                  <button className="btn-ghost kanban-today-btn" onClick={() => setMonthAnchor(mesRef(todayISO()))}>Mês atual</button>
                </div>
                <div className="metas-grid">
                  <div className="metas-card">
                    <h4>Meta de faturamento — {mesLabel(monthAnchor)}</h4>
                    <div className="metas-input-row">
                      <input
                        type="number"
                        min="0"
                        step="100"
                        placeholder="Ex: 15000"
                        value={metaInputValue}
                        onChange={(e) => setMetaInputValue(e.target.value)}
                      />
                      <button className="btn-primary" style={{ marginLeft: 0 }} onClick={() => setMetaDoMes(monthAnchor, metaInputValue)}>Salvar</button>
                    </div>
                  </div>
                  <div className="metas-card">
                    <h4>Faturamento anual — {anoAtual}</h4>
                    <div className="metas-input-row">
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        placeholder="Ex: 180000"
                        value={metaAnualInputValue}
                        onChange={(e) => setMetaAnualInputValue(e.target.value)}
                      />
                      <button className="btn-primary" style={{ marginLeft: 0 }} onClick={() => setMetaAnual(anoAtual, metaAnualInputValue)}>Salvar</button>
                    </div>
                  </div>
                  <div className="metas-card">
                    <h4>Novos clientes — {mesLabel(monthAnchor)}</h4>
                    <div className="metas-input-row">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="Ex: 3"
                        value={metaClientesInputValue}
                        onChange={(e) => setMetaClientesInputValue(e.target.value)}
                      />
                      <button className="btn-primary" style={{ marginLeft: 0 }} onClick={() => setMetaClientesDoMes(monthAnchor, metaClientesInputValue)}>Salvar</button>
                    </div>
                  </div>
                </div>
              </div>
            ) : configSecaoAtiva === "tipos" ? (
              <div className="config-panel">
                <button className="config-back" onClick={() => setConfigSecaoAtiva(null)}><ChevronLeft size={14} /> Voltar</button>
                <h3 className="config-section-title">Tipos de produção</h3>
                <p className="config-hint">Esses tipos aparecem no cadastro de Demandas e nas receitas do Financeiro. Renomear atualiza automaticamente as demandas, propostas e transações que já usam esse tipo.</p>
                <div className="config-tipo-list">
                  {tiposProducao.map((t) => (
                    <div className="config-tipo-item" key={t}>
                      {tipoEditando === t ? (
                        <>
                          <input
                            value={tipoEditValue}
                            autoFocus
                            onChange={(e) => setTipoEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") { renomearTipoProducao(t, tipoEditValue); setTipoEditando(null); }
                              if (e.key === "Escape") setTipoEditando(null);
                            }}
                          />
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { renomearTipoProducao(t, tipoEditValue); setTipoEditando(null); }}><CheckCircle size={13} /></button>
                            <button className="icon-btn" onClick={() => setTipoEditando(null)}><X size={13} /></button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span>{t}</span>
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { setTipoEditando(t); setTipoEditValue(t); }}><Pencil size={13} /></button>
                            <button className="icon-btn" onClick={() => removeTipoProducao(t)}><Trash2 size={13} /></button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  {tiposProducao.length === 0 && <div className="empty">Nenhum tipo cadastrado ainda.</div>}
                </div>
                <div className="config-add-row">
                  <input
                    value={novoTipoInput}
                    onChange={(e) => setNovoTipoInput(e.target.value)}
                    placeholder="Novo tipo de produção…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { addTipoProducao(novoTipoInput); setNovoTipoInput(""); }
                    }}
                  />
                  <button
                    className="btn-primary"
                    style={{ marginLeft: 0 }}
                    onClick={() => { addTipoProducao(novoTipoInput); setNovoTipoInput(""); }}
                  >
                    <Plus size={15} /> Adicionar
                  </button>
                </div>
              </div>
            ) : configSecaoAtiva === "tiposReceita" ? (
              <div className="config-panel">
                <button className="config-back" onClick={() => setConfigSecaoAtiva(null)}><ChevronLeft size={14} /> Voltar</button>
                <h3 className="config-section-title">Tipos de receita</h3>
                <p className="config-hint">Classificam de onde vem cada receita (prestação de serviço, deslocamento, reembolso etc.), separado do tipo de produção. Usado como filtro nos Relatórios. Renomear atualiza as receitas que já usam esse tipo.</p>
                <div className="config-tipo-list">
                  {tiposReceita.map((t) => (
                    <div className="config-tipo-item" key={t}>
                      {tipoReceitaEditando === t ? (
                        <>
                          <input
                            value={tipoReceitaEditValue}
                            autoFocus
                            onChange={(e) => setTipoReceitaEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") { renomearTipoReceita(t, tipoReceitaEditValue); setTipoReceitaEditando(null); }
                              if (e.key === "Escape") setTipoReceitaEditando(null);
                            }}
                          />
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { renomearTipoReceita(t, tipoReceitaEditValue); setTipoReceitaEditando(null); }}><CheckCircle size={13} /></button>
                            <button className="icon-btn" onClick={() => setTipoReceitaEditando(null)}><X size={13} /></button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span>{t}</span>
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { setTipoReceitaEditando(t); setTipoReceitaEditValue(t); }}><Pencil size={13} /></button>
                            <button className="icon-btn" onClick={() => removeTipoReceita(t)}><Trash2 size={13} /></button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  {tiposReceita.length === 0 && <div className="empty">Nenhum tipo cadastrado ainda.</div>}
                </div>
                <div className="config-add-row">
                  <input
                    value={novoTipoReceitaInput}
                    onChange={(e) => setNovoTipoReceitaInput(e.target.value)}
                    placeholder="Novo tipo de receita…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { addTipoReceita(novoTipoReceitaInput); setNovoTipoReceitaInput(""); }
                    }}
                  />
                  <button
                    className="btn-primary"
                    style={{ marginLeft: 0 }}
                    onClick={() => { addTipoReceita(novoTipoReceitaInput); setNovoTipoReceitaInput(""); }}
                  >
                    <Plus size={15} /> Adicionar
                  </button>
                </div>
              </div>
            ) : configSecaoAtiva === "categoriasDespesa" ? (
              <div className="config-panel">
                <button className="config-back" onClick={() => setConfigSecaoAtiva(null)}><ChevronLeft size={14} /> Voltar</button>
                <h3 className="config-section-title">Categorias de despesa</h3>
                <p className="config-hint">Usadas no cadastro de despesas e no resumo por categoria — separadas das categorias de receita. Renomear atualiza as despesas que já usam essa categoria.</p>
                <div className="config-tipo-list">
                  {tags.map((tg) => (
                    <div className="config-tipo-item" key={tg.id}>
                      {categoriaDespesaEditando === tg.id ? (
                        <>
                          <input
                            type="color"
                            value={tg.cor}
                            onChange={(e) => renameTag(tg.id, categoriaDespesaEditValue, e.target.value)}
                            style={{ width: 30, height: 30, flexShrink: 0, padding: 0, border: "none", background: "none" }}
                          />
                          <input
                            value={categoriaDespesaEditValue}
                            autoFocus
                            onChange={(e) => setCategoriaDespesaEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") { renameTag(tg.id, categoriaDespesaEditValue); setCategoriaDespesaEditando(null); }
                              if (e.key === "Escape") setCategoriaDespesaEditando(null);
                            }}
                          />
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { renameTag(tg.id, categoriaDespesaEditValue); setCategoriaDespesaEditando(null); }}><CheckCircle size={13} /></button>
                            <button className="icon-btn" onClick={() => setCategoriaDespesaEditando(null)}><X size={13} /></button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                            <span style={{ width: 10, height: 10, borderRadius: "50%", background: tg.cor, flexShrink: 0 }} />
                            {tg.nome}
                          </span>
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { setCategoriaDespesaEditando(tg.id); setCategoriaDespesaEditValue(tg.nome); }}><Pencil size={13} /></button>
                            <button className="icon-btn" onClick={() => deleteTag(tg.id)}><Trash2 size={13} /></button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  {tags.length === 0 && <div className="empty">Nenhuma categoria cadastrada ainda.</div>}
                </div>
                <div className="config-add-row">
                  <input
                    value={novaCategoriaDespesaInput}
                    onChange={(e) => setNovaCategoriaDespesaInput(e.target.value)}
                    placeholder="Nova categoria de despesa…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { createTag(novaCategoriaDespesaInput); setNovaCategoriaDespesaInput(""); }
                    }}
                  />
                  <button
                    className="btn-primary"
                    style={{ marginLeft: 0 }}
                    onClick={() => { createTag(novaCategoriaDespesaInput); setNovaCategoriaDespesaInput(""); }}
                  >
                    <Plus size={15} /> Adicionar
                  </button>
                </div>
              </div>
            ) : configSecaoAtiva === "categoriasEquip" ? (
              <div className="config-panel">
                <button className="config-back" onClick={() => setConfigSecaoAtiva(null)}><ChevronLeft size={14} /> Voltar</button>
                <h3 className="config-section-title">Categorias de equipamentos</h3>
                <p className="config-hint">Usadas no cadastro e no filtro da aba Equipamentos. Renomear atualiza os equipamentos já cadastrados nessa categoria.</p>
                <div className="config-tipo-list">
                  {categoriasEquipamento.map((c) => (
                    <div className="config-tipo-item" key={c}>
                      {categoriaEquipEditando === c ? (
                        <>
                          <input
                            value={categoriaEquipEditValue}
                            autoFocus
                            onChange={(e) => setCategoriaEquipEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") { renomearCategoriaEquipamento(c, categoriaEquipEditValue); setCategoriaEquipEditando(null); }
                              if (e.key === "Escape") setCategoriaEquipEditando(null);
                            }}
                          />
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { renomearCategoriaEquipamento(c, categoriaEquipEditValue); setCategoriaEquipEditando(null); }}><CheckCircle size={13} /></button>
                            <button className="icon-btn" onClick={() => setCategoriaEquipEditando(null)}><X size={13} /></button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span>{c}</span>
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { setCategoriaEquipEditando(c); setCategoriaEquipEditValue(c); }}><Pencil size={13} /></button>
                            <button className="icon-btn" onClick={() => removeCategoriaEquipamento(c)}><Trash2 size={13} /></button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  {categoriasEquipamento.length === 0 && <div className="empty">Nenhuma categoria cadastrada ainda.</div>}
                </div>
                <div className="config-add-row">
                  <input
                    value={novaCategoriaEquipInput}
                    onChange={(e) => setNovaCategoriaEquipInput(e.target.value)}
                    placeholder="Nova categoria de equipamento…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { addCategoriaEquipamento(novaCategoriaEquipInput); setNovaCategoriaEquipInput(""); }
                    }}
                  />
                  <button
                    className="btn-primary"
                    style={{ marginLeft: 0 }}
                    onClick={() => { addCategoriaEquipamento(novaCategoriaEquipInput); setNovaCategoriaEquipInput(""); }}
                  >
                    <Plus size={15} /> Adicionar
                  </button>
                </div>
              </div>
            ) : (
              <div className="config-panel">
                <button className="config-back" onClick={() => setConfigSecaoAtiva(null)}><ChevronLeft size={14} /> Voltar</button>
                <h3 className="config-section-title">Status de demandas</h3>
                <p className="config-hint">Usados no cadastro de Demandas. Renomear atualiza automaticamente as demandas que já usam esse status.</p>
                <div className="config-tipo-list">
                  {statusDemandas.map((s) => (
                    <div className="config-tipo-item" key={s.id}>
                      {statusDemandaEditando === s.id ? (
                        <>
                          <input
                            type="color"
                            value={s.cor}
                            onChange={(e) => renameStatusDemanda(s.id, statusDemandaEditValue, e.target.value)}
                            style={{ width: 30, height: 30, flexShrink: 0, padding: 0, border: "none", background: "none" }}
                          />
                          <input
                            value={statusDemandaEditValue}
                            autoFocus
                            onChange={(e) => setStatusDemandaEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") { renameStatusDemanda(s.id, statusDemandaEditValue); setStatusDemandaEditando(null); }
                              if (e.key === "Escape") setStatusDemandaEditando(null);
                            }}
                          />
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { renameStatusDemanda(s.id, statusDemandaEditValue); setStatusDemandaEditando(null); }}><CheckCircle size={13} /></button>
                            <button className="icon-btn" onClick={() => setStatusDemandaEditando(null)}><X size={13} /></button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                            <span style={{ width: 10, height: 10, borderRadius: "50%", background: s.cor, flexShrink: 0 }} />
                            {s.nome}
                          </span>
                          <div className="config-tipo-actions">
                            <button className="icon-btn" onClick={() => { setStatusDemandaEditando(s.id); setStatusDemandaEditValue(s.nome); }}><Pencil size={13} /></button>
                            <button className="icon-btn" onClick={() => deleteStatusDemanda(s.id)}><Trash2 size={13} /></button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  {statusDemandas.length === 0 && <div className="empty">Nenhum status cadastrado ainda.</div>}
                </div>
                <div className="config-add-row">
                  <input
                    value={novoStatusDemandaInput}
                    onChange={(e) => setNovoStatusDemandaInput(e.target.value)}
                    placeholder="Novo status de demanda…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { createStatusDemanda(novoStatusDemandaInput); setNovoStatusDemandaInput(""); }
                    }}
                  />
                  <button
                    className="btn-primary"
                    style={{ marginLeft: 0 }}
                    onClick={() => { createStatusDemanda(novoStatusDemandaInput); setNovoStatusDemandaInput(""); }}
                  >
                    <Plus size={15} /> Adicionar
                  </button>
                </div>
              </div>
            )
          ) : tab === "processos" ? (
            <>
              <div className="toolbar">
                {processosCategorias.map((cat) => (
                  <span
                    key={cat}
                    className={"tag-pill tag-pill-btn" + (processoFiltroCategoria === cat ? " selected" : "")}
                    style={{ "--tag-color": "#4FA8A0" }}
                  >
                    <span onClick={() => setProcessoFiltroCategoria(processoFiltroCategoria === cat ? "" : cat)} style={{ cursor: "pointer" }}>
                      {cat}
                    </span>
                    <X
                      size={11}
                      style={{ marginLeft: 6, cursor: "pointer", verticalAlign: "-1px" }}
                      onClick={() => removeProcessoCategoria(cat)}
                    />
                  </span>
                ))}
                <input
                  value={novaCategoriaProcessoInput}
                  onChange={(e) => setNovaCategoriaProcessoInput(e.target.value)}
                  placeholder="+ nova categoria"
                  style={{ maxWidth: 160 }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { addProcessoCategoria(novaCategoriaProcessoInput); setNovaCategoriaProcessoInput(""); }
                  }}
                />
                <button
                  className="btn-ghost"
                  onClick={() => { addProcessoCategoria(novaCategoriaProcessoInput); setNovaCategoriaProcessoInput(""); }}
                >
                  <Plus size={14} />
                </button>
                <button
                  className="btn-primary"
                  onClick={() =>
                    setProcessoForm({
                      id: "pr_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
                      categoria: processoFiltroCategoria || processosCategorias[0] || "",
                      titulo: "",
                      conteudoTexto: "",
                      arquivoPath: "",
                      arquivoNome: "",
                      observacoes: "",
                    })
                  }
                >
                  <Plus size={15} /> Novo documento
                </button>
              </div>

              {(() => {
                const filtrados = processoFiltroCategoria
                  ? processosDocumentos.filter((d) => d.categoria === processoFiltroCategoria)
                  : processosDocumentos;
                if (filtrados.length === 0) {
                  return <div className="empty">Nenhum documento cadastrado ainda.</div>;
                }
                return (
                  <div className="processos-grid">
                    {filtrados.map((doc) => (
                      <div className="processo-card" key={doc.id}>
                        <div className="processo-card-head">
                          {doc.categoria && (
                            <span className="tag-pill">
                              <span className="tag-dot" style={{ background: "var(--teal)" }} />
                              {doc.categoria}
                            </span>
                          )}
                          <div className="processo-card-actions">
                            <button className="icon-btn" title="Editar" onClick={() => setProcessoForm(doc)}>
                              <Pencil size={13} />
                            </button>
                            <button
                              className="icon-btn"
                              title="Excluir"
                              onClick={() => setConfirmDelete({ type: "processo", id: doc.id, label: doc.titulo, doc })}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                        <h4 className="processo-card-title">{doc.titulo || "(sem título)"}</h4>
                        {doc.conteudoTexto && (
                          <>
                            <p className="processo-card-text">{doc.conteudoTexto}</p>
                            <div className="processo-card-buttons">
                              <button className="btn-ghost" onClick={() => copiarTextoProcesso(doc)}>
                                <Copy size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Copiar
                              </button>
                              <button className="btn-ghost" onClick={() => baixarTextoProcesso(doc)}>
                                <Download size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Baixar .txt
                              </button>
                            </div>
                          </>
                        )}
                        {doc.arquivoPath && (
                          <>
                            {isImagemArquivo(doc.arquivoNome) && <ProcessoImagePreview doc={doc} cache={processoPreviewUrls} />}
                            <div className="processo-card-buttons">
                              <span className="mono" style={{ fontSize: 11 }}>{doc.arquivoNome}</span>
                              <button className="btn-ghost" onClick={() => baixarArquivoProcesso(doc)}>
                                <Download size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Baixar
                              </button>
                            </div>
                          </>
                        )}
                        {doc.observacoes && <p className="processo-card-obs">{doc.observacoes}</p>}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </>
          ) : tab === "propostas" ? (
            <iframe title="Gerador de Proposta" srcDoc={PROPOSTA_HTML} />
          ) : tab === "contratos" ? (
            <iframe title="Gerador de Contrato" srcDoc={CONTRATO_HTML} />
          ) : (
            <iframe title="Calculadora de Orçamento" srcDoc={CALCULADORA_HTML} />
          )}
        </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          <CheckCircle size={15} />
          <span>{toast}</span>
        </div>
      )}

      {demandForm && (
        <ModalDemanda
          form={demandForm}
          setForm={setDemandForm}
          existe={demands.some((d) => d.id === demandForm.id)}
          onSalvar={saveDemand}
          onExcluir={() => { setConfirmDelete({ type: "demand", id: demandForm.id, label: demandForm.projeto }); setDemandForm(null); }}
          onFechar={() => setDemandForm(null)}
          clientes={clients}
          tipos={tiposProducao}
          statusLista={statusDemandas}
          editores={equipeMembros.filter((m) => m.papel === "editor")}
          sugestoesEditor={[...new Set([...equipeMembros.filter((m) => m.papel === "editor").map((m) => m.nome), ...demands.map((d) => (d.editor || "").trim())].filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"))}
          temCortesNoBanco={temCortesNoBanco}
          temLink={temLinkPorVideo}
          novoItem={emptyVideoItem}
          retencaoDias={RETENCAO_DIAS}
          hoje={todayISO()}
        />
      )}

      {demandaAFinalizar && (
        <div className="overlay" onClick={() => setDemandaAFinalizar(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Finalizar demanda</h3>
            <p>
              "{demandaAFinalizar.projeto}" será marcada como <b>Finalizada</b>
              {videoProgress(demandaAFinalizar) ? ", junto com " + videoProgress(demandaAFinalizar).total + " entregas (vídeos e cortes)" : ""}.
              A data de aprovação fica a de hoje, se estiver vazia.
            </p>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setDemandaAFinalizar(null)}>Cancelar</button>
              <button className="btn-primary" style={{ marginLeft: 0 }} onClick={() => confirmarFinalizacao(demandaAFinalizar.id)}>Finalizar</button>
            </div>
          </div>
        </div>
      )}

      {clientViewInfo && (
        <div className="overlay" onClick={() => setClientViewInfo(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {clientViewInfo.nome || "(sem nome)"}
              <button className="icon-btn" onClick={() => setClientViewInfo(null)}><X size={15} /></button>
            </h3>
            <CamposCliente cliente={clientViewInfo} />
            {proposals.some((p) => p.clienteId === clientViewInfo.id) && (
              <div className="field">
                <label>Propostas</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {proposals.filter((p) => p.clienteId === clientViewInfo.id).map((p) => (
                    <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span>nº {p.numero || "—"} · {p.titulo} <span style={{ fontSize: 12, color: "var(--text-dim)" }}>· R$ {Number(p.valorTotal || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} · {p.status}</span></span>
                      {p.dados ? (
                        <button className="btn-ghost" style={{ padding: "4px 10px", fontSize: 12, flexShrink: 0 }} onClick={() => reabrirProposta(p)}>Abrir / PDF</button>
                      ) : (
                        <span style={{ fontSize: 11.5, color: "var(--text-dim)", flexShrink: 0 }} title="Salva antes de o painel guardar o texto completo">sem texto salvo</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {clientArquivos.length > 0 && (
              <div className="field">
                <label>Arquivos anexados</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {clientArquivos.map((a) => (
                    <div key={a.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span>{a.tipo === "contrato" ? "📄" : "📎"} {a.nome}</span>
                      <span style={{ display: "flex", gap: 4 }}>
                        <button className="icon-btn" title="Baixar" onClick={() => baixarArquivoCliente(a)}><Download size={15} /></button>
                        <button className="icon-btn" title="Remover" onClick={() => removerArquivoCliente(a)}><Trash2 size={15} /></button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <MateriaisCliente
              clienteId={clientViewInfo.id}
              materiais={materiais}
              erroCarga={colabErro}
              onSalvar={gravarColab(api.salvarMaterial)}
              onExcluir={gravarColab(api.excluirMaterial)}
            />
            <div className="field">
              <label>Agenda mensal</label>
              <button className="btn-ghost" style={{ width: "100%" }} onClick={() => setCronogramaAberto({ clienteId: clientViewInfo.id })}>
                <Calendar size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Postagens, gravações e reuniões ({agendaCliente.filter((i) => i.clienteId === clientViewInfo.id).length})
              </button>
            </div>
            <div className="field">
              <label>Notas de reunião</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {notasReuniao.filter((nt) => nt.clienteId === clientViewInfo.id).map((nt) => (
                  <div
                    key={nt.id}
                    style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, cursor: "pointer" }}
                    onClick={() => setNotaReuniaoForm(nt)}
                  >
                    <span><NotebookText size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />{nt.titulo || "Sem título"}{nt.autorNome ? <span style={{ fontSize: 12, color: "var(--text-dim)" }}> · {nt.autorNome}</span> : null}</span>
                    <span style={{ fontSize: 12, color: "var(--text-dim)", flexShrink: 0 }}>{fmtDate(nt.data)}</span>
                  </div>
                ))}
                {notasReuniao.filter((nt) => nt.clienteId === clientViewInfo.id).length === 0 && (
                  <span style={{ fontSize: 12.5, color: "var(--text-dim)" }}>Nenhuma nota registrada ainda.</span>
                )}
              </div>
              <button
                className="btn-ghost"
                style={{ width: "100%", marginTop: 8 }}
                onClick={() => setNotaReuniaoForm(emptyNotaReuniao(clientViewInfo.id))}
              >
                <Plus size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Nova nota de reunião
              </button>
            </div>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setClientViewInfo(null)}>Fechar</button>
              {clientViewInfo.driveLink && (
                <a className="btn-primary" style={{ marginLeft: 0 }} href={clientViewInfo.driveLink} target="_blank" rel="noreferrer">
                  <ExternalLink size={15} /> Abrir Drive do cliente
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {propostaModal && proposals.find((p) => p.id === propostaModal.id) && (() => {
        const prop = proposals.find((p) => p.id === propostaModal.id);
        const comum = { proposta: prop, demandas: demands, transacoes, onFechar: () => setPropostaModal(null) };
        if (propostaModal.tipo === "adiar") return <AdiarFollowUp proposta={prop} hoje={todayISO()} disponivel={prop.retornoPrevisto !== undefined} onConfirmar={(data) => adiarFollowUp(prop, data)} onFechar={() => setPropostaModal(null)} />;
        if (propostaModal.tipo === "aprovar") return <AprovarProposta {...comum} comPagamento={temColunasProposta} onConfirmar={(o) => aprovarProposta(prop, o)} />;
        if (propostaModal.tipo === "recusar") return <RecusarProposta {...comum} onConfirmar={(apagar) => recusarProposta(prop, apagar)} />;
        return (
          <EditarProposta
            proposta={prop}
            clientes={clients}
            tipos={tiposProducao}
            onSalvar={salvarDadosProposta}
            onFechar={() => setPropostaModal(null)}
          />
        );
      })()}

      {cronogramaAberto && (
        <Janela
          titulo={cronogramaAberto.clienteId ? "Agenda · " + clientName(cronogramaAberto.clienteId) : "Agenda dos clientes"}
          larga
          onFechar={() => setCronogramaAberto(null)}
        >
          <Calendario
            itens={agendaCliente}
            entregas={entregasNaAgenda}
            onAbrirEntrega={(id) => { const d = demands.find((x) => x.id === id); if (d) { setCronogramaAberto(null); setDemandForm(d); } }}
            clientes={cronogramaAberto.clienteId ? clients.filter((c) => c.id === cronogramaAberto.clienteId) : clientesAtivos}
            clienteId={cronogramaAberto.clienteId || undefined}
            podeEditar
            onSalvar={gravarColab(api.salvarAgenda)}
            onExcluir={gravarColab(api.excluirAgenda)}
          />
        </Janela>
      )}

      {clientForm && (
        <div className="overlay" onClick={() => setClientForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {clients.some((c) => c.id === clientForm.id) ? "Editar cliente" : "Novo cliente"}
              <X size={18} style={{ cursor: "pointer" }} onClick={() => setClientForm(null)} />
            </h3>
            <div className="field">
              <label>Nome / Empresa</label>
              <input value={clientForm.nome} onChange={(e) => setClientForm({ ...clientForm, nome: e.target.value })} />
            </div>
            <div className="field">
              <label>Tipo</label>
              <select value={clientForm.tipo} onChange={(e) => setClientForm({ ...clientForm, tipo: e.target.value })}>
                <option>Recorrente</option>
                <option>Pontual</option>
              </select>
            </div>
            <div className="field">
              <label>Pessoa de contato</label>
              <input value={clientForm.contatoNome} onChange={(e) => setClientForm({ ...clientForm, contatoNome: e.target.value })} />
            </div>
            <div className="grid2">
              <div className="field">
                <label>E-mail</label>
                <input value={clientForm.email} onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })} />
              </div>
              <div className="field">
                <label>Telefone</label>
                <input value={clientForm.telefone} onChange={(e) => setClientForm({ ...clientForm, telefone: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>Outros contatos (opcional — quando há mais de um responsável)</label>
              {(clientForm.contatos || []).map((c, idx) => (
                <div key={idx} className="video-item-row">
                  <input
                    placeholder="Nome"
                    value={c.nome}
                    onChange={(e) => {
                      const contatos = clientForm.contatos.map((x, i) => (i === idx ? { ...x, nome: e.target.value } : x));
                      setClientForm({ ...clientForm, contatos });
                    }}
                  />
                  <input
                    placeholder="Telefone"
                    value={c.telefone}
                    onChange={(e) => {
                      const contatos = clientForm.contatos.map((x, i) => (i === idx ? { ...x, telefone: e.target.value } : x));
                      setClientForm({ ...clientForm, contatos });
                    }}
                  />
                  <button className="icon-btn" onClick={() => setClientForm({ ...clientForm, contatos: clientForm.contatos.filter((_, i) => i !== idx) })}><X size={13} /></button>
                </div>
              ))}
              <button
                className="btn-ghost"
                style={{ width: "100%", marginTop: 4 }}
                onClick={() => setClientForm({ ...clientForm, contatos: [...(clientForm.contatos || []), { nome: "", telefone: "" }] })}
              >
                <Plus size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Adicionar contato
              </button>
            </div>
            <div className="field">
              <label>Link do Google Drive (arquivos do cliente)</label>
              <input value={clientForm.driveLink} onChange={(e) => setClientForm({ ...clientForm, driveLink: e.target.value })} placeholder="https://drive.google.com/…" />
            </div>
            <div className="field">
              <label>Imagem de capa (usada na visualização em grade)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleCapaClienteUpload(e.target.files?.[0] || null)}
              />
              {capaUploading && <div className="lock-note" style={{ marginTop: 8 }}>Enviando imagem…</div>}
              {clientForm.capaUrl && !capaUploading && (
                <div className="capa-preview" style={{ backgroundImage: `url(${clientForm.capaUrl})` }} />
              )}
            </div>
            <details className="lock-note" style={{ margin: "12px 0" }}>
              <summary style={{ cursor: "pointer", color: "var(--text-dim)", fontSize: 12.5 }}>Dados de empresa (opcional, usado nas propostas)</summary>
              <div style={{ marginTop: 10 }}>
                <div className="field">
                  <label>Razão social</label>
                  <input value={clientForm.razaoSocial} onChange={(e) => setClientForm({ ...clientForm, razaoSocial: e.target.value })} />
                </div>
                <div className="grid2">
                  <div className="field">
                    <label>CNPJ</label>
                    <input value={clientForm.cnpj} onChange={(e) => setClientForm({ ...clientForm, cnpj: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>CEP</label>
                    <input value={clientForm.cep} onChange={(e) => setClientForm({ ...clientForm, cep: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>Endereço</label>
                  <input value={clientForm.endereco} onChange={(e) => setClientForm({ ...clientForm, endereco: e.target.value })} />
                </div>
                <div className="grid2">
                  <div className="field">
                    <label>Bairro</label>
                    <input value={clientForm.bairro} onChange={(e) => setClientForm({ ...clientForm, bairro: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Município / UF</label>
                    <input value={clientForm.municipio} onChange={(e) => setClientForm({ ...clientForm, municipio: e.target.value })} placeholder="Cidade, UF" />
                  </div>
                </div>
              </div>
            </details>
            <div className="field">
              <label>Observações</label>
              <textarea value={clientForm.observacoes} onChange={(e) => setClientForm({ ...clientForm, observacoes: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setClientForm(null)}>Cancelar</button>
              <button className="btn-primary" style={{ marginLeft: 0 }} onClick={() => saveClient(clientForm)}>Salvar</button>
            </div>
          </div>
        </div>
      )}

      {transacaoForm && (
        <div className="overlay" onClick={() => setTransacaoForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {transacoes.some((t) => t.id === transacaoForm.id) ? "Editar transação" : "Nova " + transacaoForm.tipo.toLowerCase()}
              <X size={18} style={{ cursor: "pointer" }} onClick={() => { setTransacaoForm(null); setParcelasInput(1); setDatasParcelas({}); setRepeticaoFreq("mensal"); }} />
            </h3>
            {(() => {
              const tipoSelect = (
                <div className="field">
                  <label>Tipo</label>
                  <select
                    value={transacaoForm.tipo}
                    onChange={(e) => {
                      const tipo = e.target.value;
                      setTransacaoForm({
                        ...transacaoForm,
                        tipo,
                        categoria: tipo === "Receita" ? "" : (tags[0]?.nome || ""),
                        tipoReceita: tipo === "Receita" ? (transacaoForm.tipoReceita || tiposReceita[0] || "") : transacaoForm.tipoReceita,
                      });
                    }}
                  >
                    <option>Receita</option>
                    <option>Despesa</option>
                  </select>
                </div>
              );
              return transacaoForm.tipo === "Despesa" ? (
                <div className="grid2">
                  {tipoSelect}
                  <div className="field">
                    <label>Categoria</label>
                    <select value={transacaoForm.categoria} onChange={(e) => setTransacaoForm({ ...transacaoForm, categoria: e.target.value })}>
                      {tags.map((tg) => <option key={tg.nome} value={tg.nome}>{tg.nome}</option>)}
                    </select>
                  </div>
                </div>
              ) : (
                tipoSelect
              );
            })()}
            {transacaoForm.tipo === "Receita" && (
              <div className="field">
                <label>Tipo de receita</label>
                <select value={transacaoForm.tipoReceita} onChange={(e) => setTransacaoForm({ ...transacaoForm, tipoReceita: e.target.value })}>
                  {tiposReceita.map((tr) => (
                    <option key={tr} value={tr}>{tr}</option>
                  ))}
                </select>
              </div>
            )}
            {temColunasProposta && transacaoForm.tipo === "Receita" && transacaoForm.tipoReceita !== TIPO_RECEITA_RETIRADA_RESERVA && (
              <div className="field">
                <label>Forma de pagamento</label>
                <select
                  value={transacaoForm.formaPagamento || ""}
                  onChange={(e) => {
                    const forma = e.target.value;
                    setTransacaoForm({ ...transacaoForm, formaPagamento: forma, ...(forma === "Dinheiro" && { notaEmitida: false, dataNotaEmitida: "" }) });
                  }}
                >
                  <option value="">Não informada</option>
                  {FORMAS_PAGAMENTO.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                {ehEmDinheiro(transacaoForm) && (
                  <div className="lock-note">
                    <Archive size={12} />
                    Recebimento em dinheiro: não tem nota e não entra no imposto.
                  </div>
                )}
              </div>
            )}
            {transacaoForm.tipo === "Receita" && transacaoForm.tipoReceita !== TIPO_RECEITA_RETIRADA_RESERVA && !ehEmDinheiro(transacaoForm) && (
              <div className="field">
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={!!transacaoForm.notaEmitida}
                    onChange={(e) =>
                      setTransacaoForm({
                        ...transacaoForm,
                        notaEmitida: e.target.checked,
                        dataNotaEmitida: e.target.checked ? transacaoForm.dataNotaEmitida || todayISO() : "",
                      })
                    }
                  />
                  Nota emitida
                </label>
                {transacaoForm.notaEmitida && (
                  <>
                    <label>Nota emitida em</label>
                    <input type="date" value={transacaoForm.dataNotaEmitida} onChange={(e) => setTransacaoForm({ ...transacaoForm, dataNotaEmitida: e.target.value })} />
                    {transacaoForm.dataNotaEmitida && (
                      <div className="lock-note">
                        <Archive size={12} />
                        Entra no faturamento de {mesLabel(mesRef(transacaoForm.dataNotaEmitida))}; o imposto vence em {fmtDate(vencimentoTributosDoMes(mesRef(transacaoForm.dataNotaEmitida)))}.
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            <div className="field">
              <label>Descrição</label>
              <input value={transacaoForm.descricao} onChange={(e) => setTransacaoForm({ ...transacaoForm, descricao: e.target.value })} placeholder="Ex: Produção Coprel Julho" />
            </div>
            <div className="grid2">
              <div className="field">
                <label>Valor (R$){transacaoForm.parcelaGrupoId ? "" : parcelasInput > 1 ? " — " + FREQUENCIA_LABEL[transacaoForm.tipo === "Despesa" ? repeticaoFreq : "mensal"] : ""}</label>
                <input type="number" min="0" step="0.01" value={transacaoForm.valor} onChange={(e) => setTransacaoForm({ ...transacaoForm, valor: e.target.value })} />
              </div>
              <div className="field">
                <label>Vencimento{parcelasInput > 1 ? " (1ª parcela)" : ""}</label>
                <input type="date" value={transacaoForm.data} onChange={(e) => setTransacaoForm({ ...transacaoForm, data: e.target.value })} />
              </div>
            </div>
            {transacaoForm.tipo === "Despesa" && (
              <div className="field">
                <label>Natureza</label>
                <select value={transacaoForm.natureza || "Variável"} onChange={(e) => setTransacaoForm({ ...transacaoForm, natureza: e.target.value })}>
                  {NATUREZA_DESPESA.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            )}
            {!transacoes.some((t) => t.id === transacaoForm.id) && !transacaoForm.parcelaGrupoId && transacaoForm.tipo === "Despesa" && (
              <div className="field">
                <label>Repetição (opcional)</label>
                <div className="grid2">
                  <select value={repeticaoFreq} onChange={(e) => setRepeticaoFreq(e.target.value)}>
                    <option value="mensal">Mensalmente</option>
                    <option value="semanal">Semanalmente</option>
                    <option value="semestral">Semestralmente</option>
                    <option value="anual">Anualmente</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    max="48"
                    placeholder="Quantidade de repetições"
                    value={parcelasInput}
                    onChange={(e) => setParcelasInput(Math.max(1, parseInt(e.target.value) || 1))}
                  />
                </div>
                {parcelasInput > 1 && (
                  <div className="lock-note">
                    <Archive size={12} />
                    Serão criadas {parcelasInput} transações ({FREQUENCIA_LABEL[repeticaoFreq]}) de R$ {(parseFloat(transacaoForm.valor) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} cada (total R$ {((parseFloat(transacaoForm.valor) || 0) * parcelasInput).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}), a partir do vencimento acima.
                  </div>
                )}
              </div>
            )}
            {!transacoes.some((t) => t.id === transacaoForm.id) && !transacaoForm.parcelaGrupoId && transacaoForm.tipo === "Receita" && (
              <div className="field">
                <label>Parcelar em quantas vezes? (opcional — para compras parceladas)</label>
                <input
                  type="number"
                  min="1"
                  max="48"
                  value={parcelasInput}
                  onChange={(e) => setParcelasInput(Math.max(1, parseInt(e.target.value) || 1))}
                />
                {parcelasInput > 1 && (
                  <div className="lock-note">
                    <Archive size={12} />
                    Serão criadas {parcelasInput} transações mensais de R$ {(parseFloat(transacaoForm.valor) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} cada (total R$ {((parseFloat(transacaoForm.valor) || 0) * parcelasInput).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}), a partir do vencimento acima.
                  </div>
                )}
                {parcelasInput > 1 && transacaoForm.data && (
                  <div className="parcelas-datas">
                    <label>Data de pagamento de cada parcela</label>
                    <div className="parcelas-datas-grade">
                      {Array.from({ length: parcelasInput - 1 }, (_, k) => k + 1).map((i) => (
                        <div className="parcela-data" key={i}>
                          <span>{i + 1}ª parcela</span>
                          <input
                            type="date"
                            value={datasParcelas[i] || addPeriodoToDate(transacaoForm.data, i, "mensal")}
                            onChange={(e) => setDatasParcelas({ ...datasParcelas, [i]: e.target.value })}
                          />
                        </div>
                      ))}
                    </div>
                    <p className="config-hint">A 1ª parcela usa o vencimento acima. As outras começam mês a mês e você pode mudar a data de qualquer uma.</p>
                  </div>
                )}
              </div>
            )}
            <div className="grid2">
              <div className="field">
                <label>Status</label>
                <select value={transacaoForm.statusPagamento} onChange={(e) => setTransacaoForm({ ...transacaoForm, statusPagamento: e.target.value })}>
                  {STATUS_PAGAMENTO.map((s) => (
                    <option key={s} value={s}>{s === "Pago" && transacaoForm.tipo === "Receita" ? "Recebido" : s}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Cliente (opcional)</label>
                <select value={transacaoForm.clienteId} onChange={(e) => setTransacaoForm({ ...transacaoForm, clienteId: e.target.value })}>
                  <option value="">Selecionar…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label>Demanda vinculada (opcional)</label>
              <select value={transacaoForm.demandaId} onChange={(e) => setTransacaoForm({ ...transacaoForm, demandaId: e.target.value })}>
                <option value="">Nenhuma</option>
                {demands.map((d) => (
                  <option key={d.id} value={d.id}>{d.projeto}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Observações</label>
              <textarea value={transacaoForm.observacoes} onChange={(e) => setTransacaoForm({ ...transacaoForm, observacoes: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => { setTransacaoForm(null); setParcelasInput(1); setDatasParcelas({}); setRepeticaoFreq("mensal"); }}>Cancelar</button>
              <button
                className="btn-primary"
                style={{ marginLeft: 0 }}
                onClick={() => saveTransacao({ ...transacaoForm, valor: transacaoForm.valor || "0" }, parcelasInput, transacaoForm.tipo === "Despesa" ? repeticaoFreq : "mensal", transacaoForm.tipo === "Receita" ? datasParcelas : null)}
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {equipamentoForm && (
        <div className="overlay" onClick={() => setEquipamentoForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {equipamentos.some((e) => e.id === equipamentoForm.id) ? "Editar equipamento" : "Novo equipamento"}
              <button className="icon-btn" onClick={() => setEquipamentoForm(null)}><X size={15} /></button>
            </h3>
            <div className="field">
              <label>Nome do equipamento</label>
              <input
                type="text"
                placeholder="Ex: Câmera Sony A7III"
                value={equipamentoForm.nome}
                onChange={(e) => setEquipamentoForm({ ...equipamentoForm, nome: e.target.value })}
              />
            </div>
            <div className="grid2">
              <div className="field">
                <label>Categoria</label>
                <select value={equipamentoForm.categoria} onChange={(e) => setEquipamentoForm({ ...equipamentoForm, categoria: e.target.value })}>
                  {categoriasEquipamento.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Status</label>
                <select value={equipamentoForm.status} onChange={(e) => setEquipamentoForm({ ...equipamentoForm, status: e.target.value })}>
                  {STATUS_EQUIP.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="grid2">
              <div className="field">
                <label>Responsável / com quem está</label>
                <input type="text" placeholder="Ex: Vítor" value={equipamentoForm.responsavel} onChange={(e) => setEquipamentoForm({ ...equipamentoForm, responsavel: e.target.value })} />
              </div>
              <div className="field">
                <label>Local (quando disponível)</label>
                <input type="text" placeholder="Ex: Armário 2, prateleira B" value={equipamentoForm.local} onChange={(e) => setEquipamentoForm({ ...equipamentoForm, local: e.target.value })} />
              </div>
            </div>
            <div className="grid2">
              <div className="field">
                <label>Número de série</label>
                <input type="text" value={equipamentoForm.numeroSerie} onChange={(e) => setEquipamentoForm({ ...equipamentoForm, numeroSerie: e.target.value })} />
              </div>
              <div className="field">
                <label>Quantidade</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={equipamentoForm.quantidade}
                  onChange={(e) => setEquipamentoForm({ ...equipamentoForm, quantidade: Math.max(1, parseInt(e.target.value) || 1) })}
                />
              </div>
            </div>
            <div className="grid2">
              <div className="field">
                <label>Valor de compra (R$) — por unidade</label>
                <input type="number" step="0.01" value={equipamentoForm.valorCompra} onChange={(e) => setEquipamentoForm({ ...equipamentoForm, valorCompra: e.target.value })} />
              </div>
              <div className="field">
                <label>Data de compra</label>
                <input type="date" value={equipamentoForm.dataCompra} onChange={(e) => setEquipamentoForm({ ...equipamentoForm, dataCompra: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>Observações</label>
              <textarea value={equipamentoForm.observacoes} onChange={(e) => setEquipamentoForm({ ...equipamentoForm, observacoes: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setEquipamentoForm(null)}>Cancelar</button>
              <button className="btn-primary" style={{ marginLeft: 0 }} onClick={() => saveEquipamento(equipamentoForm)}>Salvar</button>
            </div>
          </div>
        </div>
      )}

      {processoForm && (
        <div className="overlay" onClick={() => { setProcessoForm(null); setProcessoNovoArquivo(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {processosDocumentos.some((d) => d.id === processoForm.id) ? "Editar documento" : "Novo documento"}
              <button className="icon-btn" onClick={() => { setProcessoForm(null); setProcessoNovoArquivo(null); }}><X size={15} /></button>
            </h3>
            <div className="field">
              <label>Título</label>
              <input
                type="text"
                placeholder="Ex: Mensagem de boas-vindas"
                value={processoForm.titulo}
                onChange={(e) => setProcessoForm({ ...processoForm, titulo: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Categoria</label>
              <select value={processoForm.categoria} onChange={(e) => setProcessoForm({ ...processoForm, categoria: e.target.value })}>
                <option value="">Sem categoria</option>
                {processosCategorias.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Conteúdo em texto (opcional — para mensagens e termos)</label>
              <textarea
                rows={5}
                placeholder="Ex: Olá! Segue nossa proposta..."
                value={processoForm.conteudoTexto}
                onChange={(e) => setProcessoForm({ ...processoForm, conteudoTexto: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Arquivo (opcional — imagem, PDF, etc.)</label>
              {processoForm.arquivoNome && !processoNovoArquivo && (
                <div className="lock-note" style={{ marginBottom: 8 }}>
                  <FileText size={12} />
                  Arquivo atual: {processoForm.arquivoNome}
                </div>
              )}
              <input
                type="file"
                ref={processoFileInputRef}
                onChange={(e) => setProcessoNovoArquivo(e.target.files?.[0] || null)}
              />
            </div>
            <div className="field">
              <label>Observações</label>
              <textarea value={processoForm.observacoes} onChange={(e) => setProcessoForm({ ...processoForm, observacoes: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => { setProcessoForm(null); setProcessoNovoArquivo(null); }}>Cancelar</button>
              <button className="btn-primary" style={{ marginLeft: 0 }} onClick={() => saveProcessoDocumento(processoForm, processoNovoArquivo)}>Salvar</button>
            </div>
          </div>
        </div>
      )}

      {retiradaReservaForm && (
        <div className="overlay" onClick={() => setRetiradaReservaForm(null)}>
          <div className="modal" style={{ width: 380 }} onClick={(e) => e.stopPropagation()}>
            <h3>Retirar da poupança</h3>
            <p style={{ fontSize: 13.5, color: "var(--text-dim)", marginTop: -4 }}>
              Reserva disponível: R$ {reservaAcumulada.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <div className="field">
              <label>Valor (R$)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                autoFocus
                value={retiradaReservaForm.valor}
                onChange={(e) => setRetiradaReservaForm({ ...retiradaReservaForm, valor: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Data</label>
              <input
                type="date"
                value={retiradaReservaForm.data}
                onChange={(e) => setRetiradaReservaForm({ ...retiradaReservaForm, data: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Descrição (opcional)</label>
              <input
                value={retiradaReservaForm.descricao}
                onChange={(e) => setRetiradaReservaForm({ ...retiradaReservaForm, descricao: e.target.value })}
                placeholder="Ex: Retirada pra equipamento novo"
              />
            </div>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setRetiradaReservaForm(null)}>Cancelar</button>
              <button className="btn-primary" style={{ marginLeft: 0 }} onClick={retirarDaReserva}>Retirar</button>
            </div>
          </div>
        </div>
      )}

      {notaReuniaoForm && (
        <div className="overlay" onClick={() => setNotaReuniaoForm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {notasReuniao.some((n2) => n2.id === notaReuniaoForm.id) ? "Editar nota" : "Nova nota de reunião"}
              <X size={18} style={{ cursor: "pointer" }} onClick={() => setNotaReuniaoForm(null)} />
            </h3>
            <div className="field">
              <label>Cliente</label>
              <select
                value={notaReuniaoForm.clienteId}
                onChange={(e) => setNotaReuniaoForm({ ...notaReuniaoForm, clienteId: e.target.value })}
              >
                <option value="" disabled>Selecione o cliente…</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div className="grid2">
              <div className="field">
                <label>Título</label>
                <input
                  value={notaReuniaoForm.titulo}
                  onChange={(e) => setNotaReuniaoForm({ ...notaReuniaoForm, titulo: e.target.value })}
                  placeholder="Ex: Reunião de brief"
                />
              </div>
              <div className="field">
                <label>Data</label>
                <input type="date" value={notaReuniaoForm.data} onChange={(e) => setNotaReuniaoForm({ ...notaReuniaoForm, data: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>Anotações / combinados</label>
              <textarea
                rows={8}
                value={notaReuniaoForm.conteudo}
                onChange={(e) => setNotaReuniaoForm({ ...notaReuniaoForm, conteudo: e.target.value })}
                placeholder="O que foi combinado, referências enviadas, preferências do cliente…"
              />
            </div>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setNotaReuniaoForm(null)}>Cancelar</button>
              <button className="btn-primary" style={{ marginLeft: 0 }} disabled={!notaReuniaoForm.clienteId} onClick={() => saveNotaReuniao(notaReuniaoForm)}>Salvar</button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal" style={{ width: 380 }} onClick={(e) => e.stopPropagation()}>
            <h3>Excluir registro <AlertTriangle size={18} color="var(--red)" /></h3>
            <p style={{ fontSize: 13.5, color: "var(--text-dim)" }}>
              Tem certeza que quer excluir "{confirmDelete.label || "sem nome"}"? Essa ação não pode ser desfeita.
            </p>
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setConfirmDelete(null)}>Cancelar</button>
              {confirmDelete.type === "transacao" && confirmDelete.parcelaGrupoId && (
                <button
                  className="btn-danger"
                  onClick={() => removeTransacao(confirmDelete.id, true)}
                >
                  Excluir todas as parcelas
                </button>
              )}
              <button
                className="btn-danger"
                onClick={() => {
                  if (confirmDelete.type === "demand") removeDemand(confirmDelete.id);
                  else if (confirmDelete.type === "transacao") removeTransacao(confirmDelete.id, false);
                  else if (confirmDelete.type === "equipamento") removeEquipamento(confirmDelete.id);
                  else if (confirmDelete.type === "processo") removeProcessoDocumento(confirmDelete.doc);
                  else if (confirmDelete.type === "proposta") removeProposal(confirmDelete.id);
                  else if (confirmDelete.type === "notaReuniao") removeNotaReuniao(confirmDelete.id);
                  else removeClient(confirmDelete.id);
                }}
              >
                {confirmDelete.type === "transacao" && confirmDelete.parcelaGrupoId ? "Excluir só esta" : "Excluir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
