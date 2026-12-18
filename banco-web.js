// VERSÃO CELULAR do banco.js da extensão (gerada a partir dele; a lógica de status é a mesma).
// Em vez de usar a aba do Quali, pede cada CPF para a função "quali-busca" no Supabase (que entra no Quali
// com o login guardado lá). Só roda quando você aperta "Atualizar pelo Quali", 1 CPF a cada 10 s.
// Atualização automática pelo banco (Quali / Joinbank).
// Usa a aba do quali.joinbank.com.br que já está aberta e logada: digita o CPF na busca da própria tela
// e lê a resposta da busca (POST /v3/loans/search) que o próprio site faz. Não lê nem usa o token da sessão.
// Só leitura. A ÚNICA exceção (pedido do Murilo): das 6h às 22h (Brasília) abre a proposta de refin
// (menu ⋮ → "Visualizar" → "IN100") e clica em "Consultar nova IN100". Nunca clica em "Cancelar" nem em outro botão.
const BANCO = (() => {
  const URL_LISTA = "https://quali.joinbank.com.br/loans";
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SEM_IN100 = true;   // no celular nunca   // a consulta "Consultar nova IN100" ficou desligada (lenta)
  const FINAIS = ["pago", "comissao_recebida", "cancelado"];   // esses o robô não mexe

  // ---------------- funções que rodam DENTRO da aba do banco (mundo da página)
  function pgGancho() {
    if (window.__ppGancho2) return true;
    window.__ppGancho2 = true;
    window.__ppBuscas = []; window.__ppIn100 = [];
    const ehIn100 = u => /\/v3\/loans\/[^/?]+\/in100/.test(u || "");
    const guarda = (corpo, texto, url) => {
      const lista = ehIn100(url) ? window.__ppIn100 : window.__ppBuscas;
      lista.push({ t: Date.now(), corpo: typeof corpo === "string" ? corpo : "", resp: texto, url, http: guarda.http || 0 });
      guarda.http = 0;
      if (lista.length > 6) lista.shift();
    };
    const abrir = XMLHttpRequest.prototype.open, enviar = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, u) { this.__ppUrl = String(u || ""); return abrir.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function (corpo) {
      if (/\/v3\/loans\/search/.test(this.__ppUrl || "") || ehIn100(this.__ppUrl)) {
        const url = this.__ppUrl;
        this.addEventListener("loadend", () => {
          try {
            const txt = (this.responseType === "" || this.responseType === "text") ? this.responseText : JSON.stringify(this.response);
            guarda.http = this.status; guarda(corpo, txt, url);
          } catch (e) {}
        });
      }
      return enviar.apply(this, arguments);
    };
    const f = window.fetch;
    window.fetch = async function (i, init) {
      const r = await f.apply(this, arguments);
      try {
        const u = typeof i === "string" ? i : (i && i.url) || "";
        if (/\/v3\/loans\/search/.test(u) || ehIn100(u)) r.clone().text().then(t => { guarda.http = r.status; guarda(init && init.body, t, u); }).catch(() => {});
      } catch (e) {}
      return r;
    };
    return true;
  }

  function pgBuscar(cpf) {
    if (!/\/loans/.test(location.pathname)) return { erro: "fora", url: location.href };
    if (document.querySelector("input[type=password]")) return { erro: "deslogado" };
    const fora = el => el.closest('[role="dialog"], .modal, .cdk-overlay-container, .mat-dialog-container, .MuiDialog-root');
    const campos = [...document.querySelectorAll("input")].filter(i => {
      const r = i.getBoundingClientRect();
      return r.width > 80 && r.height > 0 && ["text", "search", ""].includes((i.getAttribute("type") || "").toLowerCase()) && !i.disabled && !fora(i);
    }).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    const inp = campos[0];
    if (!inp) return { erro: "não achei o campo de busca da lista de empréstimos" };
    const setar = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    inp.focus();
    setar.call(inp, ""); inp.dispatchEvent(new Event("input", { bubbles: true }));
    setar.call(inp, cpf); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true }));
    for (const tipo of ["keydown", "keypress", "keyup"])
      inp.dispatchEvent(new KeyboardEvent(tipo, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true }));
    return { ok: true };
  }

  function pgResultado(cpf, desde) {
    const lista = (window.__ppBuscas || []).filter(b => b.t >= desde);
    const certa = lista.filter(b => !b.corpo || b.corpo.includes(cpf) || b.corpo.includes(cpf.replace(/^0+/, ""))).pop();
    return certa ? { ok: true, resp: certa.resp, http: certa.http } : { ok: false };
  }

  // ---- IN100 (só cliques com texto exato; qualquer coisa parecida com "Cancelar" é recusada)
  // passo "linha": abre o menu ⋮ da linha do contrato; "Visualizar" / "IN100" / "Consultar nova IN100": clica no texto exato
  function pgIn100Passo(passo, contrato, extra) {
    const visivel = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
    const txt = e => (e.innerText || e.textContent || "").replace(/\s+/g, " ").trim();
    const proibido = e => /cancel|excluir|reprovar|aprovar|desmarcar|selecion/i.test(txt(e) + " " + (e.getAttribute("aria-label") || ""));
    const clicar = e => { e.scrollIntoView({ block: "center" }); e.click(); return { ok: true, clicado: txt(e).slice(0, 40) }; };
    if (passo === "linha") {
      const ehMenu = b => /more_vert|more_horiz|⋮|op[çc][õo]es|menu|a[çc][õo]es/i.test(txt(b) + " " + (b.getAttribute("aria-label") || "") + " " + (b.getAttribute("title") || "") + " " + (b.className && b.className.baseVal === undefined ? b.className : ""));
      const menuDaLinha = linha => {
        const botoes = [...linha.querySelectorAll("button, [role=button]")].filter(b => visivel(b) && !proibido(b));
        return botoes.find(ehMenu) || botoes.filter(b => !txt(b) || txt(b).length <= 12).pop();
      };
      // procura o número do contrato (QUA...) nos TEXTOS da página (pode estar no meio de outro texto);
      // se não achar, o código sem o "QUA000"
      const alvos = [contrato, String(contrato).replace(/^[A-Z]+0*/, "")].filter((x, i, a) => x && x.length >= 6 && a.indexOf(x) === i);
      for (const alvo of alvos) {
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
          const pai = n.parentElement;
          if (!pai || !n.nodeValue.includes(alvo) || !visivel(pai) || pai.closest("input, textarea, script, style")) continue;
          let linha = pai.closest("tr, [role=row], mat-row, .mat-row, .mat-mdc-row");
          if (!linha) {          // sobe até o primeiro bloco que tem o botão ⋮ (de preferência) ou algum botão
            const temMenu = el => [...el.querySelectorAll("button, [role=button]")].some(b => visivel(b) && !proibido(b) && ehMenu(b));
            linha = pai;
            while (linha.parentElement && linha !== document.body && !temMenu(linha)) linha = linha.parentElement;
            if (linha === document.body) { linha = pai; while (linha.parentElement && linha !== document.body && !menuDaLinha(linha)) linha = linha.parentElement; }
          }
          const menu = linha && linha !== document.body && menuDaLinha(linha);
          if (menu) return clicar(menu);
        }
      }
      // último recurso: a lista mostra as propostas na mesma ordem da busca → o ⋮ de número "extra.indice"
      if (extra && extra.indice >= 0 && extra.total > 0) {
        const menus = [...document.querySelectorAll("button, [role=button]")].filter(b => visivel(b) && !proibido(b) && ehMenu(b) && !b.closest("header, nav, [role=toolbar]"));
        if (menus.length === extra.total) return clicar(menus[extra.indice]);
      }
      return { erro: `não achei o contrato ${contrato} na lista do Quali` };
    }
    const alvo = String(passo).toLowerCase();
    const cands = [...document.querySelectorAll("button, [role=button], [role=menuitem], [role=tab], a, li, mat-list-item, span, div, p")]
      .filter(e => visivel(e) && txt(e).toLowerCase() === alvo && !proibido(e));
    if (!cands.length) return { erro: `não achei "${passo}"` };
    // o mais "fundo" (o próprio botão/texto), subindo para o clicável mais próximo
    const e = cands.sort((a, b) => b.querySelectorAll("*").length - a.querySelectorAll("*").length).pop();
    return clicar(e.closest("button, [role=button], [role=menuitem], [role=tab], a, li, mat-list-item") || e);
  }
  function pgIn100Resp(desde, forcada) {
    const l = (window.__ppIn100 || []).filter(b => b.t >= desde && (!forcada || /"forceUpdate"\s*:\s*true/.test(b.corpo)));
    return l.length ? { ok: true, resp: l[l.length - 1].resp } : { ok: false };
  }

  // ---------------- busca pela nuvem (função quali-busca no Supabase)
  const ESPERA_CPF = 10000;            // 10 s entre um CPF e outro (pedido do Murilo)
  async function acharAba() { return NUVEM.config() ? { id: 0 } : null; }
  async function irParaLista() {}
  async function recarregarQuali() {}
  async function buscarCpf(aba, cpf) {
    const c = NUVEM.config();
    if (!c) throw new Error("abra o quali: celular desconectado da nuvem");
    let r;
    try {
      r = await fetch(`${c.url}/functions/v1/quali-busca`, {
        method: "POST",
        headers: { apikey: c.chave, "x-conta": c.conta, "Content-Type": "application/json", ...(/^eyJ/.test(c.chave) ? { Authorization: "Bearer " + c.chave } : {}) },
        body: JSON.stringify({ cpf }),
      });
    } catch (e) { throw new Error("sem internet ou a nuvem não respondeu"); }
    let j = null; try { j = await r.json(); } catch (e) {}
    if (r.status === 429) throw new Error("429: o Quali pediu para ir mais devagar");
    // login do Quali errado/sem configurar: para a rodada toda (igual "deslogado" na extensão)
    if (j && /login|QUALI_LOGIN/i.test(j.erro || "")) throw new Error(`deslogado: ${j.erro}`);
    if (!r.ok || !j || !Array.isArray(j.items)) throw new Error((j && j.erro) || `a nuvem deu erro ${r.status}`);
    return j.items;
  }

  // ---------------- IN100
  // horário da IN100: 06:00–22:00 de Brasília
  function horaIn100(agora = new Date()) {
    const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" }).format(agora));
    return h >= 6 && h < 22;
  }
  const isoBr = t => { const m = String(t || "").match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(:\d{2})?)/); return m ? `${m[1]}T${m[2]}${m[3] ? "" : ":00"}-03:00` : ""; };
  // borrower.benefitStatus (vem em cada item da busca) → { estado, texto, em }
  function lerBeneficio(bs) {
    if (!bs || !(bs.key || bs.name)) return null;
    const k = String(bs.key || ""), n = String(bs.name || "");
    const estado = /blocked|bloquead/i.test(k + " " + n) ? "bloqueado" : /eleg|unblocked|desbloq|liberad/i.test(k + " " + n) ? "desbloqueado" : "";
    return { estado, texto: n, em: isoBr(bs.date) };
  }
  // resposta do PUT /in100 → mesmo formato
  function lerRespIn100(json) {
    const s = (json && json.status) || {};
    const t = `${s.name || ""} ${s.note || ""}`.trim();
    const estado = /bloquead/i.test(t) && !/desbloq/i.test(t) ? "bloqueado" : /eleg|desbloq|liberad|sucesso|success|^ok\b|conclu/i.test(t + " " + (s.key || "")) ? "desbloqueado" : "";
    return { estado, texto: s.note || s.name || "", em: isoBr(s.date || json.queryReturnDate || json.queryDate),
      andamento: !estado && /process|andamento|aguard|pend|fila|queue|wait/i.test(`${s.key || ""} ${t}`) };
  }
  // abre a proposta de refin e clica em "Consultar nova IN100"; espera no máximo 10 s pela resposta
  async function consultarIn100(aba, contrato, cpf) {
    let extra = null;
    const passo = async (p, tentativas = 16) => {
      let r;
      for (let i = 0; i < tentativas; i++) { r = await rodar(aba.id, pgIn100Passo, p, contrato, extra); if (r && r.ok) return r; await sleep(500); }
      throw new Error((r && r.erro) || `não achei "${p}"`);
    };
    // a lista precisa estar mostrando as propostas desse CPF (depois de outra IN100 ela volta "limpa")
    const buscar = async () => {
      const itens = await buscarCpf(aba, cpf, true);
      const i = itens.findIndex(it => it.contractNumber === contrato);
      extra = { indice: i, total: itens.length };
      await sleep(1200);                          // a lista desenha depois da resposta
    };
    try {
      await buscar();
      try { await passo("linha", contrato); }
      catch (e) { await rodar(aba.id, () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))); await buscar(); await passo("linha", contrato); }
      await sleep(600); await passo("Visualizar");
      await sleep(1500); await rodar(aba.id, pgGancho); await passo("IN100", 20);
      await sleep(1500);
      const desde = Date.now();
      await passo("Consultar nova IN100", 10);
      // a resposta da consulta NOVA (forceUpdate true); a leitura comum só vale se a nova não vier nos 10 s
      let comum = null;
      for (let i = 0; i < 20; i++) {               // até 10 s
        await sleep(500);
        const x = await rodar(aba.id, pgIn100Resp, desde, true);
        if (x && x.ok) { try { return lerRespIn100(JSON.parse(x.resp || "{}")); } catch (e) { return { andamento: true }; } }
        if (!comum) { const y = await rodar(aba.id, pgIn100Resp, desde, false); if (y && y.ok) comum = y; }
      }
      if (comum) { try { return lerRespIn100(JSON.parse(comum.resp || "{}")); } catch (e) {} }
      return { demorou: true };
    } finally {
      await chrome.tabs.update(aba.id, { url: URL_LISTA });       // volta para a lista para o próximo CPF
      await sleep(1000); await esperarCarregar(aba.id); await sleep(2500);
      await rodar(aba.id, pgGancho);
    }
  }
  // grava o benefício na linha; leitura mais nova que a marcação manual vence
  function aplicarBeneficio(l, b, fonte) {
    if (!b || !b.estado) return false;
    if (l.beneficioFonte === "manual" && l.beneficioEm && b.em && new Date(b.em) < new Date(l.beneficioEm)) return false;
    if (l.beneficioFonte === "in100" && fonte === "status") return false;
    l.beneficio = b.estado; l.beneficioTexto = b.texto || ""; l.beneficioEm = b.em || new Date().toISOString(); l.beneficioFonte = fonte;
    return true;
  }

  // ---------------- leitura dos itens
  const nomeOp = it => String(it.proposal && it.proposal.product && it.proposal.product.operation && it.proposal.product.operation.name || "");
  const ehPort = it => /^portabilidade/i.test(nomeOp(it));
  const ehRefinDaPort = it => /refinanciamento da portabilidade/i.test(nomeOp(it));
  // proposta encerrada no Quali: cancelada, rejeitada, reprovada ou recusada (status ou operationStatus 130 "Reprovado").
  // "Contrato retido" (74) também vem com operationStatus 130, mas tem status próprio (retido) no dashboard.
  const TXT_CANCEL = /cancelad|rejeitad|reprovad|recusad/i;
  const cancelada = it => {
    const s = it.status || {}, o = it.operationStatus || {};
    if (Number(s.code) === 74 || String(s.key || "") === "retained") return false;
    return TXT_CANCEL.test(String(s.name || "") + " " + String(s.key || "").replace(/_/g, " ")) || Number(o.code) === 130 || TXT_CANCEL.test(String(o.name || ""));
  };

  // status do banco → status do dashboard (pedido do Murilo, 15/12):
  //  - retido OU cancelado/rejeitado/reprovado → "Retido" (ele confere depois se vira Cancelado)
  //  - refin da portabilidade "Aguardando Desbloqueio do Benefício" (248) → "Averbado · aguardando desbloqueio" (são os que vão pagar)
  //  - qualquer status que não está na lista → "Com pendência" (ele confere)
  // refin = true quando o item é o refin da portabilidade
  // anuência pelo texto do status no Quali: "... Anuência Confirmada" = feita; "Pendente Anuência" / "Anuência ... Aguardando Confirmação" = falta.
  // null = o status não fala de anuência
  function lerAnuencia(it) {
    if (!it) return null;
    const t = [it.status && it.status.name, it.status && it.status.key, it.operationStatus && it.operationStatus.name,
      it.refinancingStatus && it.refinancingStatus.name].filter(Boolean).join(" | ").toLowerCase();
    if (/anu[eê]ncia (foi )?confirmad|consent_confirmed|confirmed_consent|consent_approved|anu[eê]ncia (realizada|aprovada|ok)/.test(t)) return true;
    if (/pendente (de )?anu[eê]ncia|pending_consent|anu[eê]ncia[^|]*aguardando|aguardando anu[eê]ncia/.test(t)) return false;
    return null;
  }

  function mapear(it, refin) {
    const s = it.status || {}, c = Number(s.code), k = String(s.key || ""), n = String(s.name || "").toLowerCase();
    if (c === 74 || k === "retained") return "retido";
    if (cancelada(it) || c === 46) return "retido";
    if (n.startsWith("saldo retornado")) return "saldo_retornado";
    if (c === 248 || /aguardando desbloqueio/.test(n)) return refin ? "desbloqueio" : "cip";
    if (k === "awaiting_cip_blocked_benefit") return "cip";
    if (n.startsWith("aguardando retorno da cip") || n.startsWith("aguardando cip") || n.startsWith("aguardando envio para cip") || c === 34 || c === 32) return "cip";
    if (c === 65) return "averbacao";
    if (c === 62 || c === 237) return "averbado";
    if (c === 60) return "averbado";             // Processando Pagamento
    if (c === 63) return "pago";                 // Integrado
    if (c === 30) return "assinatura";
    if (c === 88) return "anexar_doc";
    if (c === 78 || c === 181) return "em_analise";
    if (c === 184) return "pendencia";
    // códigos novos que o Quali criar: tenta pelo texto antes de cair em "Com pendência"
    if (/document/.test(n)) return "anexar_doc";
    if (/assinatura|formaliza/.test(n)) return "assinatura";
    if (/aguardando averba/.test(n)) return "averbacao";
    if (/^averbad/.test(n)) return "averbado";
    if (/integrad/.test(n)) return "pago";
    if (/aprova|an[aá]lise/.test(n)) return "em_analise";
    return "pendencia";                          // status que não conheço: fica "Com pendência" para conferir
  }

  // banco de origem (de onde a parcela está sendo portada): fica no originContract da portabilidade.
  // O nome exato do campo não foi confirmado no Quali real, então procura qualquer campo de banco/instituição ali dentro.
  function bancoOrigem(port) {
    const oc = (port && port.originContract) || {};
    const txt = v => {
      if (v == null) return "";
      if (typeof v === "string" || typeof v === "number") return String(v).trim();
      if (typeof v === "object") {
        const nome = v.name || v.shortName || v.description || v.fantasyName || v.tradeName || v.corporateName || "";
        const cod = v.code || v.compe || v.number || v.bankCode || "";
        return nome ? (cod ? `${cod} - ${nome}` : String(nome)) : String(cod || "");
      }
      return "";
    };
    const proprio = t => /join|quali|ukam/i.test(t);
    for (const k of ["bank", "originBank", "financialInstitution", "institution", "bankName", "bankCode", "lender", "creditor"]) {
      const t = txt(oc[k]); if (t && !proprio(t)) return t;
    }
    // procura em até 2 níveis dentro do originContract
    const fila = [[oc, 0]];
    while (fila.length) {
      const [o, nivel] = fila.shift();
      for (const [k, v] of Object.entries(o || {})) {
        if (/bank|banco|institu|lender|creditor/i.test(k) && !/account|agency|branch|conta|agencia/i.test(k)) { const t = txt(v); if (t && !proprio(t) && !/^(true|false)$/.test(t)) return t; }
        if (v && typeof v === "object" && nivel < 2) fila.push([v, nivel + 1]);
      }
    }
    return "";
  }

  // idade e espécie do benefício (para o ranking): o nome exato dos campos não foi confirmado no Quali real,
  // então procura no cadastro do cliente (borrower) campos de nascimento e de espécie/tipo de benefício
  function lerPerfil(it) {
    const b = (it && it.borrower) || {}, res = {};
    const fila = [[b, 0]];
    while (fila.length) {
      const [o, nivel] = fila.shift();
      for (const [k, v] of Object.entries(o || {})) {
        if (!res.nascimento && /birth|nasc/i.test(k) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) res.nascimento = v.slice(0, 10);
        if (!res.especie && /species|especie|esp[eé]cie|benefitType|benefitKind/i.test(k) && v) {
          const t = typeof v === "object" ? [v.code, v.name || v.description].filter(Boolean).join(" - ") : String(v);
          if (t && !/^(true|false)$/.test(t)) res.especie = t;
        }
        if (v && typeof v === "object" && nivel < 2) fila.push([v, nivel + 1]);
      }
    }
    return res;
  }

  // o par: proposta da portabilidade + o refin dela. Depois que o saldo volta, quem anda é o refin.
  function estadoDoPar(port, refin) {
    // o refin é o principal (valor e o que precisa ser pago); enquanto ele está "Aguardando Portabilidade" (52),
    // quem mostra o andamento é a portabilidade (CIP, saldo previsto)
    const usaRefin = refin && refin.status && Number(refin.status.code) !== 52;
    const it = usaRefin ? refin : port;
    const oc = port.originContract || {};
    // valores: o "Valor" da proposta de refin (saldo + troco + encargos) é o loanValue do item de refin
    const n = v => Number(v) || 0;
    const pr = (port.proposal && Array.isArray(port.proposal.refinancing) && port.proposal.refinancing[0]) || {};
    const valores = {
      refin: n(refin && refin.loanValue) || n(pr.loanValue),
      troco: n(refin && refin.netValue) || n(pr.netValue),
      parcela: n(refin && refin.installmentValue) || n(pr.installmentValue) || n(port.installmentValue),
      saldo: n(oc.dueBalanceValue) || n(port.loanValue) || n(refin && refin.originContract && refin.originContract.loanValue),
    };
    return {
      valores,
      status: mapear(it, usaRefin),
      // o próprio status do Quali já diz quando o benefício está bloqueado (a IN100 confirma depois)
      beneficioStatus: (String(it.status && it.status.key || "") === "awaiting_cip_blocked_benefit" || Number(it.status && it.status.code) === 248) ? "bloqueado" : "",
      statusBanco: String(it.status && it.status.name || ""),
      statusPort: String(port.status && port.status.name || ""),
      // última IN100: a do refin; se não tiver, a mais recente das duas
      beneficioIn100: [refin, port].filter(Boolean).map(x => lerBeneficio(x.borrower && x.borrower.benefitStatus))
        .filter(b => b && b.estado).sort((a, b) => (b.em || "").localeCompare(a.em || ""))[0] || null,   // a mais recente (empate: refin)
      contratoRefin: (refin && refin.contractNumber) || "",
      // pago = refin "Integrado" (63): a data/hora do status é a do pagamento
      pagoQuali: Number(it.status && it.status.code) === 63 ? String(it.status.date || "") : "",
      retornoCip: String(oc.dueBalanceExpectedReturnDate || "").slice(0, 10),
      contratoBanco: port.contractNumber || "",
      // portabilidade que já passou da CIP (saldo retornado em diante) teve a anuência feita
      anuPort: lerAnuencia(port) ?? (["saldo_retornado", "averbacao", "averbado", "desbloqueio", "pago"].includes(mapear(port, false)) ? true : null),
      anuRefin: refin ? lerAnuencia(refin) : null,
      perfil: Object.assign(lerPerfil(port), lerPerfil(refin)),
      bancoOrigem: bancoOrigem(port) || bancoOrigem(refin),
      saldoBanco: Number(oc.dueBalanceValue) || 0,
    };
  }

  // parcela do contrato no Quali (a do refin da portabilidade; é a mesma que fica no dashboard)
  function parcelaQuali(port, refin) {
    const n = v => Number(v) || 0;
    const pr = (port.proposal && Array.isArray(port.proposal.refinancing) && port.proposal.refinancing[0]) || {};
    return n(refin && refin.installmentValue) || n(pr.installmentValue) || n(port.installmentValue);
  }
  const mesmaParcela = (a, b) => a > 0 && b > 0 && Math.abs(a - b) <= 0.05;

  // casa as linhas do dashboard (mesmo CPF) com os contratos do Quali SÓ pela parcela.
  // Sem contrato com a mesma parcela (ou com mais de um igual) a linha não é mexida e fica "confira".
  function casar(linhas, itens) {
    const refinDe = p => itens.find(it => ehRefinDaPort(it) && it.originContract && it.originContract.contractNumber === p.contractNumber);
    // proposta encerrada = a portabilidade OU o refin dela cancelado/rejeitado no Quali.
    // ativas primeiro (do mais novo para o mais antigo); as canceladas só entram se nenhuma ativa tiver a parcela
    const fim = x => cancelada(x) || [46, 74].includes(Number(x.status && x.status.code)) || String(x.status && x.status.key || "") === "retained";
    const encerrada = p => { const r = refinDe(p); return fim(p) || !!(r && fim(r)); };
    const todas = itens.filter(ehPort).sort((a, b) => Number(b.code) - Number(a.code));
    const ports = todas.filter(it => !encerrada(it));
    const portsCanc = todas.filter(encerrada);
    const usados = new Set(), res = new Map();
    const pegar = (linha, port) => { usados.add(port.contractNumber); res.set(linha.id, estadoDoPar(port, refinDe(port))); };
    const parc = p => parcelaQuali(p, refinDe(p));
    // linhas "Cancelado" por último: se o cliente tem uma linha ativa e outra cancelada com a mesma parcela,
    // a proposta ativa do Quali fica com a linha ativa
    const ordem = [...linhas.filter(l => l.status !== "cancelado"), ...linhas.filter(l => l.status === "cancelado")];
    // 1) já ligada (pela parcela, nesta versão) a um contrato ATIVO que continua com a mesma parcela
    for (const l of ordem) {
      const p = l.vinculoParcela && l.contratoBanco && ports.find(x => x.contractNumber === l.contratoBanco && !usados.has(x.contractNumber));
      if (p && mesmaParcela(parc(p), Number(l.parcela))) pegar(l, p);
    }
    // 2) as outras: o contrato ATIVO com a mesma parcela (proposta refeita: a cancelada continua aparecendo
    //    na busca, mas vale a ativa e o status dela). Mais de uma ativa igual: vale a MAIS NOVA ainda livre.
    for (const l of ordem.filter(l => !res.has(l.id))) {
      const v = Number(l.parcela);
      const livre = p => !usados.has(p.contractNumber) && mesmaParcela(parc(p), v);
      const cand = ports.filter(livre);   // já do mais novo para o mais antigo
      if (cand.length) { pegar(l, cand[0]); continue; }
      // linha já "Cancelado" sem proposta ativa com essa parcela: fica como está (sem aviso)
      if (l.status === "cancelado") continue;
      // sem proposta ativa com essa parcela: a cancelada/rejeitada/retida com a mesma parcela (a mais nova) → vira "Retido"
      const candCanc = portsCanc.filter(livre);
      if (candCanc.length) { pegar(l, candCanc[0]); res.get(l.id).status = "retido"; }
      else res.set(l.id, { conferir: true, motivo: v ? `nenhum contrato com parcela R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} no Quali` : "sem parcela no dashboard" });
    }
    return res;
  }

  // ---------------- rodada completa
  // aoProgresso(texto) mostra o andamento; deveParar() interrompe
  // guarda como a linha estava antes desta rodada (para "Desfazer última atualização")
  const CAMPOS_ANTES = ["status", "statusEm", "pagoEm", "retornoCip", "saldo", "liberado", "refin", "refinBanco", "parcela", "statusBanco", "bancoAviso", "contratoBanco", "vinculoParcela", "atualizadoBanco", "pagoHora", "pagoFonte", "beneficio", "beneficioEm", "beneficioFonte", "beneficioTexto", "bancoOrigem", "bancoOrigemQuali", "saldoRetEm", "anuPort", "anuRefin", "anuPortFonte", "anuRefinFonte", "idade", "nascimento", "especie"];
  function guardarAntes(l, idRodada) {
    if (l.antesBanco && l.antesBanco.rodada === idRodada) return;
    l.antesBanco = { rodada: idRodada, dados: Object.fromEntries(CAMPOS_ANTES.map(k => [k, l[k] === undefined ? null : l[k]])) };
  }
  async function desfazer(lista, idRodada) {
    let n = 0;
    for (const l of lista) {
      if (!l.antesBanco || l.antesBanco.rodada !== idRodada) continue;
      for (const [k, v] of Object.entries(l.antesBanco.dados)) { if (v === null) delete l[k]; else l[k] = v; }
      delete l.antesBanco;
      await PROPOSTAS.salvar(l); n++;
    }
    return n;
  }

  // opcoes.manual = botão ↻ da linha: também confere pagos (sem mudar o status deles) e não espera as 2 h da IN100
  async function atualizarTudo(lista, aoProgresso, deveParar, idRodada = Date.now().toString(36), opcoes = {}) {
    const aba = await acharAba();
    if (!aba) throw new Error("abra o quali.joinbank.com.br numa aba e faça o login");
    await irParaLista(aba);
    // "Cancelado" NUNCA é consultado (pedido do Murilo 15/12), nem no ↻
    const ativos = lista.filter(p => p.cpf && p.status !== "cancelado" && (opcoes.manual || !FINAIS.includes(p.status)));
    const porCpf = new Map();
    for (const p of ativos) { const c = String(p.cpf).replace(/\D/g, "").padStart(11, "0"); if (!porCpf.has(c)) porCpf.set(c, []); porCpf.get(c).push(p); }
    const r = { rodada: idRodada, cpfs: porCpf.size, mudou: 0, iguais: 0, in100: 0, semProposta: 0, conferir: 0, erros: [] };
    let i = 0;
    // quem der erro vai para o fim da fila e é consultado de novo depois de todos (pedido do Murilo 18/12)
    const fila = [...porCpf.entries()];
    for (let k = 0; k < fila.length; k++) {
      if (deveParar()) break;
      const [cpf, linhas] = fila[k], repescagem = k >= porCpf.size;
      if (k === porCpf.size) {
        aoProgresso(`${fila.length - porCpf.size} cliente(s) deram erro. Esperando 30 s para consultar de novo...`);
        for (let s = 0; s < 30 && !deveParar(); s++) await sleep(1000);
        if (deveParar()) break;
      }
      i++;
      aoProgresso(repescagem ? `Consultando de novo (deu erro antes) ${k - porCpf.size + 1}/${fila.length - porCpf.size}: ${linhas[0].nome}` : `Atualizando pelo banco ${i}/${porCpf.size}: ${linhas[0].nome}`);
      try {
        // erro do Quali: marca "Confira", espera 10 s, recarrega a página do Quali e tenta de novo (até 2 vezes)
        let itens;
        for (let tent = 0; ; tent++) {
          try { itens = await buscarCpf(aba, cpf); break; }
          catch (er) {
            // 429 = o Quali pediu para ir mais devagar: espera mais (20 s, 40 s, 60 s) e tenta de novo, sem recarregar
            const devagar = /\b429\b/.test(er.message);
            if (/deslogado|abra o quali/.test(er.message) || tent >= (devagar ? 3 : 2) || deveParar()) throw er;
            for (const l of linhas) { guardarAntes(l, idRodada); l.bancoAviso = `Confira: ${er.message} (tentando de novo)`; l.atualizadoBanco = new Date().toISOString(); await PROPOSTAS.salvar(l); }
            const espera = devagar ? 20 * (tent + 1) : 10;
            aoProgresso(`${devagar ? "O Quali pediu para ir mais devagar (429)" : er.message}. Esperando ${espera} s para tentar de novo (${linhas[0].nome})...`);
            for (let s = 0; s < espera && !deveParar(); s++) await sleep(1000);
            if (!devagar) await recarregarQuali(aba);
          }
        }
        for (const l of linhas) if (/erro/.test(l.bancoAviso || "")) delete l.bancoAviso;   // deu certo: tira o aviso do erro
        if (!itens.some(ehPort)) { r.semProposta += linhas.length; for (const l of linhas) { guardarAntes(l, idRodada); l.bancoAviso = "Confira: CPF sem proposta de portabilidade no Quali"; l.atualizadoBanco = new Date().toISOString(); await PROPOSTAS.salvar(l); } }
        else {
          const casados = casar(linhas, itens);
          for (const l of linhas) {
            const e = casados.get(l.id);
            if (!e) continue;
            guardarAntes(l, idRodada);
            l.atualizadoBanco = new Date().toISOString();
            if (e.conferir) { r.conferir++; l.bancoAviso = `Confira: ${e.motivo}`; await PROPOSTAS.salvar(l); continue; }
            delete l.bancoAviso;
            l.statusBanco = e.statusBanco; l.statusPort = e.statusPort;
            l.contratoBanco = e.contratoBanco; l.vinculoParcela = true;
            // valores do contrato casado pela parcela (a parcela NUNCA é alterada)
            const v = e.valores || {};
            if (v.refin > 0 && !(Array.isArray(l.contratos) && l.contratos.length > 1)) {
              l.refinBanco = v.refin; l.liberado = v.troco || l.liberado; l.saldo = v.saldo || l.saldo;
            }
            if (e.retornoCip && /^cip/.test(e.status || l.status)) l.retornoCip = e.retornoCip;
            if (!aplicarBeneficio(l, e.beneficioIn100, "in100") && e.beneficioStatus) aplicarBeneficio(l, { estado: e.beneficioStatus, texto: e.statusBanco, em: l.atualizadoBanco }, "status");
            if (e.contratoRefin) l.contratoRefin = e.contratoRefin;
            if (e.perfil && e.perfil.nascimento) l.nascimento = e.perfil.nascimento;
            if (e.perfil && e.perfil.especie && !l.especie) l.especie = e.perfil.especie;
            // anuências pelo Quali: "confirmada" sempre marca; "pendente" só desmarca se não foi você que marcou à mão
            for (const k of ["anuPort", "anuRefin"]) {
              if (e[k] === true && !l[k]) { l[k] = true; l[k + "Fonte"] = "quali"; }
              else if (e[k] === false && l[k] && l[k + "Fonte"] !== "manual") { l[k] = false; l[k + "Fonte"] = "quali"; }
            }
            if (e.bancoOrigem && PROPOSTAS.nomeBanco(e.bancoOrigem)) { l.bancoOrigem = PROPOSTAS.nomeBanco(e.bancoOrigem); l.bancoOrigemQuali = e.bancoOrigem; }
            const m = e.pagoQuali.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
            if (m && (PROPOSTAS.PAGOS.includes(l.status) || e.status === "pago")) { l.pagoEm = m[1]; l.pagoHora = m[2]; l.pagoFonte = "quali"; }
            const reativou = l.status === "cancelado" && e.status && !["cancelado", "retido"].includes(e.status);   // proposta refeita: vale a ativa
            if (FINAIS.includes(l.status) && !reativou) { await PROPOSTAS.salvar(l); r.iguais++; }   // pago/comissão: status fica como está
            else if (e.status && e.status !== l.status) { await PROPOSTAS.mudarStatus(l, e.status); r.mudou++; }
            else { await PROPOSTAS.salvar(l); r.iguais++; }
          }
          // IN100 nova: só em quem está Aguardando CIP com benefício não liberado, das 6h às 22h,
          // e no máximo a cada 2 h por contrato (a rodada é de hora em hora)
          // IN100: NÃO consulta mais (pedido do Murilo 15/12: demorava). O benefício vem só do que a busca já traz.
          const refins = SEM_IN100 ? [] : [...new Set(linhas.filter(l => l.status === "cip" && l.beneficio !== "desbloqueado" && l.contratoRefin && !l.bancoAviso
            && (opcoes.manual || !l.in100Em || Date.now() - new Date(l.in100Em) > 2 * 3600e3)).map(l => l.contratoRefin))];
          for (const contrato of refins) {
            if (deveParar() || !horaIn100()) break;
            aoProgresso(`Consultando nova IN100 ${i}/${porCpf.size}: ${linhas[0].nome}`);
            let res, aviso = "";
            try { res = await consultarIn100(aba, contrato, cpf); } catch (er) { aviso = `IN100: ${er.message}`; }
            if (res && res.demorou) aviso = "IN100 demorou mais de 10 s (pulei)";
            else if (res && res.andamento) aviso = "IN100 em andamento no Quali";
            else if (res && !res.estado) aviso = `IN100: ${res.texto || "resposta sem status"}`;
            r.in100++;
            for (const l of linhas.filter(l => l.contratoRefin === contrato)) {
              l.in100Em = new Date().toISOString();
              if (aviso) l.in100Aviso = aviso; else delete l.in100Aviso;
              if (res && !res.demorou && !res.andamento) aplicarBeneficio(l, res, "in100");
              await PROPOSTAS.salvar(l);
            }
          }
        }
      } catch (e) {
        if (/deslogado|abra o quali/.test(e.message)) { r.erros.push(`${linhas[0].nome}: ${e.message}`); break; }
        if (!repescagem) fila.push([cpf, linhas]);            // tenta de novo no fim
        else r.erros.push(`${linhas[0].nome}: ${e.message}`);
      }
      for (let s = 0; s < ESPERA_CPF / 1000 && !deveParar(); s++) await sleep(1000);   // ritmo rápido: só um respiro entre um CPF e outro
    }
    return r;
  }

  return { horaIn100, lerBeneficio, lerRespIn100, aplicarBeneficio, atualizarTudo, desfazer, mapear, casar, estadoDoPar, };
})();
