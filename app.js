// Perfecta Promotora no celular: Dashboard + Clientes (mesmos cálculos do dashboard da extensão v1.6.11.22).
{
const $ = id => document.getElementById(id);
const ST = Object.fromEntries(PROPOSTAS.STATUS.map(s => [s.id, s]));
let LISTA = [], CFG = { ...PROPOSTAS.CFG_PADRAO }, ocultar = false, ordemRecente = false;
let filtroStatus = "todos", filtroBanco = "", filtroPerCli = "", fichaId = null, maisFiltros = false, rankAba = "banco", editando = null;

// ---------------------------------------------------------------- formatos
const brl = v => "R$ " + (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brlK = v => { const n = Number(v) || 0; return Math.abs(n) >= 1e6 ? "R$ " + (n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " mi" : Math.abs(n) >= 1e4 ? "R$ " + (n / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil" : brl(n); };
const pct = v => (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%";
const MASCARA = "R$ •••••";
const brlC = v => ocultar ? MASCARA : brl(v);
const fmtCpf = c => { const d = String(c || "").replace(/\D/g, ""); return d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : (c || ""); };
const fmtZap = z => { let d = String(z || "").replace(/\D/g, ""); if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d; };
const linkZap = z => { let d = String(z || "").replace(/\D/g, ""); if (d.length <= 11) d = "55" + d; return "https://wa.me/" + d; };
const fmtData = d => d ? d.split("-").reverse().join("/") : "";
const fmtQuando = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", ""); };
const el = (tag, props = {}, filhos = []) => { const e = Object.assign(document.createElement(tag), props); filhos.forEach(f => f != null && e.append(f)); return e; };
const svg = (d, cls) => { const s = el("span", { className: "svg " + (cls || "") }); s.innerHTML = `<svg viewBox="0 0 24 24">${d}</svg>`; return s; };
const I = {
  zap: '<path fill="currentColor" stroke="none" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.24 8.24 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"/>',
  copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  alerta: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  enviar: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  caneta: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
};
function aviso(txt) { const a = $("aviso"); a.textContent = txt; a.classList.add("on"); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove("on"), 1800); }
async function copiarTexto(t) {
  try { await navigator.clipboard.writeText(t); }
  catch (e) { const x = el("textarea", { value: t }); document.body.append(x); x.select(); try { document.execCommand("copy"); } catch (er) {} x.remove(); }
  aviso("Copiado: " + t);
}
function botaoCopiar(t, rot) { const b = el("button", { className: "copiar", title: rot || "Copiar", ariaLabel: rot || "Copiar" }, [svg(I.copiar)]); b.onclick = e => { e.stopPropagation(); copiarTexto(t); }; return b; }

// ---------------------------------------------------------------- regras (iguais ao dashboard da extensão)
const ordenar = l => l.sort((a, b) => (b.data || "").localeCompare(a.data || "") || (b.criadoEm || "").localeCompare(a.criadoEm || ""));
const com = p => PROPOSTAS.comissao(p, CFG);
const somaRefin = l => l.reduce((s, p) => s + (Number(p.refin) || 0), 0);
const somaCom = l => l.reduce((s, p) => s + com(p).valor, 0);
const ehCip = st => st === "cip" || /^cip_/.test(st || "");
const isoDe = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const somaDias = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return isoDe(d); };
const inicioSemana = () => { const d = new Date(); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return isoDe(d); };
const fimSemana = () => somaDias(inicioSemana(), 6);
const diasDesde = iso => iso ? Math.round((new Date(PROPOSTAS.hoje() + "T12:00:00") - new Date(iso + "T12:00:00")) / 864e5) : null;
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const diaSemana = iso => SEMANA[new Date(iso + "T12:00:00").getDay()];
const dataRet = p => p.saldoRetEm || (PROPOSTAS.POS_CIP.includes(p.status) && p.retornoCip && p.retornoCip <= PROPOSTAS.hoje() ? p.retornoCip : "")
  || (p.status === "saldo_retornado" ? p.statusEm : "") || "";
const contaRetorno = p => !["cancelado", "retido"].includes(p.status) && (ehCip(p.status) || PROPOSTAS.POS_CIP.includes(p.status));
const cpfLimpo = p => String(p.cpf || "").replace(/\D/g, "");
const mesmoCliente = p => { const c = cpfLimpo(p); return c ? LISTA.filter(x => cpfLimpo(x) === c) : [p]; };
const desbloqDoCliente = p => mesmoCliente(p).concat(p).map(x => x.desbloqEm).filter(Boolean).sort().pop() || "";

const GRUPOS = {
  pagos: { nome: "Pagos + comissão recebida", cor: "verde", f: p => PROPOSTAS.PAGOS.includes(p.status) },
  cip: { nome: "Aguardando CIP", cor: "ciano", f: p => ehCip(p.status) },
  receber: { nome: "Comissão a receber", cor: "lima", f: p => PROPOSTAS.A_RECEBER.includes(p.status) },
  pagosMes: { nome: "Pagos este mês", cor: "verde", f: p => PROPOSTAS.PAGOS.includes(p.status) && (p.pagoEm || p.statusEm || "").slice(0, 7) === PROPOSTAS.hoje().slice(0, 7) },
  cipOk: { nome: "CIP: desbloqueado + anuência", cor: "verde", f: p => ehCip(p.status) && p.beneficio === "desbloqueado" && !!p.anuPort },
  cipPend: { nome: "CIP: travados", cor: "rosa", f: p => ehCip(p.status) && !(p.beneficio === "desbloqueado" && p.anuPort) },
  retHoje: { nome: "Saldo retornado hoje", cor: "teal", f: p => dataRet(p) === PROPOSTAS.hoje() },
  retSem: { nome: "Saldo retornado na semana", cor: "teal", f: p => { const d = dataRet(p); return d && d >= inicioSemana() && d <= PROPOSTAS.hoje(); } },
  prevHoje: { nome: "Retorno previsto hoje", cor: "ciano", f: p => contaRetorno(p) && p.retornoCip === PROPOSTAS.hoje() },
  prevSem: { nome: "Retorno previsto na semana", cor: "ciano", f: p => contaRetorno(p) && p.retornoCip >= inicioSemana() && p.retornoCip <= fimSemana() },
};
const doGrupo = (id, p) => GRUPOS[id] ? GRUPOS[id].f(p) : p.status === id;
function noPeriodo(dataIso, periodo) {
  if (!dataIso) return false;
  const hoje = PROPOSTAS.hoje();
  if (periodo === "hoje") return dataIso === hoje;
  if (periodo === "semana") return dataIso >= inicioSemana() && dataIso <= hoje;
  if (periodo === "mes") return dataIso.slice(0, 7) === hoje.slice(0, 7);
  if (periodo === "mesPassado") { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return dataIso.slice(0, 7) === `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }
  return dataIso >= somaDias(hoje, -6) && dataIso <= hoje;   // 7d
}
const COR_REC = { pago: "#4ade80", desbloqueio: "#2dd4bf", averbado: "#60a5fa", averbacao: "#a78bfa" };
const NOME_REC = { pago: "Pagos (comissão não recebida)", desbloqueio: "Ag. desbloqueio refin", averbado: "Averbados", averbacao: "Aguardando averbação" };
const qtdTxt = n => n === 1 ? "1 proposta" : `${n} propostas`;

// ---------------------------------------------------------------- navegação
function mostrarVista(id) {
  document.querySelectorAll(".vista").forEach(v => v.classList.toggle("ativa", v.id === id));
  document.querySelectorAll(".abas-baixo button").forEach(b => b.classList.toggle("ativa", b.dataset.vista === id));
  window.scrollTo(0, 0);
  try { sessionStorage.setItem("perfectaVista", id); } catch (e) {}
}
function verClientes(filtro) { filtroStatus = filtro || "todos"; filtroBanco = ""; filtroPerCli = ""; $("busca").value = ""; fecharFolhas(); desenhar(); mostrarVista("vCli"); }
document.querySelectorAll(".abas-baixo button").forEach(b => b.onclick = () => mostrarVista(b.dataset.vista));
document.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => verClientes(b.dataset.ir));

// ---------------------------------------------------------------- dashboard
function painel() {
  const hoje = PROPOSTAS.hoje();
  const rec = LISTA.filter(GRUPOS.receber.f);
  $("recTotal").textContent = brlC(somaCom(rec));
  $("recInfo").textContent = `${qtdTxt(rec.length)} · refin ${brlK(somaRefin(rec))}`;
  const totCom = somaCom(rec) || 1;
  $("recSeg").replaceChildren(...PROPOSTAS.A_RECEBER.map(id => { const l = rec.filter(p => p.status === id); return l.length ? el("i", { style: `width:${somaCom(l) / totCom * 100}%;background:${COR_REC[id]}` }) : null; }).filter(Boolean));
  $("recLeg").replaceChildren(...PROPOSTAS.A_RECEBER.map(id => {
    const l = rec.filter(p => p.status === id);
    const b = el("button", { className: "leg" }, [el("i", { style: `background:${COR_REC[id]}` }), el("span", { textContent: NOME_REC[id] }), el("em", { textContent: l.length }), el("b", { textContent: brlC(somaCom(l)) })]);
    b.onclick = () => verClientes(id);
    return b;
  }));

  const per = $("periodo").value;
  const recebidos = LISTA.filter(p => p.status === "comissao_recebida" && noPeriodo(p.recebidoEm || p.statusEm || p.pagoEm, per));
  $("kRecebC").textContent = brlC(somaCom(recebidos)); $("kRecebN").textContent = qtdTxt(recebidos.length);
  const pagos = LISTA.filter(GRUPOS.pagos.f).filter(p => noPeriodo(p.pagoEm || p.statusEm || p.data, per));
  $("kPagoN").textContent = pagos.length; $("kPagoV").textContent = brl(somaRefin(pagos)); $("kPagoC").textContent = brlC(somaCom(pagos));

  const cip = LISTA.filter(GRUPOS.cip.f);
  $("andV").textContent = brl(somaRefin(cip)); $("andN").textContent = cip.length; $("andC").textContent = brlC(somaCom(cip));
  const ok = cip.filter(GRUPOS.cipOk.f), pend = cip.filter(GRUPOS.cipPend.f);
  $("andOkN").textContent = ok.length; $("andOkV").textContent = brl(somaRefin(ok)); $("andOkCom").textContent = brlC(somaCom(ok));
  $("andPendN").textContent = pend.length; $("andPendV").textContent = brl(somaRefin(pend)); $("andPendCom").textContent = brlC(somaCom(pend));
  const nBloq = pend.filter(p => p.beneficio !== "desbloqueado").length, nAnu = pend.filter(p => !p.anuPort).length;
  $("andPendDet").textContent = pend.length ? [nBloq ? `${nBloq} sem benefício liberado` : "", nAnu ? `${nAnu} sem anuência da port.` : ""].filter(Boolean).join(" · ") : "nenhum travado";
  const bloq = cip.filter(p => p.beneficio === "bloqueado").length;
  $("andCipB").textContent = bloq ? `${bloq} com benefício bloqueado` : "nenhum com benefício bloqueado";

  const mesIso = hoje.slice(0, 7);
  const pm = LISTA.filter(p => PROPOSTAS.PAGOS.includes(p.status) && (p.pagoEm || p.statusEm || "").slice(0, 7) === mesIso);
  const meta = Number(CFG.meta) || 1000000, pagoMes = somaRefin(pm);
  const garantido = somaRefin(LISTA.filter(p => ["desbloqueio", "averbado", "averbacao"].includes(p.status)));
  $("pmRefin").textContent = brl(pagoMes); $("pmN").textContent = pm.length; $("pmCom").textContent = brlC(somaCom(pm));
  const pmHoje = pm.filter(p => p.pagoEm === hoje);
  $("pmHoje").textContent = pmHoje.length ? `hoje: ${qtdTxt(pmHoje.length)} · ${brl(somaRefin(pmHoje))}` : "nenhum pago hoje";
  $("metaMes").textContent = new Date().toLocaleDateString("pt-BR", { month: "long" });
  $("metaValor").textContent = brlK(meta);
  $("metaPct").textContent = (pagoMes / meta * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%";
  $("metaBarra").style.width = Math.min(100, pagoMes / meta * 100) + "%";
  $("metaPrev").style.width = Math.max(0, Math.min(100 - pagoMes / meta * 100, garantido / meta * 100)) + "%";
  $("metaFalta").textContent = pagoMes >= meta ? "Meta batida! 🎉" : `Faltam ${brl(meta - pagoMes)} · garantido para pagar ${brl(garantido)}`;

  const mini = (pre, l, txt) => { $(pre + "N").textContent = l.length; $(pre + "V").replaceChildren(el("span", { textContent: txt || brl(somaRefin(l)) }), el("span", { className: "ouro", textContent: brlC(somaCom(l)) })); };
  mini("retHoje", LISTA.filter(GRUPOS.retHoje.f));
  mini("retSem", LISTA.filter(GRUPOS.retSem.f));
  const prevH = LISTA.filter(GRUPOS.prevHoje.f), prevS = LISTA.filter(GRUPOS.prevSem.f);
  const jaVoltou = l => { const n = l.filter(p => !ehCip(p.status)).length; return n === 1 ? " · 1 já voltou" : n ? ` · ${n} já voltaram` : ""; };
  mini("prevHoje", prevH, brl(somaRefin(prevH)) + jaVoltou(prevH));
  mini("prevSem", prevS, brl(somaRefin(prevS)) + jaVoltou(prevS));

  // agenda da CIP
  const ag = cip.filter(p => p.retornoCip).sort((a, b) => a.retornoCip.localeCompare(b.retornoCip));
  const semData = cip.filter(p => !p.retornoCip).length;
  const itensAg = ag.slice(0, 8).map(p => {
    const cls = p.retornoCip < hoje ? " vencida" : p.retornoCip === hoje ? " hoje" : "";
    const d = diasDesde(p.retornoCip);
    const quando = d > 0 ? `atrasado ${d} dia${d > 1 ? "s" : ""}` : d === 0 ? "hoje" : d === -1 ? "amanhã" : `em ${-d} dias`;
    return item(p, el("div", { className: "dia" + cls }, [el("b", { textContent: fmtData(p.retornoCip).slice(0, 5) }), el("small", { textContent: cls === " hoje" ? "hoje" : diaSemana(p.retornoCip) })]),
      [p.bancoOrigem ? "de " + p.bancoOrigem : "", quando, p.beneficio === "bloqueado" ? "bloqueado" : p.beneficio === "desbloqueado" ? "liberado" : ""].filter(Boolean).join(" · "),
      [brl(p.refin), el("small", { className: "ouro", textContent: brlC(com(p).valor) })]);
  });
  if (ag.length > 8) { const b = el("button", { className: "link mais", textContent: `ver os ${cip.length} em CIP ›` }); b.onclick = () => verClientes("cip"); itensAg.push(b); }
  else if (semData) { const b = el("button", { className: "link mais", textContent: `${semData} em CIP sem data de retorno ›` }); b.onclick = () => verClientes("cip"); itensAg.push(b); }
  $("agenda").replaceChildren(...(itensAg.length ? itensAg : [el("p", { className: "vazio", textContent: "Nenhum cliente aguardando CIP." })]));

  // precisa de atenção
  const at = [];
  for (const p of LISTA) {
    if (["cancelado", "comissao_recebida"].includes(p.status)) continue;
    const dSt = diasDesde(p.statusEm);
    if (p.bancoAviso) at.push([1, p, "laranja", I.alerta, "Confira no Quali", p.bancoAviso.replace(/^Confira:\s*/, "")]);
    if (ehCip(p.status) && p.retornoCip && p.retornoCip < hoje) at.push([2, p, "rosa", I.relogio, "Retorno da CIP atrasado", `previsto ${fmtData(p.retornoCip)}`]);
    if (((ehCip(p.status) && p.beneficio === "bloqueado") || p.status === "desbloqueio") && !desbloqDoCliente(p) && mesmoCliente(p).some(x => x.whatsapp)) at.push([3, p, "esmeralda", I.enviar, "Enviar desbloqueio", p.status === "desbloqueio" ? "averbado, falta desbloquear" : "benefício bloqueado"]);
    if (["pendencia", "anexar_doc", "retido"].includes(p.status)) at.push([4, p, (ST[p.status] || {}).cor, I.doc, ST[p.status].nome, dSt ? `há ${dSt} dia${dSt > 1 ? "s" : ""}` : "desde hoje"]);
    if (p.status === "assinatura" && dSt >= 2) at.push([5, p, "amarelo", I.caneta, "Assinatura parada", `há ${dSt} dias`]);
    if (p.status === "ag_anuencia" && !(p.anuPort && p.anuRefin)) at.push([6, p, "fucsia", I.caneta, "Falta anuência", [!p.anuPort ? "port." : "", !p.anuRefin ? "refin." : ""].filter(Boolean).join(" e ")]);
  }
  at.sort((a, b) => a[0] - b[0]);
  const vistos = new Set(), unicos = at.filter(x => { const k = cpfLimpo(x[1]) || x[1].id; if (vistos.has(k)) return false; vistos.add(k); return true; });
  $("atQtd").textContent = unicos.length ? `${unicos.length} cliente${unicos.length > 1 ? "s" : ""}` : "";
  const mostrarTodosAt = painel.todosAt;
  const itensAt = unicos.slice(0, mostrarTodosAt ? 999 : 8).map(([, p, cor, ic, tit, det]) =>
    item(p, svg(ic, "tipo " + cor), `${tit} · ${det}`, [brl(p.refin)]));
  if (unicos.length > 8 && !mostrarTodosAt) { const b = el("button", { className: "link mais", textContent: `ver mais ${unicos.length - 8} ›` }); b.onclick = () => { painel.todosAt = true; painel(); }; itensAt.push(b); }
  $("atencao").replaceChildren(...(itensAt.length ? itensAt : [el("p", { className: "vazio", textContent: "Tudo em dia. Nada parado nem para conferir." })]));

  // gráfico 14 dias
  const dias = Array.from({ length: 14 }, (_, i) => somaDias(hoje, i - 13));
  const porDia = dias.map(d => LISTA.filter(p => dataRet(p) === d));
  const maxN = Math.max(1, ...porDia.map(l => l.length));
  $("grafico").replaceChildren(...dias.map((d, i) => {
    const l = porDia[i];
    const c = el("button", { className: "col" + (d === hoje ? " hj" : ""), title: `${diaSemana(d)} ${fmtData(d).slice(0, 5)}` }, [
      el("span", { className: "n", textContent: l.length || "" }),
      el("div", { className: l.length ? "bar" : "zero", style: l.length ? `height:${l.length / maxN * 100}%` : "" }),
      el("span", { className: "dd", textContent: fmtData(d).slice(0, 2) })]);
    c.onclick = () => aviso(`${diaSemana(d)} ${fmtData(d).slice(0, 5)}: ${l.length ? `${qtdTxt(l.length)} · ${brl(somaRefin(l))}` : "nenhum saldo retornado"}`);
    return c;
  }));
  const tot14 = porDia.flat();
  $("gResumo").replaceChildren(el("span", {}, [el("b", { textContent: qtdTxt(tot14.length) })]), el("span", {}, ["refin ", el("b", { textContent: brl(somaRefin(tot14)) })]),
    el("span", {}, ["comissão ", el("b", { className: "ouro", textContent: brlC(somaCom(tot14)) })]));

  // funil
  const etapas = PROPOSTAS.STATUS.filter(s => s.id !== "cancelado").map(s => ({ s, l: LISTA.filter(p => p.status === s.id) })).filter(x => x.l.length);
  const maxV = Math.max(1, ...etapas.map(x => somaRefin(x.l)));
  $("funil").replaceChildren(...(etapas.length ? etapas.map(({ s, l }) => {
    const b = el("button", { className: "f-l " + s.cor }, [
      el("div", { className: "f-top" }, [el("span", { textContent: s.curto || s.nome }), el("em", { textContent: l.length }), el("b", { textContent: brl(somaRefin(l)) })]),
      el("div", { className: "trilho" }, [el("i", { style: `width:${Math.max(2, somaRefin(l) / maxV * 100)}%` })])]);
    b.onclick = () => verClientes(s.id);
    return b;
  }) : [el("p", { className: "vazio", textContent: "Nenhuma proposta ainda." })]));
  ranking();
}
function item(p, esq, det, dir) {
  const b = el("button", { className: "item" }, [esq, el("div", { className: "txt" }, [el("b", { textContent: p.nome || "-" }), el("small", { textContent: det })]), el("div", { className: "dir" }, dir)]);
  b.onclick = () => abrirFicha(p.id);
  return b;
}

// ranking
const idadeDe = p => {
  if (p.nascimento) { const n = new Date(p.nascimento + "T12:00:00"), h = new Date(); let a = h.getFullYear() - n.getFullYear(); if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) a--; return a; }
  return Number(p.idade) || null;
};
const FAIXAS = [[0, 59, "Até 59 anos"], [60, 64, "60 a 64"], [65, 69, "65 a 69"], [70, 74, "70 a 74"], [75, 79, "75 a 79"], [80, 200, "80 anos ou mais"]];
const faixaDe = p => { const i = idadeDe(p); if (!i) return ""; const f = FAIXAS.find(([a, b]) => i >= a && i <= b); return f ? f[2] : ""; };
const especieDe = p => String(p.especie || "").replace(/^0*(\d+)\s*-\s*/, "$1 - ").trim();
const travado = p => (ehCip(p.status) && !(p.beneficio === "desbloqueado" && p.anuPort)) || p.status === "retido";
function ranking() {
  document.querySelectorAll("#rankAbas button").forEach(b => b.classList.toggle("ativa", b.dataset.r === rankAba));
  const chave = { banco: p => p.bancoOrigem, idade: faixaDe, especie: especieDe }[rankAba];
  const grupos = new Map();
  for (const p of LISTA.filter(p => p.status !== "cancelado")) { const k = chave(p) || ""; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(p); }
  const sem = (grupos.get("") || []).length; grupos.delete("");
  const linhas = [...grupos.entries()].map(([k, l]) => ({ k, l, refin: somaRefin(l), saldo: l.filter(p => dataRet(p)).length, pagos: somaRefin(l.filter(p => PROPOSTAS.PAGOS.includes(p.status))), trava: l.filter(travado).length }))
    .sort((a, b) => b.refin - a.refin);
  if (rankAba === "idade") linhas.sort((a, b) => FAIXAS.findIndex(f => f[2] === a.k) - FAIXAS.findIndex(f => f[2] === b.k));
  const max = Math.max(1, ...linhas.map(x => x.refin));
  const verTodos = ranking.todos || linhas.length <= 8;
  const bMais = el("button", { className: "link mais", textContent: `ver todos os ${linhas.length} ›` }); bMais.onclick = () => { ranking.todos = true; ranking(); };
  $("ranking").replaceChildren(...(linhas.length ? linhas.slice(0, verTodos ? 999 : 8).map((x, i) => el("div", { className: "r-l" }, [
    el("div", { className: "r-top" }, [el("span", { className: "pos", textContent: i + 1 }), el("b", { textContent: x.k }), el("span", { className: "v", textContent: brl(x.refin) })]),
    el("div", { className: "trilho" }, [el("i", { style: `width:${Math.max(2, x.refin / max * 100)}%` })]),
    el("small", { textContent: `${x.l.length} contrato${x.l.length > 1 ? "s" : ""} · saldo retornado ${x.saldo} · pagos ${brlK(x.pagos)}` + (x.trava ? ` · ${x.trava} travado${x.trava > 1 ? "s" : ""} na CIP` : "") }),
  ])) : [el("p", { className: "vazio", textContent: "Ainda sem dados para este ranking." })]),
  ...(verTodos ? [] : [bMais]),
  ...(sem ? [el("p", { className: "mut", style: "margin:8px 0 0", textContent: `${sem} sem essa informação` })] : []));
}
document.querySelectorAll("#rankAbas button").forEach(b => b.onclick = () => { rankAba = b.dataset.r; ranking(); });
$("periodo").onchange = () => { try { localStorage.setItem("perfectaCelPer", $("periodo").value); } catch (e) {} painel(); };
try { const v = localStorage.getItem("perfectaCelPer"); if (v) $("periodo").value = v; } catch (e) {}

// ---------------------------------------------------------------- clientes
function seloStatus(p) { const s = ST[p.status] || { nome: p.status, cor: "cinza" }; return el("span", { className: "selo " + s.cor, textContent: s.curto || s.nome }); }
function cartao(p) {
  const c = com(p);
  const topo = el("div", { className: "c-topo" }, [el("b", { className: "c-nome", textContent: p.nome || "-" }), seloStatus(p)]);
  const info = el("div", { className: "c-info" });
  if (cpfLimpo(p)) info.append(el("span", { className: "cpf" }, [fmtCpf(p.cpf), botaoCopiar(cpfLimpo(p), "Copiar CPF")]));
  if (p.whatsapp) { const a = el("a", { className: "zap", href: linkZap(p.whatsapp), target: "_blank", rel: "noopener" }, [svg(I.zap), fmtZap(p.whatsapp)]); a.onclick = e => e.stopPropagation(); info.append(a); }
  const extra = [p.bancoOrigem ? "de " + p.bancoOrigem : "", p.data ? "digitado " + fmtData(p.data).slice(0, 5) : ""];
  if (ehCip(p.status)) extra.push(p.retornoCip ? "retorno " + fmtData(p.retornoCip).slice(0, 5) : "sem data de retorno", p.beneficio === "bloqueado" ? "bloqueado" : p.beneficio === "desbloqueado" ? "liberado" : "");
  const d = diasDesde(p.statusEm);
  if (d != null && !["pago", "comissao_recebida", "cancelado"].includes(p.status)) extra.push(d === 0 ? "neste status desde hoje" : `há ${d} dia${d > 1 ? "s" : ""} no status`);
  if (PROPOSTAS.PAGOS.includes(p.status) && p.pagoEm) extra.push("pago " + fmtData(p.pagoEm).slice(0, 5));
  const valores = el("div", { className: "c-val" }, [
    el("div", {}, [el("small", { textContent: "Parcela" }), el("b", { textContent: brl(p.parcela) })]),
    el("div", {}, [el("small", { textContent: "Refin" }), el("b", { textContent: brl(p.refin) })]),
    el("div", {}, [el("small", { textContent: "Comissão" }), el("b", { className: "ouro", textContent: brlC(c.valor) })]),
  ]);
  const card = el("div", { className: "cliente" + (p.bancoAviso ? " confira" : ""), tabIndex: 0, role: "button" }, [topo, info, el("small", { className: "c-extra", textContent: extra.filter(Boolean).join(" · ") }), valores]);
  card.onclick = () => abrirFicha(p.id);
  card.onkeydown = e => { if (e.key === "Enter") abrirFicha(p.id); };
  return card;
}
let LIMITE = 60;
function desenharLista() {
  const conta = id => LISTA.filter(p => doGrupo(id, p)).length;
  const nomeF = id => GRUPOS[id] ? GRUPOS[id].nome : (ST[id] ? ST[id].curto || ST[id].nome : id);
  const corF = id => GRUPOS[id] ? GRUPOS[id].cor : (ST[id] || {}).cor;
  const PRIORITARIOS = ["anexar_doc", "assinatura", "averbacao", "desbloqueio"];
  const OUTROS = ["cip", "cipOk", "cipPend", "em_analise", "ag_anuencia", "saldo_retornado", "averbado", "pendencia", "retido", "receber", "pagosMes", "pago", "comissao_recebida", "pagos", "retSem", "retHoje", "prevHoje", "prevSem", "cancelado"];
  const visiveis = ["todos", ...PRIORITARIOS, ...(filtroStatus !== "todos" && !PRIORITARIOS.includes(filtroStatus) ? [filtroStatus] : [])];
  const chip = id => {
    const b = el("button", { className: "chip " + (id === "todos" ? "" : corF(id) || "") + (filtroStatus === id ? " ativa" : "") }, [id === "todos" ? "Todos" : nomeF(id), el("em", { textContent: id === "todos" ? LISTA.length : conta(id) })]);
    b.onclick = () => { filtroStatus = id; maisFiltros = false; LIMITE = 60; desenharLista(); };
    return b;
  };
  const bMais = el("button", { className: "chip mais-f" + (maisFiltros ? " ativa" : ""), textContent: maisFiltros ? "menos" : "mais ⋯" });
  bMais.onclick = () => { maisFiltros = !maisFiltros; desenharLista(); };
  $("chips").replaceChildren(...visiveis.map(chip), bMais, ...(maisFiltros ? OUTROS.filter(id => id !== filtroStatus && conta(id) > 0).map(chip) : []));

  const bancos = [...new Set(LISTA.map(p => p.bancoOrigem).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const sel = $("fBancoFiltro");
  sel.replaceChildren(el("option", { value: "", textContent: "Todos os bancos" }), ...bancos.map(b => el("option", { value: b, textContent: `${b} (${LISTA.filter(p => p.bancoOrigem === b).length})` })),
    ...(LISTA.some(p => !p.bancoOrigem) ? [el("option", { value: "-", textContent: "Sem banco informado" })] : []));
  sel.value = filtroBanco; if (sel.value !== filtroBanco) { filtroBanco = ""; sel.value = ""; }
  $("fPeriodoCli").value = filtroPerCli;
  $("listaBancos").replaceChildren(...bancos.map(b => el("option", { value: b })));

  const q = $("busca").value.trim().toLowerCase(), qd = q.replace(/\D/g, "");
  $("ordemSeta").textContent = ordemRecente ? "↓" : "↑";
  $("btnOrdem").title = ordemRecente ? "Mais recentes primeiro" : "Mais antigos primeiro";
  const lista = (ordemRecente ? LISTA.slice() : LISTA.slice().reverse())
    .filter(p => filtroStatus === "todos" || doGrupo(filtroStatus, p))
    .filter(p => !filtroBanco || (filtroBanco === "-" ? !p.bancoOrigem : p.bancoOrigem === filtroBanco))
    .filter(p => !filtroPerCli || noPeriodo(p.data, filtroPerCli))
    .filter(p => !q || (p.nome || "").toLowerCase().includes(q) || (p.bancoOrigem || "").toLowerCase().includes(q) || (qd && (String(p.cpf || "").includes(qd) || String(p.proposta || "").includes(qd) || String(p.whatsapp || "").includes(qd))));
  $("btnLimpar").hidden = !(filtroStatus !== "todos" || filtroBanco || filtroPerCli || q);
  $("resumoLista").replaceChildren(el("span", {}, [el("b", { textContent: lista.length }), lista.length === 1 ? " cliente" : " clientes"]),
    el("span", {}, ["refin ", el("b", { textContent: brl(somaRefin(lista)) })]),
    el("span", {}, ["comissão ", el("b", { className: "ouro", textContent: brlC(somaCom(lista)) })]));
  const itens = lista.slice(0, LIMITE).map(cartao);
  if (lista.length > LIMITE) { const b = el("button", { className: "sec largo", textContent: `Mostrar mais ${Math.min(60, lista.length - LIMITE)} de ${lista.length - LIMITE}` }); b.onclick = () => { LIMITE += 60; desenharLista(); }; itens.push(b); }
  $("lista").replaceChildren(...(itens.length ? itens : [el("p", { className: "vazio", textContent: LISTA.length ? "Nenhum cliente com esse filtro." : "Nenhum cliente ainda." })]));
}
$("busca").oninput = () => { LIMITE = 60; desenharLista(); };
$("fBancoFiltro").onchange = () => { filtroBanco = $("fBancoFiltro").value; desenharLista(); };
$("fPeriodoCli").onchange = () => { filtroPerCli = $("fPeriodoCli").value; desenharLista(); };
$("btnLimpar").onclick = () => { filtroStatus = "todos"; filtroBanco = ""; filtroPerCli = ""; $("busca").value = ""; desenharLista(); };
$("btnOrdem").onclick = () => { ordemRecente = !ordemRecente; chrome.storage.local.set({ dashOrdemRecente: ordemRecente }); desenharLista(); };
$("btnFiltros").onclick = () => { $("filtrosExtra").hidden = !$("filtrosExtra").hidden; $("btnFiltros").classList.toggle("ativa", !$("filtrosExtra").hidden); };

// ---------------------------------------------------------------- ficha do cliente
function abrirFolha(id) { $(id).classList.add("aberta"); $(id).setAttribute("aria-hidden", "false"); $("fundo").classList.add("aberta"); document.body.classList.add("travado"); }
function fecharFolhas() { fichaId = null; document.querySelectorAll(".folha").forEach(f => { f.classList.remove("aberta"); f.setAttribute("aria-hidden", "true"); }); $("fundo").classList.remove("aberta"); document.body.classList.remove("travado"); }
$("fundo").onclick = fecharFolhas;
// arrastar a folha para baixo fecha
document.querySelectorAll(".folha .alca").forEach(a => {
  let y0 = null; const f = a.parentElement;
  a.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; }, { passive: true });
  a.addEventListener("touchmove", e => { if (y0 == null) return; const dy = Math.max(0, e.touches[0].clientY - y0); f.style.transform = `translateY(${dy}px)`; }, { passive: true });
  a.addEventListener("touchend", e => { const dy = e.changedTouches[0].clientY - (y0 || 0); f.style.transform = ""; y0 = null; if (dy > 80) fecharFolhas(); });
  a.onclick = fecharFolhas;
});
function abrirFicha(id) { fichaId = id; desenharFicha(); abrirFolha("ficha"); $("ficha").scrollTop = 0; }
const campo = (rot, valor, extra) => el("div", { className: "campo" }, [el("small", { textContent: rot }), el("div", {}, [valor == null || valor === "" ? "—" : valor, extra])]);
async function salvarP(p, mud) { const atual = LISTA.find(x => x.id === p.id) || p; Object.assign(atual, mud); await PROPOSTAS.salvar(atual); aviso("Salvo"); }
function desenharFicha() {
  if (!fichaId) return;
  const p = LISTA.find(x => x.id === fichaId);
  if (!p) { fecharFolhas(); return; }
  const c = com(p);
  const fechar = el("button", { className: "ic sec", ariaLabel: "Fechar" }, [svg(I.x)]); fechar.onclick = fecharFolhas;

  // status (o que mais se usa no celular)
  const s = el("select", { className: "sel-status " + ((ST[p.status] || {}).cor || ""), ariaLabel: "Status" });
  PROPOSTAS.STATUS.forEach(o => s.append(el("option", { value: o.id, textContent: o.nome, selected: o.id === p.status })));
  s.onchange = async () => { await PROPOSTAS.mudarStatus(p, s.value); aviso("Status: " + ST[s.value].nome); };
  const blocoSt = el("div", { className: "f-sec" }, [el("h4", { textContent: "Status" }), s]);
  if (ehCip(p.status)) {
    const ret = el("input", { type: "date", value: p.retornoCip || "", ariaLabel: "Retorno da CIP" });
    ret.onchange = () => salvarP(p, { retornoCip: ret.value });
    const b = p.beneficio;
    const ben = el("button", { className: "benef " + (b || "nada") }, [el("i"), b === "bloqueado" ? "Benefício bloqueado" : b === "desbloqueado" ? "Benefício liberado" : "Benefício: não informado"]);
    ben.onclick = () => salvarP(p, { beneficio: b === "bloqueado" ? "desbloqueado" : "bloqueado", beneficioFonte: "manual", beneficioEm: new Date().toISOString(), beneficioTexto: undefined });
    blocoSt.append(el("div", { className: "lado" }, [el("label", { className: "ret" }, [svg(I.cal), el("span", { textContent: "Retorno da CIP" }), ret]), ben]));
  }
  const anu = el("div", { className: "anu" });
  [["anuPort", "Anuência port."], ["anuRefin", "Anuência refin."]].forEach(([k, rot]) => {
    const b = el("button", { className: p[k] ? "feita" : "" }, [el("i", { textContent: p[k] ? "✓" : "" }), rot]);
    b.onclick = () => salvarP(p, { [k]: !p[k], [k + "Fonte"]: "manual" });
    anu.append(b);
  });
  blocoSt.append(anu);
  if (p.statusBanco) blocoSt.append(el("p", { className: "mut", textContent: `Quali: ${p.statusBanco}${p.atualizadoBanco ? " · conferido " + fmtQuando(p.atualizadoBanco) : ""}` }));
  if (p.bancoAviso) blocoSt.append(el("p", { className: "alerta-txt", textContent: p.bancoAviso }));

  const acoes = el("div", { className: "f-acoes" });
  if (p.whatsapp) acoes.append(el("a", { className: "btn zapbtn", href: linkZap(p.whatsapp), target: "_blank", rel: "noopener" }, [svg(I.zap), "WhatsApp"]));
  if (cpfLimpo(p)) { const b = el("button", { className: "sec" }, [svg(I.copiar), "Copiar CPF"]); b.onclick = () => copiarTexto(cpfLimpo(p)); acoes.append(b); }
  if (p.link && /^https?:\/\//i.test(p.link)) acoes.append(el("a", { className: "btn sec", href: p.link, target: "_blank", rel: "noopener" }, [svg(I.link), "Proposta"]));

  const outras = LISTA.filter(x => x.id !== p.id && cpfLimpo(x) && cpfLimpo(x) === cpfLimpo(p));
  const pos = PROPOSTAS.POS_CIP.includes(p.status);
  const marcos = [["Digitado", p.data, true], [`No status atual`, p.statusEm, true],
    ...(ehCip(p.status) || p.retornoCip ? [["Retorno previsto da CIP", p.retornoCip, pos]] : []),
    ["Saldo retornado", dataRet(p), !!dataRet(p)],
    ["Pago", PROPOSTAS.PAGOS.includes(p.status) ? p.pagoEm : "", PROPOSTAS.PAGOS.includes(p.status)],
    ...(desbloqDoCliente(p) ? [["Mensagem de desbloqueio enviada", desbloqDoCliente(p).slice(0, 10), true]] : [])]
    .sort((a, b) => (a[1] ? 0 : 1) - (b[1] ? 0 : 1) || String(a[1]).localeCompare(String(b[1])));

  const rodape = el("div", { className: "f-acoes fim" });
  const bEd = el("button", { className: "sec", textContent: "Editar dados" }); bEd.onclick = () => abrirForm(p); rodape.append(bEd);
  if (p.status === "pago") { const b = el("button", { textContent: "Marcar comissão recebida" }); b.onclick = async () => { await PROPOSTAS.mudarStatus(p, "comissao_recebida"); aviso("Comissão recebida"); }; rodape.append(b); }

  $("fichaCorpo").replaceChildren(
    el("div", { className: "f-cab" }, [el("h3", { textContent: p.nome || "-" }), fechar]),
    acoes, blocoSt,
    el("div", { className: "f-sec" }, [el("h4", { textContent: "Valores" }), el("div", { className: "campos" }, [
      campo("Parcela", brl(p.parcela)), campo("Valor do refin", brl(p.refin)),
      campo("Saldo devedor", brl(p.saldo)), campo("Troco", brl(p.liberado)),
      campo("Comissão", el("b", { className: "ouro", textContent: brlC(c.valor) })), campo("Taxa", ocultar ? "•••" : pct(c.taxa) + (c.manual ? " (própria)" : c.mista ? " (por contrato)" : " (automática)"), botaoTaxa(p)),
    ])]),
    el("div", { className: "f-sec" }, [el("h4", { textContent: "Cliente" }), el("div", { className: "campos" }, [
      campo("CPF", cpfLimpo(p) ? fmtCpf(p.cpf) : "", cpfLimpo(p) ? botaoCopiar(cpfLimpo(p), "Copiar CPF") : null),
      campo("WhatsApp", p.whatsapp ? fmtZap(p.whatsapp) : "", p.whatsapp ? botaoCopiar(String(p.whatsapp).replace(/\D/g, ""), "Copiar número") : null),
      campo("Portando de", p.bancoOrigem || ""), campo("Contrato de origem", p.contratoOrigem || ""),
      campo("Idade", idadeDe(p) ? `${idadeDe(p)} anos` : ""), campo("Benefício", especieDe(p)),
      campo("Proposta", p.proposta || "", p.proposta ? botaoCopiar(p.proposta, "Copiar proposta") : null),
      campo("Contrato no Quali", p.contratoRefin || p.contratoBanco || ""),
    ])]),
    el("div", { className: "f-sec" }, [el("h4", { textContent: "Andamento" }), el("div", { className: "tempo" }, marcos.map(([t, d, ok]) => el("div", { className: "lt" + (ok ? " ok" : "") }, [el("i"), el("span", { textContent: t }), el("span", { textContent: d ? fmtData(d) : "—" })])))]),
    ...(outras.length ? [el("div", { className: "f-sec" }, [el("h4", { textContent: `Outros contratos deste CPF (${outras.length})` }),
      ...outras.map(o => item(o, el("div", { className: "dia" }, [el("b", { textContent: fmtData(o.data).slice(0, 5) }), el("small", { textContent: (o.data || "").slice(0, 4) })]), `Parcela ${brl(o.parcela)} · ${(ST[o.status] || {}).nome || o.status}`, [brl(o.refin)]))])] : []),
    rodape,
  );
}

// ---------------------------------------------------------------- comissão de um cliente (porcentagem própria = p.taxaManual, a mesma do computador)
const numBr = t => { t = String(t || "").replace(/[^\d,.-]/g, ""); if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); return Math.round((parseFloat(t) || 0) * 100) / 100; };
const fmtNum = v => (Number(v) || 0) ? Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
function botaoTaxa(p) { const b = el("button", { className: "copiar", title: "Mudar a comissão", ariaLabel: "Mudar a comissão" }, [svg(I.caneta)]); b.onclick = e => { e.stopPropagation(); abrirTaxa(p); }; return b; }
let taxaDe = null;
function previaTaxa() {
  const p = taxaDe; if (!p) return;
  const t = numBr($("tTaxa").value);
  $("tRefin").textContent = brl(p.refin);
  $("tCom").textContent = brlC(com({ ...p, taxaManual: t || 0 }).valor);
}
function abrirTaxa(p) {
  taxaDe = p;
  $("tNome").textContent = `${p.nome || "-"} · parcela ${brl(p.parcela)}`;
  $("tTaxa").value = p.taxaManual ? fmtNum(p.taxaManual) : "";
  $("tTaxa").placeholder = "automática: " + pct(com({ ...p, taxaManual: 0 }).taxa);
  const usadas = [...new Set([CFG.taxaAlta, CFG.taxaBaixa, ...LISTA.map(x => Number(x.taxaManual) || 0)].filter(Boolean))].sort((a, b) => b - a).slice(0, 6);
  $("tRapidas").replaceChildren(...usadas.map(v => { const b = el("button", { type: "button", className: "chip", textContent: pct(v) }); b.onclick = () => { $("tTaxa").value = fmtNum(v); previaTaxa(); }; return b; }));
  const outras = mesmoCliente(p).filter(x => x.id !== p.id && x.status !== "cancelado");
  $("tTodosL").hidden = !outras.length; $("tTodos").checked = false;
  $("tTodosTxt").textContent = `Usar também nas outras ${outras.length} parcela${outras.length > 1 ? "s" : ""} deste CPF`;
  $("tErro").textContent = "";
  previaTaxa();
  $("janelaTaxa").showModal();
}
$("tTaxa").oninput = previaTaxa;
$("tCancelar").onclick = () => $("janelaTaxa").close();
async function gravarTaxa(valor) {
  const p = taxaDe; if (!p) return;
  const alvos = [p, ...($("tTodos").checked ? mesmoCliente(p).filter(x => x.id !== p.id && x.status !== "cancelado") : [])];
  for (const x of alvos) await salvarP(x, { taxaManual: valor });
  $("janelaTaxa").close();
  aviso(valor ? `Comissão em ${pct(valor)}` + (alvos.length > 1 ? ` em ${alvos.length} parcelas` : "") : "Comissão voltou para a regra automática");
}
$("formTaxa").onsubmit = async e => {
  e.preventDefault();
  const v = numBr($("tTaxa").value);
  if (!v) return gravarTaxa(0);
  if (v < 0.1 || v > 20) { $("tErro").textContent = "Coloque uma porcentagem entre 0,1 e 20."; return; }
  gravarTaxa(v);
};
$("tAuto").onclick = () => gravarTaxa(0);

// regra geral (dashCfg, a mesma "Regra da comissão" do computador)
$("btnRegra").onclick = () => {
  $("rLimite").value = fmtNum(CFG.limite); $("rAlta").value = fmtNum(CFG.taxaAlta); $("rBaixa").value = fmtNum(CFG.taxaBaixa); $("rMeta").value = fmtNum(CFG.meta || 1000000);
  $("rErro").textContent = ""; $("janelaRegra").showModal();
};
$("rCancelar").onclick = () => $("janelaRegra").close();
$("formRegra").onsubmit = async e => {
  e.preventDefault();
  const novo = { ...CFG, limite: numBr($("rLimite").value), taxaAlta: numBr($("rAlta").value), taxaBaixa: numBr($("rBaixa").value), meta: numBr($("rMeta").value) || 1000000 };
  if (!novo.limite || !novo.taxaAlta || !novo.taxaBaixa) { $("rErro").textContent = "Preencha os três primeiros valores."; return; }
  await PROPOSTAS.salvarCfg(novo);
  $("janelaRegra").close(); aviso("Regra da comissão salva");
};

// editar
function abrirForm(p) {
  editando = p;
  $("eNome").value = p.nome || ""; $("eZap").value = p.whatsapp ? fmtZap(p.whatsapp) : ""; $("eBanco").value = p.bancoOrigem || "";
  $("eProposta").value = p.proposta || ""; $("eRetorno").value = p.retornoCip || ""; $("ePago").value = p.pagoEm || "";
  $("ePagoL").hidden = !PROPOSTAS.PAGOS.includes(p.status);
  $("eTaxa").value = p.taxaManual ? fmtNum(p.taxaManual) : "";
  $("eErro").textContent = "";
  $("janela").showModal();
}
$("eCancelar").onclick = () => $("janela").close();
$("form").onsubmit = async e => {
  e.preventDefault();
  if (!editando) return;
  if (!$("eNome").value.trim()) { $("eErro").textContent = "Preencha o nome."; return; }
  const mud = { nome: $("eNome").value.trim(), whatsapp: $("eZap").value.replace(/\D/g, ""), bancoOrigem: PROPOSTAS.nomeBanco($("eBanco").value), proposta: $("eProposta").value.trim(), retornoCip: $("eRetorno").value, taxaManual: numBr($("eTaxa").value) || 0 };
  if (mud.taxaManual && (mud.taxaManual < 0.1 || mud.taxaManual > 20)) { $("eErro").textContent = "A comissão precisa ficar entre 0,1 e 20%."; return; }
  if (PROPOSTAS.PAGOS.includes(editando.status) && $("ePago").value && $("ePago").value !== editando.pagoEm) Object.assign(mud, { pagoEm: $("ePago").value, pagoHora: undefined, pagoFonte: "manual" });
  await salvarP(editando, mud);
  $("janela").close();
};

// ---------------------------------------------------------------- topo: nuvem, olhinho, menu
function pintarSinc(e) {
  const t = $("sincTxt");
  if (e.erro) { t.textContent = "sem conexão · " + (e.quando ? fmtQuando(e.quando).slice(-5) : ""); t.className = "falha"; t.title = e.erro; }
  else if (e.quando) { t.textContent = (NUVEM.pendentes() ? "enviando…" : "atualizado " + new Date(e.quando).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })); t.className = "ok"; t.title = ""; }
}
NUVEM.aoMudarEstado(pintarSinc);
$("btnSinc").onclick = async () => { $("btnSinc").classList.add("gira"); const r = await NUVEM.sincronizar(); $("btnSinc").classList.remove("gira"); aviso(r.ok ? "Atualizado" : (r.erro || "Não deu para atualizar")); };
$("btnOlho").onclick = () => { ocultar = !ocultar; chrome.storage.local.set({ dashOcultar: ocultar }); desenhar(); };
$("btnMenu").onclick = () => { $("menuInfo").textContent = `${LISTA.length} clientes · regra: saldo ≥ ${brl(CFG.limite)} = ${pct(CFG.taxaAlta)}, abaixo ${pct(CFG.taxaBaixa)}`; abrirFolha("menu"); };
$("btnComoInstalar").onclick = () => { $("comoInstalar").hidden = !$("comoInstalar").hidden; };
$("btnSair").onclick = () => { if (!confirm("Desconectar este celular? Para voltar, cole o código de conexão de novo.")) return; avDesligar().catch(() => {}).finally(() => { NUVEM.desconectar(); location.reload(); }); };

// ---------------------------------------------------------------- atualizar pelo Quali (na nuvem, sem PC)
// O botão só manda a nuvem começar. A nuvem consulta 1 cliente a cada 10 s sozinha: pode fechar o app ou desligar a tela.
// Aqui só mostramos o andamento enquanto o app está aberto.
let qualiTimer = null, qualiUltEstado = "";
async function nuvemChamar(funcao, corpo) {
  const c = NUVEM.config();
  if (!c) throw new Error("Conecte o celular na nuvem primeiro");
  let r;
  try {
    r = await fetch(`${c.url}/functions/v1/${funcao}`, { method: "POST", cache: "no-store",
      headers: { apikey: c.chave, "x-conta": c.conta, "Content-Type": "application/json", ...(/^eyJ/.test(c.chave) ? { Authorization: "Bearer " + c.chave } : {}) },
      body: JSON.stringify(corpo) });
  } catch (e) { throw new Error("Sem internet"); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `Erro da nuvem (${r.status})`);
  return j;
}
const qualiChamar = acao => nuvemChamar("quali-busca", { acao });
function qualiMostrar(e) {
  if (!e || !e.estado) { $("qualiFaixa").hidden = true; return; }
  const rodando = e.estado === "rodando";
  $("qualiFaixa").hidden = false;
  $("qualiTxt").textContent = rodando ? `${e.texto || "Atualizando…"}  ·  pode fechar o app` : e.texto;
  $("btnQualiParar").textContent = rodando ? "Parar" : "Fechar";
  ["btnQualiCli", "btnQualiMenu"].forEach(id => $(id).disabled = rodando);
  const quando = e.atualizado ? new Date(e.atualizado).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
  $("qualiUltima").textContent = rodando ? `Rodando na nuvem: ${e.pos || 0}/${e.total || 0}` : `Última (${quando}): ${e.texto || ""}`;
}
async function qualiAcompanhar() {
  clearTimeout(qualiTimer);
  if (!NUVEM.config() || document.visibilityState !== "visible") return;
  let e = null;
  try { e = await qualiChamar("estado"); } catch (x) { return; }
  // terminou enquanto você olhava (ou fora): mostra o resumo e puxa os clientes novos
  if (e.estado && e.estado !== "rodando" && qualiUltEstado === "rodando") NUVEM.sincronizar();
  if (e.estado === "rodando" || qualiUltEstado === "rodando" || !$("qualiFaixa").hidden) qualiMostrar(e);
  else if (e.estado) $("qualiUltima").textContent = `Última: ${e.texto || ""}`;
  qualiUltEstado = e.estado || "";
  if (e.estado === "rodando") { NUVEM.sincronizar(); qualiTimer = setTimeout(qualiAcompanhar, 5000); }
}
async function atualizarQuali() {
  fecharFolhas();
  ["btnQualiCli", "btnQualiMenu"].forEach(id => $(id).disabled = true);
  $("qualiFaixa").hidden = false; $("qualiTxt").textContent = "Mandando a nuvem começar…"; $("btnQualiParar").textContent = "Parar";
  try {
    const e = await qualiChamar("iniciar");
    qualiUltEstado = "rodando"; qualiMostrar(e);
    aviso("Começou na nuvem. Pode fechar o app.");
    qualiTimer = setTimeout(qualiAcompanhar, 4000);
  } catch (x) {
    $("qualiTxt").textContent = "Não deu para começar: " + x.message; $("btnQualiParar").textContent = "Fechar";
    ["btnQualiCli", "btnQualiMenu"].forEach(id => $(id).disabled = false);
  }
}
$("btnQualiCli").onclick = atualizarQuali;
$("btnQualiMenu").onclick = atualizarQuali;
$("btnQualiParar").onclick = async () => {
  if ($("btnQualiParar").textContent === "Parar") {
    $("qualiTxt").textContent = "Parando depois deste cliente…";
    try { qualiMostrar(await qualiChamar("parar")); } catch (x) { aviso(x.message); }
    qualiTimer = setTimeout(qualiAcompanhar, 3000);
  } else { $("qualiFaixa").hidden = true; }
};
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") qualiAcompanhar(); });
$("qualiUltima").textContent = "A nuvem consulta o Quali sozinha, 1 cliente a cada 10 s. Não precisa do PC nem do celular ligado.";
setTimeout(qualiAcompanhar, 1500);

// ---------------------------------------------------------------- cobrança de assinatura (ManyChat, na nuvem)
let cobr = null;
const semAc = t => String(t || "").normalize("NFD").replace(/[^a-zA-Z0-9 ]/g, "").toLowerCase();
function cobrPintar(e) {
  cobr = e;
  $("cPasso1").hidden = !!e.temChave; $("cPasso2").hidden = !e.temChave;
  if (!e.temChave) { $("cInfo").textContent = "Comece colando a chave do ManyChat."; return; }
  const fl = [...e.fluxos].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  [["cFluxo1", e.ns1, /vai assinar/], ["cFluxo2", e.ns2, /interacao 111/]].forEach(([id, ns, re]) => {
    const sug = fl.find(f => re.test(semAc(f.nome)));
    $(id).replaceChildren(el("option", { value: "", textContent: "Escolha…" }), ...fl.map(f => el("option", { value: f.ns, textContent: f.nome })));
    $(id).value = ns || (sug ? sug.ns : "");
  });
  $("cAutos").hidden = !!e.porTag;   // por tag: quem escolhe a mensagem é a automação do ManyChat
  if (e.tel && !$("cTel").value) $("cTel").value = e.tel;
  $("cLigar").textContent = e.ligado ? "Desligar" : `Ligar e mandar para ${e.naVez} cliente${e.naVez === 1 ? "" : "s"}`;
  $("cLigar").disabled = !e.ligado && !e.testado;
  const partes = [`${e.enviados1} receberam o 1º`, `${e.enviados2} receberam o 2º`, `${e.responderam} responderam`];
  if (e.naoAchou) partes.push(`${e.naoAchou} não achei no ManyChat`);
  if (e.descadastrados) partes.push(`${e.descadastrados} descadastrados do WhatsApp`);
  if (e.falhas) partes.push(`${e.falhas} com falha`);
  if (e.semSaldo) partes.push("ManyChat sem saldo na carteira: recarregue, eu tento de novo de hora em hora");
  if (e.ligado && !e.etapa2) partes.push("o 2º envio e o cancelamento ainda não estão ativos");
  $("cInfo").textContent = (e.ligado ? "Ligada, das 7h às 18h30." : "Desligada.") + (e.enviados1 || e.ligado ? " " + partes.join(", ") + "." : "");
}
async function cobrChamar(corpo, ok) {
  const bts = [...$("janelaCobr").querySelectorAll("button:not(#cFechar)")].map(b => [b, b.disabled]);
  bts.forEach(([b]) => b.disabled = true); $("cErro").textContent = "";
  let e = null;
  try { e = await nuvemChamar("cobranca-assinatura", corpo); } catch (x) { $("cErro").textContent = x.message; }
  bts.forEach(([b, d]) => b.disabled = d);
  if (e) { cobrPintar(e); if (ok) aviso(ok); }
  return e;
}
$("btnCobr").onclick = () => { fecharFolhas(); $("cInfo").textContent = "Carregando…"; $("cPasso1").hidden = $("cPasso2").hidden = true; $("janelaCobr").showModal(); cobrChamar({ acao: "painel" }); };
$("cFechar").onclick = () => $("janelaCobr").close();
$("cSalvarChave").onclick = async () => { if (await cobrChamar({ acao: "chave", chave: $("cChave").value }, "Chave salva")) $("cChave").value = ""; };
$("cTrocar").onclick = () => { $("cPasso1").hidden = false; $("cChave").focus(); };
$("cEscolher").onclick = () => cobrChamar({ acao: "escolher", ns1: $("cFluxo1").value, ns2: $("cFluxo2").value }, "Automações salvas");
const cobrTeste = etapa => cobrChamar({ acao: "teste", etapa, tel: $("cTel").value, nome: $("cNome").value }, "Teste enviado, veja seu WhatsApp");
$("cTeste1").onclick = () => cobrTeste(1);
$("cTeste2").onclick = () => cobrTeste(2);
$("cLigar").onclick = () => {
  if (cobr.ligado) return cobrChamar({ acao: "ligar", ligado: false }, "Desligada");
  if (confirm(`Mandar o 1º template para ${cobr.naVez} cliente(s) e deixar ligado? Cada envio é cobrado pelo WhatsApp.`)) cobrChamar({ acao: "ligar", ligado: true }, "Ligada");
};

// ---------------------------------------------------------------- avisos no celular quando o robô para (função "aviso" da nuvem)
const podeAvisar = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const avInscricao = async () => podeAvisar() ? (await navigator.serviceWorker.ready).pushManager.getSubscription() : null;
const avAparelho = () => (navigator.userAgent.match(/\(([^)]*)\)/) || ["", ""])[1].slice(0, 60);
const avMandar = s => { const j = s.toJSON(); return nuvemChamar("aviso", { acao: "inscrever", endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, aparelho: avAparelho() }); };
const b64Bytes = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
function avPintar(e) {
  $("avLigar").disabled = false; $("avLigar").textContent = e.ligado ? "Desligar neste celular" : "Ligar avisos"; $("avLigar").classList.toggle("sec", !!e.ligado);
  $("avLigar").dataset.ligado = e.ligado ? "1" : ""; $("avTestar").hidden = !e.ligado;
  $("avEstado").textContent = e.ligado ? "Ligado neste celular." : "Desligado neste celular.";
  $("avRobos").replaceChildren(...(e.robos || []).map(r => {
    const p = e.problemas.filter(x => x.pc === r.pc).map(x => x.titulo), min = Math.max(0, Math.round((new Date(e.agora) - new Date(r.visto)) / 60000));
    return el("p", { className: "mut", textContent: `${r.nome || "Computador"}: ${p.length ? p.join(", ") : r.rodando ? "robô rodando" : "robô pausado"} · ${min < 2 ? "sinal agora" : min < 120 ? `último sinal há ${min} min` : `último sinal ${fmtQuando(r.visto)}`}` });
  }));
}
async function avFazer(fn, ok) {
  $("avErro").textContent = ""; $("avLigar").disabled = $("avTestar").disabled = true;
  try { avPintar(await fn()); if (ok) aviso(ok); } catch (x) { $("avErro").textContent = x.message; }
  $("avLigar").disabled = $("avTestar").disabled = false;
}
async function avLigar() {
  if (!podeAvisar()) throw new Error("Este navegador não aceita avisos. Abra pelo Chrome do Android.");
  if (await Notification.requestPermission() !== "granted") throw new Error("O celular bloqueou as notificações. Toque no cadeado ao lado do endereço › Permissões › Notificações › Permitir. No app instalado, vá em Configurações do Android › Apps › Perfecta › Notificações.");
  const { chave } = await nuvemChamar("aviso", { acao: "chave" }), sw = await navigator.serviceWorker.ready;
  let s;
  try { s = await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64Bytes(chave) }); }
  catch (e) { throw new Error("O celular não conseguiu ligar os avisos. Confira a internet e tente de novo."); }
  return avMandar(s);
}
async function avDesligar() {
  const s = await avInscricao(), e = await nuvemChamar("aviso", { acao: "sair", endpoint: s ? s.endpoint : "" });
  if (s) await s.unsubscribe();
  return e;
}
$("btnAvisos").onclick = () => { fecharFolhas(); $("avEstado").textContent = "Carregando…"; $("janelaAvisos").showModal();
  avFazer(async () => { const s = await avInscricao(); return nuvemChamar("aviso", { acao: "estado", endpoint: s ? s.endpoint : "" }); }); };
$("avFechar").onclick = () => $("janelaAvisos").close();
$("avLigar").onclick = () => $("avLigar").dataset.ligado ? avFazer(avDesligar, "Avisos desligados") : avFazer(avLigar, "Avisos ligados");
$("avTestar").onclick = () => avFazer(async () => nuvemChamar("aviso", { acao: "testar", endpoint: (await avInscricao() || {}).endpoint }), "Teste enviado");
// o endereço do aviso pode mudar com o tempo: ao abrir o app, manda o atual de novo
const avRenovar = async () => { try { const s = await avInscricao(); if (s && NUVEM.conectado() && Notification.permission === "granted") await avMandar(s); } catch (e) {} };

// ---------------------------------------------------------------- desenhar / carregar
function desenhar() {
  document.body.classList.toggle("sem-comissao", ocultar);
  $("btnOlho").classList.toggle("ativa", ocultar);
  ordenar(LISTA);
  painel();
  $("qtdCli").textContent = LISTA.length || "";
  desenharLista();
  desenharFicha();
}
let tCarregar = null;
async function carregar() { LISTA = await PROPOSTAS.listar(); CFG = await PROPOSTAS.lerCfg(); desenhar(); }
chrome.storage.onChanged.addListener(mud => {
  if (mud.dashCfg || Object.keys(mud).some(k => k.startsWith(PROPOSTAS.PREFIXO))) { clearTimeout(tCarregar); tCarregar = setTimeout(carregar, 80); }
});

async function iniciar() {
  const pref = await chrome.storage.local.get(["dashOcultar", "dashOrdemRecente"]);
  ocultar = !!pref.dashOcultar; ordemRecente = !!pref.dashOrdemRecente;
  $("telaLogin").hidden = true; $("app").hidden = false;
  try { const v = sessionStorage.getItem("perfectaVista"); if (v) mostrarVista(v); } catch (e) {}
  await carregar();
  NUVEM.sincronizar().then(r => { if (!r.ok && r.erro) aviso(r.erro); });
  avRenovar();
}
$("formLogin").onsubmit = async e => {
  e.preventDefault();
  const bt = $("btnEntrar"); bt.disabled = true; bt.textContent = "Conectando…"; $("loginErro").textContent = "";
  try {
    const r = await NUVEM.conectar($("codigo").value);
    if (!r.ok) throw new Error(r.erro || "Não deu para conectar.");
    $("codigo").value = "";
    await iniciar();
  } catch (er) { $("loginErro").textContent = er.message; }
  bt.disabled = false; bt.textContent = "Entrar";
};
if (NUVEM.conectado()) iniciar(); else $("telaLogin").hidden = false;

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
