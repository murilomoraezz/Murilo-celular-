// Versão celular: imita o chrome.storage.local da extensão, mas os dados vêm da mesma nuvem (Supabase, tabela perfecta_dados).
// Assim o propostas.js da extensão roda aqui sem mudar nada. Só sincroniza "prop:*" e "dashCfg" (igual ao nuvem.js da extensão);
// o resto (olhinho, filtros) fica só neste celular (localStorage).
const NUVEM = (() => {
  const TABELA = "perfecta_dados";
  const CHAVE_CFG = "perfectaCelCfg", CHAVE_CACHE = "perfectaCelCache", CHAVE_PREF = "perfectaCelPref";
  const SINC = k => typeof k === "string" && (k.startsWith("prop:") || k === "dashCfg");
  const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  let cfg = ls.get(CHAVE_CFG);
  const cache = ls.get(CHAVE_CACHE) || {};
  const MEM = Object.assign({}, cache.dados || {}, ls.get(CHAVE_PREF) || {});
  let cursor = cache.cursor || null;
  const pend = new Set(cache.pend || []);   // mudanças feitas aqui que ainda não subiram
  const ouvintes = [];
  let estado = { ok: false, erro: "", quando: 0 };
  const ouvEstado = [];
  const avisarEstado = e => { estado = { ...estado, ...e }; ouvEstado.forEach(f => { try { f(estado); } catch (x) {} }); };

  const copia = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  function guardarCache() {
    const dados = {}, pref = {};
    for (const k of Object.keys(MEM)) (SINC(k) ? dados : pref)[k] = MEM[k];
    ls.set(CHAVE_CACHE, { dados, cursor, pend: [...pend] }); ls.set(CHAVE_PREF, pref);
  }
  function emitir(mud) { if (Object.keys(mud).length) ouvintes.forEach(f => { try { f(mud, "local"); } catch (e) { console.error(e); } }); }

  // ------------------------------------------------------------ código de conexão (o mesmo da extensão)
  const de64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
  function lerCodigo(t) {
    const m = String(t || "").replace(/\s+/g, "").match(/PERFECTA1\.([A-Za-z0-9_-]+)/);
    if (!m) return null;
    try { const j = JSON.parse(de64(m[1])); return j.u && j.k && j.c ? { url: String(j.u).replace(/\/+$/, ""), chave: j.k, conta: j.c } : null; } catch (e) { return null; }
  }

  // ------------------------------------------------------------ REST
  function cabecalhos(c, extra) {
    const h = { apikey: c.chave, "x-conta": c.conta, "Content-Type": "application/json", ...(extra || {}) };
    if (/^eyJ/.test(c.chave)) h.Authorization = "Bearer " + c.chave;
    return h;
  }
  async function req(c, metodo, query, corpo, extra) {
    let r;
    try {
      r = await fetch(`${c.url}/rest/v1/${TABELA}${query || ""}`, { method: metodo, headers: cabecalhos(c, extra), body: corpo ? JSON.stringify(corpo) : undefined, cache: "no-store" });
    } catch (e) { throw new Error("Sem internet ou a nuvem não respondeu."); }
    if (r.ok) return metodo === "GET" ? r.json().catch(() => []) : null;
    let j = {}; try { j = await r.json(); } catch (e) {}
    const msg = (j.message || j.msg || j.error || "") + (j.hint ? " — " + j.hint : "");
    if (r.status === 401 || /api key|apikey|jwt/i.test(msg)) throw new Error("Código recusado pela nuvem. Copie o código de novo na extensão.");
    throw new Error(`Erro da nuvem (${r.status})${msg ? ": " + msg : ""}`);
  }
  async function baixar(c, desde) {
    const todas = [];
    for (let off = 0; ; off += 1000) {
      const q = `?select=chave,valor,apagado,atualizado&conta=eq.${encodeURIComponent(c.conta)}` +
        (desde ? `&atualizado=gt.${encodeURIComponent(desde)}` : "") + `&order=atualizado.asc&limit=1000&offset=${off}`;
      const parte = await req(c, "GET", q) || [];
      todas.push(...parte);
      if (parte.length < 1000) return todas;
    }
  }

  // ------------------------------------------------------------ enviar / receber
  let fila = Promise.resolve();
  const umaPorVez = fn => (fila = fila.then(fn, fn));
  let timerEnvio = null;
  function enviarDepois() { clearTimeout(timerEnvio); timerEnvio = setTimeout(() => enviar().catch(() => {}), 600); }

  function enviar() {
    return umaPorVez(async () => {
      if (!cfg || !pend.size) return 0;
      const ks = [...pend];
      const linhas = ks.map(k => ({ conta: cfg.conta, chave: k, valor: MEM[k] === undefined ? null : MEM[k], apagado: MEM[k] === undefined }));
      try { await req(cfg, "POST", "?on_conflict=conta,chave", linhas, { Prefer: "resolution=merge-duplicates,return=minimal" }); }
      catch (e) { avisarEstado({ ok: false, erro: e.message, quando: Date.now() }); setTimeout(() => enviarDepois(), 15000); throw e; }
      ks.forEach((k, i) => { if (JSON.stringify(MEM[k] === undefined ? null : MEM[k]) === JSON.stringify(linhas[i].valor)) pend.delete(k); });
      if (pend.size) enviarDepois();
      guardarCache();
      avisarEstado({ ok: true, erro: "", quando: Date.now() });
      return linhas.length;
    });
  }

  function aplicar(linhas) {
    const mud = {};
    for (const l of linhas) {
      if (!SINC(l.chave) || pend.has(l.chave)) continue;
      const novo = l.apagado ? undefined : l.valor, velho = MEM[l.chave];
      if (JSON.stringify(novo) === JSON.stringify(velho)) continue;
      if (novo === undefined) delete MEM[l.chave]; else MEM[l.chave] = novo;
      mud[l.chave] = { oldValue: velho, newValue: copia(novo) };
    }
    return mud;
  }

  function receber(tudo) {
    return umaPorVez(async () => {
      if (!cfg) return 0;
      const desde = !tudo && cursor ? new Date(new Date(cursor).getTime() - 120000).toISOString() : null;
      let linhas;
      try { linhas = await baixar(cfg, desde); }
      catch (e) { avisarEstado({ ok: false, erro: e.message, quando: Date.now() }); throw e; }
      if (!desde) {   // lista completa: o que sumiu da nuvem sai daqui também
        const naNuvem = new Set(linhas.map(l => l.chave));
        for (const k of Object.keys(MEM)) if (SINC(k) && !naNuvem.has(k) && !pend.has(k)) linhas.push({ chave: k, apagado: true });
      }
      const mud = aplicar(linhas);
      const max = linhas.reduce((m, l) => (l.atualizado && (!m || new Date(l.atualizado) > new Date(m)) ? l.atualizado : m), cursor);
      cursor = max || cursor;
      guardarCache();
      avisarEstado({ ok: true, erro: "", quando: Date.now() });
      emitir(mud);
      return Object.keys(mud).length;
    });
  }

  async function sincronizar(tudo) {
    if (!cfg) return { ok: false };
    try { await enviar(); const n = await receber(tudo); return { ok: true, n }; }
    catch (e) { return { ok: false, erro: e.message }; }
  }

  async function conectar(codigo) {
    const c = lerCodigo(codigo);
    if (!c) throw new Error("Esse não parece o código de conexão. Ele começa com PERFECTA1.");
    await req(c, "GET", `?select=chave&limit=1`);   // testa
    cfg = c; ls.set(CHAVE_CFG, cfg);
    for (const k of Object.keys(MEM)) if (SINC(k)) delete MEM[k];
    cursor = null;
    return sincronizar(true);
  }
  function desconectar() {
    cfg = null;
    try { localStorage.removeItem(CHAVE_CFG); localStorage.removeItem(CHAVE_CACHE); } catch (e) {}
    for (const k of Object.keys(MEM)) if (SINC(k)) delete MEM[k];
    cursor = null;
  }

  // ------------------------------------------------------------ chrome.storage.local de mentira
  function pegar(chaves) {
    const out = {};
    if (chaves == null) { for (const k of Object.keys(MEM)) out[k] = copia(MEM[k]); return out; }
    const lista = typeof chaves === "string" ? [chaves] : Array.isArray(chaves) ? chaves : Object.keys(chaves);
    for (const k of lista) if (MEM[k] !== undefined) out[k] = copia(MEM[k]);
      else if (chaves && typeof chaves === "object" && !Array.isArray(chaves)) out[k] = chaves[k];
    return out;
  }
  const local = {
    async get(chaves) { return pegar(chaves); },
    async set(obj) {
      const mud = {};
      for (const [k, v] of Object.entries(obj)) {
        const velho = MEM[k]; MEM[k] = copia(v);
        mud[k] = { oldValue: velho, newValue: copia(v) };
        if (SINC(k)) pend.add(k);
      }
      guardarCache(); emitir(mud);
      if ([...Object.keys(obj)].some(SINC)) enviarDepois();
    },
    async remove(chaves) {
      const mud = {};
      for (const k of [].concat(chaves)) { if (MEM[k] === undefined) continue; mud[k] = { oldValue: MEM[k] }; delete MEM[k]; if (SINC(k)) pend.add(k); }
      guardarCache(); emitir(mud);
      if (Object.keys(mud).some(SINC)) enviarDepois();
    },
  };
  window.chrome = window.chrome || {};
  window.chrome.storage = { local, onChanged: { addListener: f => ouvintes.push(f) } };

  // atualiza sozinho: a cada 20 s com a tela aberta e ao voltar para o app
  setInterval(() => { if (cfg && document.visibilityState === "visible") sincronizar(); }, 20000);
  document.addEventListener("visibilitychange", () => { if (cfg && document.visibilityState === "visible") sincronizar(); });
  window.addEventListener("online", () => { if (cfg) sincronizar(); });

  return {
    conectado: () => !!cfg, config: () => cfg ? { url: cfg.url, chave: cfg.chave, conta: cfg.conta } : null, conectar, desconectar, sincronizar, estado: () => estado,
    aoMudarEstado: f => ouvEstado.push(f), pendentes: () => pend.size, temCache: () => !!cache.dados,
  };
})();
