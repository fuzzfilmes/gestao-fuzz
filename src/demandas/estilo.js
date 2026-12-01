// Estilo da lista e do formulário de demandas (prefixo "dm-"). Tokens do redesign.
export const CSS_DEMANDAS = `
  .dm { color-scheme: dark; --dm-surface: #1E2026; --dm-surface-2: #1A1C21; --dm-input: #16171B; --dm-border: #2F333B; --dm-divider: #262930; --dm-text: #ECEDEF; --dm-text-2: #C4C8CF; --dm-muted: #9AA0AA; --dm-accent: #C93A33; --dm-danger: #F2A09B; color: var(--dm-text); font-family: 'Inter', sans-serif; text-align: left; }
  .dm * { box-sizing: border-box; }
  .dm button, .dm input, .dm select, .dm textarea { font-family: inherit; }
  .dm button { cursor: pointer; }
  .dm button:disabled { cursor: default; opacity: 0.4; }
  .dm button:focus-visible, .dm a:focus-visible { outline: 2px solid #93C5FD; outline-offset: 2px; }

  .dm-lista { display: flex; flex-direction: column; gap: 14px; container-type: inline-size; }
  .dm-topo { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
  .dm .dm-titulo { margin: 0; font-family: 'Bebas Neue', sans-serif; font-size: 40px; font-weight: 400; letter-spacing: 0.8px; line-height: 1; text-transform: uppercase; }
  .dm-topo-acoes { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .dm .dm-busca { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 14px; background: var(--dm-surface); border: 1px solid var(--dm-border); border-radius: 10px; min-width: 240px; margin: 0; color: var(--dm-muted); }
  .dm .dm-busca input { flex: 1; min-width: 0; background: transparent; border: 0; outline: none; padding: 0; margin: 0; color: var(--dm-text); font-size: 14px; }
  .dm-principal { height: 44px; padding: 0 18px; display: inline-flex; align-items: center; gap: 8px; background: var(--dm-accent); color: #fff; border: 0; border-radius: 10px; font-size: 14px; font-weight: 600; }
  .dm-principal:hover:not(:disabled) { filter: brightness(1.1); }
  .dm-pilulas { display: flex; flex-wrap: wrap; gap: 8px; }
  .dm-pilulas button { height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--dm-border); background: transparent; color: var(--dm-text-2); font-size: 13px; font-weight: 500; }
  .dm-pilulas button[aria-pressed="true"] { background: var(--dm-text); border-color: var(--dm-text); color: #16171B; font-weight: 600; }

  .dm-projeto { background: var(--dm-surface); border: 1px solid var(--dm-border); border-radius: 16px; }
  .dm-projeto.alvo { border-color: #93C5FD; }
  .dm-cab { display: grid; grid-template-columns: 36px minmax(180px, 1fr) minmax(150px, 230px) auto 92px auto; gap: 18px; align-items: center; padding: 18px 20px; }
  .dm-icone { width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; background: transparent; border: 0; border-radius: 8px; color: var(--dm-text-2); padding: 0; text-decoration: none; }
  .dm-icone.borda { width: 40px; height: 40px; border: 1px solid var(--dm-border); border-radius: 10px; }
  .dm-icone:hover:not(:disabled) { background: rgba(255,255,255,0.06); }
  .dm-nomes { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .dm .dm-nomes h3 { margin: 0; font-family: 'Inter', sans-serif; font-size: 17px; font-weight: 600; letter-spacing: 0; overflow-wrap: anywhere; }
  .dm .dm-nomes p { margin: 0; font-size: 13px; color: var(--dm-muted); }
  .dm-progresso { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
  .dm-barra { display: flex; gap: 3px; }
  .dm-barra i { flex: 1; height: 6px; border-radius: 3px; min-width: 2px; }
  .dm-progresso span { font-size: 12px; color: var(--dm-muted); }
  .dm-status-col { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .dm-prazo { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font-size: 14px; font-weight: 600; }
  .dm-prazo small { font-size: 12px; font-weight: 500; color: var(--dm-muted); text-align: right; }
  .dm-prazo small.late { color: #FF9C93; }
  .dm-prazo small.urgent { color: #FCD34D; }
  .dm-prazo small.ok { color: #86EFAC; }
  .dm-acoes { display: flex; gap: 6px; justify-content: flex-end; }
  .dm-finalizar { height: 30px; padding: 0 12px; border-radius: 999px; border: 1px solid #2f7a63; background: transparent; color: #86EFAC; font-size: 12.5px; font-weight: 600; white-space: nowrap; }
  .dm-finalizar:hover { background: rgba(34,197,94,0.14); }

  .dm-chip { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 999px; border: 0; font-size: 13px; font-weight: 600; white-space: nowrap; background: var(--bg); color: var(--fg); }
  .dm-chip i { width: 7px; height: 7px; border-radius: 50%; background: var(--dot); flex-shrink: 0; }
  span.dm-chip { cursor: default; }
  .dm-chip.cresce { flex: 1; min-width: 0; justify-content: space-between; height: 36px; }
  .dm-chip.cresce > span { display: inline-flex; align-items: center; gap: 6px; overflow: hidden; text-overflow: ellipsis; }

  .dm-videos { border-top: 1px solid var(--dm-border); overflow-x: auto; }
  .dm-grade { min-width: 560px; }
  .dm-linha { position: relative; display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 16px; align-items: center; padding: 10px 20px 10px 74px; border-top: 1px solid var(--dm-divider); }
  .dm-grade.com-cortes .dm-linha { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr); }
  .dm-grade.com-cortes { min-width: 700px; }
  .dm-linha.cab { border-top: 0; padding-top: 12px; padding-bottom: 8px; font-size: 12px; font-weight: 600; letter-spacing: 0.6px; text-transform: uppercase; color: var(--dm-muted); }
  .dm-arrastar { position: absolute; left: 48px; top: 50%; transform: translateY(-50%); opacity: 0; color: var(--dm-muted); cursor: grab; display: flex; }
  .dm-linha:hover .dm-arrastar, .dm-cab:hover .dm-arrastar { opacity: 1; }
  .dm-cab { position: relative; }
  .dm-cab .dm-arrastar { left: 3px; }
  .dm-video-nome { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; font-size: 15px; font-weight: 500; overflow-wrap: anywhere; }
  .dm-data { font-family: 'JetBrains Mono', monospace; font-size: 11.5px; font-weight: 500; padding: 2px 7px; border-radius: 6px; background: rgba(255,255,255,0.07); color: var(--dm-text-2); white-space: nowrap; }
  .dm-data.late { background: rgba(248,113,113,0.16); color: #FF9C93; }
  .dm-celula { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; }
  .dm-celula-topo { display: flex; align-items: center; gap: 6px; max-width: 100%; }
  .dm-link { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; border-radius: 8px; border: 1px dashed #4a505b; background: transparent; color: #8b929d; padding: 0; text-decoration: none; }
  .dm-link.cheio { border: 1px solid transparent; background: rgba(34,197,94,0.16); color: #86EFAC; }
  .dm-link:disabled { opacity: 0.35; }
  .dm-vazio-corte { height: 32px; padding: 0 12px; border-radius: 999px; border: 1px dashed #4a505b; background: transparent; color: #8b929d; font-size: 12.5px; }
  .dm-respostas { display: flex; gap: 6px; flex-wrap: wrap; }
  .dm-respostas button { height: 30px; padding: 0 10px; display: inline-flex; align-items: center; gap: 5px; border-radius: 8px; background: transparent; font-size: 12px; font-weight: 600; }
  .dm-respostas .ok { border: 1px solid #2f7a63; color: #7fdcbe; }
  .dm-respostas .ajuste { border: 1px solid #8a4046; color: #ff9c93; }
  .dm-retorno { grid-column: 1 / -1; }
  .dm .dm-rodape { margin: 0; padding: 12px 20px 16px 74px; border-top: 1px solid var(--dm-divider); font-size: 12px; color: var(--dm-muted); }
  .dm-cab-retorno { padding: 0 20px 14px 74px; }
  .dm-sem-nada { padding: 30px 16px; text-align: center; color: var(--dm-muted); font-size: 14px; border: 1px dashed var(--dm-border); border-radius: 16px; }

  .dm-pop { position: fixed; z-index: 1200; min-width: 210px; max-width: 320px; max-height: 320px; overflow-y: auto; padding: 6px; background: #23262d; border: 1px solid #3a3f49; border-radius: 12px; box-shadow: 0 18px 40px rgba(0,0,0,0.55); display: flex; flex-direction: column; gap: 2px; }
  .dm .dm-pop > button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 36px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; color: var(--dm-text); font-size: 13px; text-align: left; }
  .dm .dm-pop > button:hover { background: rgba(255,255,255,0.07); }
  .dm .dm-pop > button.perigo { color: var(--dm-danger); }
  .dm-pop > button i { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .dm-pop hr { border: 0; border-top: 1px solid #3a3f49; margin: 4px 0; width: 100%; }
  .dm .dm-pop label { display: flex; flex-direction: column; gap: 4px; margin: 0 0 8px; padding: 4px 4px 0; font-size: 12px; color: var(--dm-muted); text-transform: none; letter-spacing: 0; }
  .dm .dm-pop input, .dm .dm-pop select { width: 100%; height: 38px; margin: 0; padding: 0 10px; background: var(--dm-input); border: 1px solid var(--dm-border); border-radius: 8px; color: var(--dm-text); font-size: 13px; }
  .dm-pop-acoes { display: flex; gap: 8px; justify-content: flex-end; padding: 4px; }
  .dm-pop-acoes button { height: 34px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dm-border); background: transparent; color: var(--dm-text); font-size: 12.5px; font-weight: 600; }
  .dm-pop-acoes button.forte { background: var(--dm-accent); border-color: var(--dm-accent); color: #fff; }

  /* ---- Formulário ---- */
  .dm-fundo { position: fixed; inset: 0; z-index: 60; background: rgba(5,6,8,0.72); display: flex; align-items: center; justify-content: center; padding: 16px; }
  .dm-modal { width: 640px; max-width: 100%; max-height: 92vh; display: flex; flex-direction: column; background: var(--dm-surface); border: 1px solid var(--dm-border); border-radius: 20px; overflow: hidden; }
  .dm-modal-cab { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 20px 26px 16px; border-bottom: 1px solid var(--dm-border); }
  .dm .dm-modal-cab h2 { margin: 0; font-family: 'Bebas Neue', sans-serif; font-size: 30px; font-weight: 400; letter-spacing: 0.6px; line-height: 1.05; text-transform: uppercase; }
  .dm-modal-status { display: inline-flex; align-items: center; gap: 6px; margin-top: 3px; font-size: 13px; color: var(--fg); flex-wrap: wrap; }
  .dm-modal-status i { width: 7px; height: 7px; border-radius: 50%; background: var(--dot); }
  .dm-modal-status button { background: none; border: 0; color: #93C5FD; font-size: 13px; font-weight: 600; padding: 0 4px; text-decoration: underline; }
  .dm-modal-corpo { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 26px; padding: 22px 26px; }
  .dm-campos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .dm .dm-campos label, .dm .dm-bloco > label { display: flex; flex-direction: column; gap: 6px; margin: 0; font-size: 13px; font-weight: 500; color: var(--dm-text-2); text-transform: none; letter-spacing: 0; min-width: 0; }
  .dm .dm-campos label.larga { grid-column: 1 / -1; }
  .dm .dm-modal input[type="text"], .dm .dm-modal input[type="url"], .dm .dm-modal input[type="date"], .dm .dm-modal input:not([type]), .dm .dm-modal select { width: 100%; height: 44px; margin: 0; padding: 0 13px; background: var(--dm-input); border: 1px solid var(--dm-border); border-radius: 10px; color: var(--dm-text); font-size: 15px; }
  .dm .dm-modal textarea { width: 100%; margin: 0; padding: 12px 14px; background: var(--dm-input); border: 1px solid var(--dm-border); border-radius: 10px; color: var(--dm-text); font-size: 15px; resize: vertical; }
  .dm-aviso { font-size: 12px; color: #FCD34D; font-weight: 400; }
  .dm-bloco { display: flex; flex-direction: column; gap: 10px; }
  .dm-bloco-topo { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .dm .dm-bloco h4 { margin: 0; font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 600; letter-spacing: 0.6px; text-transform: uppercase; color: var(--dm-muted); }
  .dm .dm-caixa { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 13px; color: var(--dm-text-2); text-transform: none; letter-spacing: 0; cursor: pointer; }
  .dm .dm-caixa input { width: 18px; height: 18px; margin: 0; accent-color: var(--dm-accent); }
  .dm-tabela { overflow-x: auto; }
  .dm-tabela > div { min-width: 440px; }
  .dm-tabela.com-cortes > div { min-width: 560px; }
  .dm-item { display: grid; grid-template-columns: minmax(0, 1fr) 200px 36px; gap: 8px; align-items: center; padding: 6px 2px; border-top: 1px solid var(--dm-divider); }
  .dm-tabela.com-cortes .dm-item { grid-template-columns: minmax(0, 1fr) 176px 176px 36px; }
  .dm-item.cab { border-top: 0; font-size: 12px; font-weight: 600; color: var(--dm-muted); padding-bottom: 2px; }
  .dm .dm-modal .dm-item input.dm-nome { height: 40px; min-width: 0; padding: 0 10px; background: transparent; border: 1px solid transparent; border-radius: 8px; font-size: 15px; font-weight: 500; }
  .dm .dm-modal .dm-item input.dm-nome:hover { border-color: var(--dm-divider); }
  .dm .dm-modal .dm-item input.dm-nome:focus { border-color: #93C5FD; background: var(--dm-input); outline: none; }
  .dm-item-datas { grid-column: 1 / -1; display: flex; gap: 6px; flex-wrap: wrap; padding-left: 10px; }
  .dm-adicionar { height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; background: transparent; border: 1px dashed #4a505b; border-radius: 10px; color: var(--dm-text-2); font-size: 14px; font-weight: 500; }
  .dm .dm-nota { margin: 0; display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--dm-muted); }
  .dm-modal-rodape { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 16px 26px; border-top: 1px solid var(--dm-border); background: var(--dm-surface-2); }
  .dm-excluir { height: 44px; padding: 0 12px; display: inline-flex; align-items: center; gap: 8px; background: transparent; border: 0; border-radius: 10px; color: var(--dm-danger); font-size: 14px; font-weight: 500; }
  .dm-modal-rodape > div { display: flex; gap: 10px; margin-left: auto; }
  .dm-secundario { height: 44px; padding: 0 20px; background: transparent; border: 1px solid var(--dm-border); border-radius: 10px; color: var(--dm-text); font-size: 14px; font-weight: 500; }

  @container (max-width: 860px) {
    .dm-cab { grid-template-columns: 36px minmax(0, 1fr) auto; row-gap: 12px; }
    .dm-cab .dm-progresso { grid-column: 2 / -1; grid-row: 2; }
    .dm-cab .dm-status-col { grid-column: 2; grid-row: 3; flex-direction: row; flex-wrap: wrap; align-items: center; }
    .dm-cab .dm-prazo { grid-column: 3; grid-row: 3; }
    .dm-cab .dm-acoes { grid-column: 3; grid-row: 1; }
    .dm-linha { padding-left: 44px; }
    .dm-arrastar { left: 18px; }
    .dm .dm-rodape, .dm-cab-retorno { padding-left: 20px; }
  }
  @media (max-width: 560px) {
    .dm-campos { grid-template-columns: 1fr; }
    .dm-modal-corpo { padding: 18px 16px; }
    .dm-modal-cab, .dm-modal-rodape { padding-left: 16px; padding-right: 16px; }
    .dm .dm-titulo { font-size: 32px; }
    .dm .dm-busca { min-width: 0; flex: 1 1 100%; }
  }

  /* ---- Lista compacta (mais projetos por tela) ---- */
  .dm-lista { gap: 6px; }
  .dm-lista .dm-topo { margin-bottom: 2px; }
  .dm .dm-lista-titulo, .dm-lista .dm-titulo { font-size: 28px; }
  .dm-lista .dm-busca { height: 36px; min-width: 220px; }
  .dm-lista .dm-principal { height: 36px; padding: 0 14px; font-size: 13px; }
  .dm-lista .dm-topo-acoes > .dm-icone.borda { width: 36px !important; height: 36px !important; }
  .dm-lista .dm-pilulas { gap: 6px; margin-bottom: 4px; }
  .dm-lista .dm-pilulas button { height: 28px; padding: 0 12px; font-size: 12px; }
  .dm-lista .dm-projeto { border-radius: 10px; }
  .dm-lista .dm-cab { grid-template-columns: 26px minmax(170px, 1fr) minmax(130px, 200px) minmax(150px, auto) 84px auto; gap: 12px; padding: 7px 10px; }
  .dm-lista .dm-cab > .dm-icone { width: 26px; height: 26px; }
  .dm-lista .dm-cab .dm-arrastar { left: -2px; }
  .dm-lista .dm-nomes { gap: 0; }
  .dm .dm-lista .dm-nomes h3, .dm-lista .dm-nomes h3 { font-size: 14px; line-height: 1.3; }
  .dm .dm-lista .dm-nomes p, .dm-lista .dm-nomes p { font-size: 11.5px; line-height: 1.3; }
  .dm-lista .dm-progresso { gap: 4px; }
  .dm-lista .dm-barra i { height: 4px; }
  .dm-lista .dm-progresso span { font-size: 11px; line-height: 1.2; }
  .dm-lista .dm-status-col { flex-direction: row; align-items: center; flex-wrap: wrap; gap: 6px; }
  .dm-lista .dm-chip { height: 24px; padding: 0 9px; font-size: 11.5px; gap: 5px; }
  .dm-lista .dm-chip i { width: 6px; height: 6px; }
  .dm-lista .dm-finalizar { height: 24px; padding: 0 9px; font-size: 11.5px; }
  .dm-lista .dm-prazo { gap: 0; font-size: 12.5px; line-height: 1.3; }
  .dm-lista .dm-prazo small { font-size: 11px; }
  .dm-lista .dm-acoes { gap: 4px; }
  .dm-lista .dm-acoes .dm-icone.borda { width: 28px; height: 28px; border-radius: 8px; }
  .dm-lista .dm-acoes .dm-icone svg { width: 14px; height: 14px; }
  .dm-lista .dm-linha { padding: 4px 14px 4px 50px; font-size: 13px; }
  .dm-lista .dm-linha.cab { padding-top: 7px; padding-bottom: 4px; font-size: 10.5px; }
  .dm-lista .dm-arrastar { left: 28px; }
  .dm-lista .dm-video-nome { font-size: 13px; }
  .dm-lista .dm-link { width: 24px; height: 24px; border-radius: 6px; }
  .dm-lista .dm-link svg { width: 13px; height: 13px; }
  .dm-lista .dm-vazio-corte { height: 24px; padding: 0 9px; font-size: 11.5px; }
  .dm-lista .dm-celula { gap: 4px; }
  .dm-lista .dm-respostas button { height: 24px; font-size: 11.5px; }
  .dm .dm-lista .dm-rodape, .dm-lista .dm-rodape { padding: 6px 14px 8px 50px; font-size: 11px; }
  .dm-lista .dm-cab-retorno { padding: 0 14px 8px 48px; }
  /* No toque, os botões continuam grandes o suficiente pra acertar com o dedo. */
  @media (hover: none) {
    .dm-lista .dm-acoes .dm-icone.borda, .dm-lista .dm-cab > .dm-icone { width: 40px; height: 40px; }
    .dm-lista .dm-chip, .dm-lista .dm-finalizar, .dm-lista .dm-vazio-corte { height: 34px; }
    .dm-lista .dm-link { width: 34px; height: 34px; }
    .dm-lista .dm-pilulas button { height: 36px; }
  }
  @container (max-width: 860px) {
    .dm-lista .dm-cab { grid-template-columns: 26px minmax(0, 1fr) auto; row-gap: 6px; }
    .dm-lista .dm-linha { padding-left: 38px; }
    .dm-lista .dm-arrastar { left: 14px; }
    .dm .dm-lista .dm-rodape, .dm-lista .dm-rodape, .dm-lista .dm-cab-retorno { padding-left: 14px; }
  }
`;
