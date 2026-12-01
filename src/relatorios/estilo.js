// Estilo da tela Relatórios. Cores das séries validadas para fundo escuro:
// azul = concluídas / barras de volume, âmbar = em aberto.
export const CSS_RELATORIOS = `
  .rl { --rl-azul: #3987e5; --rl-ambar: #c98500; --rl-linha: rgba(255,255,255,0.08); display: flex; flex-direction: column; gap: 16px; container-type: inline-size; color-scheme: dark; }
  .rl h3 { font-family: 'Bebas Neue', sans-serif; font-weight: 400; font-size: 20px; letter-spacing: 0.5px; margin: 0 0 12px; }
  .rl-num { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .rl-num em, .rl-atraso { font-style: normal; }
  .rl-num em { color: var(--text-dim); font-size: 11.5px; margin-left: 4px; }
  .rl-num em.rl-atraso, .rl-atraso { color: #ff9c93; }
  .rl-vazio { color: var(--text-dim); font-size: 13px; margin: 0; }
  .rl-nota { color: var(--text-dim); font-size: 12px; line-height: 1.5; margin: 12px 0 0; }

  .rl-filtros { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .rl-segmentos { display: inline-flex; gap: 2px; padding: 3px; border-radius: 10px; background: rgba(255,255,255,0.04); border: 1px solid var(--rl-linha); }
  .rl-segmentos button { background: none; border: none; color: var(--text-dim); font: 600 12.5px 'Inter', sans-serif; padding: 6px 13px; border-radius: 8px; cursor: pointer; }
  .rl-segmentos button.ativo { background: rgba(255,255,255,0.12); color: var(--text); }
  .rl-navega { display: flex; align-items: center; gap: 8px; }
  .rl-navega b { font-size: 13.5px; min-width: 64px; text-align: center; }
  .rl-navega button { display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 30px; background: rgba(255,255,255,0.04); border: 1px solid var(--rl-linha); border-radius: 8px; color: var(--text); cursor: pointer; font: 600 12px 'Inter', sans-serif; }
  .rl-navega .rl-hoje { padding: 0 10px; }
  .rl-filtros select { margin-left: auto; background: var(--surface); border: 1px solid var(--border); color: var(--text); border-radius: 9px; padding: 7px 10px; font: 13px 'Inter', sans-serif; }

  .rl-numeros { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
  .rl-numero { background: rgba(255,255,255,0.035); border: 1px solid var(--rl-linha); border-radius: 14px; padding: 14px 16px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .rl-numero b { font-size: 26px; font-weight: 700; line-height: 1.15; }
  .rl-numero span { font-size: 12.5px; font-weight: 600; }
  .rl-numero small { font-size: 11.5px; color: var(--text-dim); line-height: 1.4; }

  .rl-cartao { background: rgba(255,255,255,0.035); border: 1px solid var(--rl-linha); border-radius: 16px; padding: 18px 20px; min-width: 0; }
  .rl-destaque { margin: -4px 0 12px; font-size: 13.5px; line-height: 1.5; }
  .rl-rolagem { overflow-x: auto; }
  .rl table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .rl th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-dim); font-weight: 600; padding: 0 8px 8px; border-bottom: 1px solid var(--rl-linha); white-space: nowrap; }
  .rl th.r, .rl td.r { text-align: right; }
  .rl th button { background: none; border: none; padding: 0; color: inherit; font: inherit; text-transform: inherit; letter-spacing: inherit; cursor: pointer; }
  .rl th button:hover, .rl th button.ativo { color: var(--text); }
  .rl td { padding: 8px; border-bottom: 1px solid var(--rl-linha); background: none; vertical-align: middle; }
  .rl tr.aberta td { background: rgba(255,255,255,0.03); border-bottom-color: transparent; }
  .rl-cliente { display: inline-flex; align-items: center; gap: 6px; background: none; border: none; padding: 0; color: var(--text); font: 600 13px 'Inter', sans-serif; text-align: left; cursor: pointer; }
  .rl-cliente svg { flex-shrink: 0; color: var(--text-dim); transform: rotate(-90deg); transition: transform 0.15s; }
  .rl-cliente[aria-expanded="true"] svg { transform: none; }
  .rl-celula-barra { min-width: 170px; width: 26%; }
  .rl-celula-barra .rl-trilho { display: inline-block; vertical-align: middle; width: calc(100% - 78px); }
  .rl-celula-barra .rl-num { display: inline-block; width: 70px; margin-left: 8px; text-align: right; vertical-align: middle; }
  .rl-trilho { height: 10px; border-radius: 0 4px 4px 0; background: rgba(255,255,255,0.05); }
  .rl-trilho i { display: block; height: 100%; min-width: 2px; border-radius: 0 4px 4px 0; background: var(--rl-azul); }
  .rl-var { font-size: 12px; color: var(--text-dim); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .rl-var.sobe { color: #7fdcbe; }
  .rl-var.desce { color: #ff9c93; }
  .rl-var.novo { color: var(--text); }
  .rl tr.rl-detalhe td { background: rgba(255,255,255,0.03); padding: 0 8px 12px 28px; }
  .rl-detalhe p { margin: 0 0 8px; font-size: 12px; color: var(--text-dim); }
  .rl-detalhe ul { list-style: none; margin: 0; padding: 0; }
  .rl-detalhe li { display: grid; grid-template-columns: minmax(0, 1fr) 170px 120px 110px; gap: 12px; align-items: center; padding: 6px 0; border-top: 1px solid var(--rl-linha); font-size: 12.5px; }
  .rl-detalhe li button { display: inline-flex; align-items: center; gap: 5px; background: none; border: none; padding: 0; color: var(--text); font: 500 12.5px 'Inter', sans-serif; text-align: left; cursor: pointer; }
  .rl-detalhe li button:hover { text-decoration: underline; }
  .rl-detalhe li span { color: var(--text-dim); }

  .rl-parados { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--rl-linha); }
  .rl-parados h4 { margin: 0; font-size: 13px; }
  .rl-parados > p { margin: 3px 0 10px; font-size: 12px; color: var(--text-dim); }
  .rl-parados ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .rl-parados li { display: flex; flex-direction: column; padding: 8px 12px; border: 1px solid var(--rl-linha); border-radius: 10px; font-size: 12.5px; }
  .rl-parados li span { font-size: 11.5px; color: var(--text-dim); }

  .rl-duas { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: stretch; }
  .rl-largo { grid-column: 1 / -1; }
  .rl-barras { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .rl-barras-topo { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 5px; font-size: 13px; }

  .rl-legenda { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; font-size: 12px; margin-bottom: 8px; }
  .rl-legenda span { display: inline-flex; align-items: center; gap: 6px; }
  .rl-legenda i { width: 10px; height: 10px; border-radius: 3px; }
  .rl i.feitas { background: var(--rl-azul); }
  .rl i.abertas { background: var(--rl-ambar); }
  .rl-legenda .rl-dica { margin-left: auto; color: var(--text-dim); }
  .rl-colunas { display: flex; gap: 6px; align-items: stretch; height: 180px; }
  .rl-coluna { flex: 1; min-width: 0; max-width: 90px; display: flex; flex-direction: column; align-items: center; gap: 4px; background: none; border: none; border-radius: 8px; padding: 4px 0 0; color: var(--text); cursor: default; font-family: inherit; }
  .rl-coluna:hover, .rl-coluna:focus-visible { background: rgba(255,255,255,0.04); }
  .rl-coluna.fora .rl-coluna-area, .rl-coluna.fora .rl-coluna-total { opacity: 0.4; }
  .rl-coluna-total { font-size: 11.5px; font-weight: 600; height: 15px; font-variant-numeric: tabular-nums; }
  .rl-coluna-area { flex: 1; width: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 2px; border-bottom: 1px solid rgba(255,255,255,0.18); min-height: 0; }
  .rl-coluna-area i { display: block; width: 24px; max-width: 80%; min-height: 3px; }
  .rl-coluna-area i:first-child { border-radius: 4px 4px 0 0; }
  .rl-coluna-mes { font-size: 11px; color: var(--text-dim); white-space: nowrap; }

  .rl-lista { margin: 0; }
  .rl-lista div { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--rl-linha); font-size: 13px; }
  .rl-lista div:last-child { border-bottom: none; }
  .rl-lista dt { color: var(--text-dim); }
  .rl-lista dd { margin: 0; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; }

  /* ---------- Metas ---------- */
  .rl-definir { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; }
  .rl-mes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 28px; }
  .rl-mes:not(:has(.rl-caminho)) { grid-template-columns: minmax(0, 1fr); }
  .rl-grande { margin: 0; font-size: 34px; font-weight: 700; line-height: 1.15; }
  .rl-grande.menor { font-size: 26px; }
  .rl-grande span { font-size: 15px; font-weight: 500; color: var(--text-dim); }
  .rl-progresso { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
  .rl-progresso .rl-trilho { flex: 1; border-radius: 4px; }
  .rl-progresso b { font-size: 14px; font-variant-numeric: tabular-nums; }
  .rl-trilho i.batida { background: #3fae8c; }
  .rl-estado { margin: 12px 0 0; font-size: 14px; }
  .rl-sit { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; }
  .rl-sit svg { flex-shrink: 0; }
  .rl-sit.ok { color: #7fdcbe; }
  .rl-sit.nao { color: #ff9c93; }
  .rl-sit.apagado { color: var(--text-dim); }
  .rl-caminho { border-left: 1px solid var(--rl-linha); padding-left: 28px; }
  .rl-caminho h4 { margin: 0 0 4px; font-size: 13px; }
  .rl-caminho ul { list-style: none; margin: 0; padding: 0; }
  .rl-caminho li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; padding: 10px 0; border-bottom: 1px solid var(--rl-linha); font-size: 13px; }
  .rl-caminho li:last-child { border-bottom: none; padding-bottom: 0; }
  .rl-caminho li b { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .rl-caminho li small { grid-column: 1 / -1; color: var(--text-dim); font-size: 12px; }
  .rl-caminho li small button { background: none; border: none; padding: 0; color: var(--text); font: 600 12px 'Inter', sans-serif; text-decoration: underline; cursor: pointer; }
  .rl-nomes { list-style: none; margin: 12px 0 0; padding: 0; }
  .rl-nomes li { padding: 8px 0; border-top: 1px solid var(--rl-linha); font-size: 13px; }
  .rl-legenda i.marca { width: 2px; height: 12px; border-radius: 0; background: var(--text); }
  .rl-anual { list-style: none; margin: 0; padding: 0; }
  .rl-anual button { display: grid; grid-template-columns: 86px minmax(80px, 1fr) 190px 220px; gap: 16px; align-items: center; width: 100%; background: none; border: none; border-top: 1px solid var(--rl-linha); padding: 10px 8px; color: var(--text); font: 13px 'Inter', sans-serif; text-align: left; cursor: pointer; }
  .rl-anual button:hover { background: rgba(255,255,255,0.03); }
  .rl-anual button.ativo { background: rgba(255,255,255,0.06); }
  .rl-anual-mes { font-weight: 600; }
  .rl-anual-barra { position: relative; height: 12px; background: rgba(255,255,255,0.05); border-radius: 0 4px 4px 0; }
  .rl-anual-barra i { display: block; height: 100%; background: var(--rl-azul); border-radius: 0 4px 4px 0; }
  .rl-anual-barra em { position: absolute; top: -3px; bottom: -3px; width: 2px; margin-left: -1px; background: var(--text); }
  .rl-anual-valor { display: flex; flex-direction: column; text-align: right; font-weight: 600; }
  .rl .rl-anual-valor em { margin: 0; font-weight: 400; }

  @container (max-width: 860px) {
    .rl-mes { grid-template-columns: minmax(0, 1fr); gap: 16px; }
    .rl-caminho { border-left: none; border-top: 1px solid var(--rl-linha); padding: 14px 0 0; }
    .rl-anual button { grid-template-columns: minmax(0, 1fr) auto; gap: 6px 12px; }
    .rl-anual-barra { grid-column: 1 / -1; grid-row: 2; }
    .rl-anual button > .rl-sit { grid-column: 1 / -1; }
    .rl-numeros { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .rl-duas { grid-template-columns: minmax(0, 1fr); }
    .rl-detalhe li { grid-template-columns: minmax(0, 1fr) auto; }
  }
  @container (max-width: 520px) {
    .rl-numeros { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .rl-cartao { padding: 14px; }
    /* No celular o número de entregas fica ao lado do nome; as outras colunas rolam. */
    .rl .rl-celula-barra { min-width: 0; width: auto; text-align: right; }
    .rl .rl-celula-barra .rl-trilho { display: none; }
    .rl .rl-celula-barra .rl-num { width: auto; margin: 0; }
    .rl td, .rl th { padding-left: 5px; padding-right: 5px; }
    .rl-cliente { font-size: 12.5px; }
    .rl-filtros select, .rl-definir { margin-left: 0; width: 100%; justify-content: center; }
    .rl-grande { font-size: 28px; }
    .rl-coluna-mes { font-size: 9.5px; }
    .rl-colunas { gap: 2px; }
  }
`;
