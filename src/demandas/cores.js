// Cores das pílulas de status. Os status conhecidos usam os tokens do redesign;
// um status criado pelo usuário usa a cor configurada nele.
const TOKENS = {
  "Não iniciada": { bg: "#2A2D34", fg: "#B4BAC4", dot: "#6B7280", barra: "#3A3E47", ordem: 6 },
  "Em andamento": { bg: "rgba(59,130,246,.16)", fg: "#93C5FD", dot: "#60A5FA", barra: "#60A5FA", ordem: 3 },
  "Alteração solicitada": { bg: "rgba(248,113,113,.16)", fg: "#FCA5A5", dot: "#F87171", barra: "#F87171", ordem: 4 },
  "Aguardando aprovação": { bg: "rgba(245,158,11,.16)", fg: "#FCD34D", dot: "#F59E0B", barra: "#F59E0B", ordem: 2 },
  "Aprovado": { bg: "rgba(45,212,191,.16)", fg: "#5EEAD4", dot: "#2DD4BF", barra: "#2DD4BF", ordem: 1 },
  "Finalizada": { bg: "rgba(34,197,94,.16)", fg: "#86EFAC", dot: "#22C55E", barra: "#22C55E", ordem: 0 },
  "Standby": { bg: "rgba(167,139,250,.16)", fg: "#C4B5FD", dot: "#A78BFA", barra: "#A78BFA", ordem: 5 },
};
TOKENS["Não iniciado"] = TOKENS["Não iniciada"];

export function corDoStatus(nome, lista = []) {
  if (TOKENS[nome]) return TOKENS[nome];
  const cor = lista.find((s) => s.nome === nome)?.cor || "#8a8f98";
  return { bg: `color-mix(in srgb, ${cor} 18%, transparent)`, fg: cor, dot: cor, barra: cor, ordem: 4 };
}

export const estiloStatus = (nome, lista) => {
  const c = corDoStatus(nome, lista);
  return { "--bg": c.bg, "--fg": c.fg, "--dot": c.dot };
};

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export function prazoCurto(iso) {
  if (!iso) return "sem prazo";
  const [a, m, d] = iso.split("-");
  const ano = Number(a) === new Date().getFullYear() ? "" : " " + a.slice(2);
  return Number(d) + " " + MESES[Number(m) - 1] + ano;
}
