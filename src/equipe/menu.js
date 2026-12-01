// Menu lateral, igual para o dono e para a equipe.
// "equipe" lista os papéis que já têm a área liberada. Para liberar uma nova área,
// além de incluir o papel aqui, os dados dela precisam sair pela função painel_equipe().
import { Home, Users, FileText, Film, LayoutGrid, CalendarDays, MessageCircle, DollarSign, TrendingUp, Wrench, Calculator, FileSignature, Camera, Settings } from "lucide-react";

const TODOS = ["editor", "social"];

export const MENU = [
  { id: "inicio", nome: "Início", Icone: Home, equipe: TODOS },
  { id: "clientes", nome: "Clientes", Icone: Users, equipe: TODOS },
  { id: "propostas-lista", nome: "Propostas", Icone: FileText },
  { id: "demandas", nome: "Demandas", Icone: Film, equipe: TODOS },
  { id: "cronograma", nome: "Agenda", Icone: CalendarDays, equipe: TODOS },
  { id: "recados", nome: "Recados", Icone: MessageCircle, equipe: TODOS },
  { id: "kanban", nome: "Kanban semanal", Icone: LayoutGrid },
  { id: "financeiro", nome: "Financeiro", Icone: DollarSign },
  { id: "metas", nome: "Metas e relatórios", Icone: TrendingUp, abas: ["relatorios"] },
  { divisor: "ajustes" },
  { id: "ferramentas", nome: "Ferramentas", Icone: Wrench, abas: ["propostas", "contratos", "calculadora", "processos", "equipamentos"] },
  { id: "config", nome: "Configurações", Icone: Settings },
];

// Telas que abrem pelo painel "Ferramentas".
export const FERRAMENTAS = [
  { id: "propostas", nome: "Gerador de Propostas", resumo: "Montar uma proposta e baixar o PDF", Icone: FileText },
  { id: "contratos", nome: "Gerador de Contratos", resumo: "Montar e reabrir contratos", Icone: FileSignature },
  { id: "calculadora", nome: "Calculadora", resumo: "Calcular o valor de um trabalho", Icone: Calculator },
  { id: "processos", nome: "Processos internos", resumo: "Mensagens, documentos e treinamentos", Icone: Wrench },
  { id: "equipamentos", nome: "Equipamentos", resumo: "Inventário e situação de cada item", Icone: Camera },
];
