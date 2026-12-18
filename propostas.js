// Propostas do dashboard: cada uma fica salva em chrome.storage.local na chave "prop:<id>".
// (uma chave por proposta: o robô e o dashboard podem gravar ao mesmo tempo sem apagar um ao outro)
const PROPOSTAS = (() => {
  const PREFIXO = "prop:";
  const hoje = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const r2 = v => Math.round(((Number(v) || 0) + 1e-9) * 100) / 100;

  // na ordem do andamento da proposta
  const STATUS = [
    { id: "em_analise", nome: "Em análise", cor: "indigo" },
    { id: "anexar_doc", nome: "Anexar documento", cor: "coral" },
    { id: "assinatura", nome: "Aguardando assinatura", cor: "amarelo" },
    { id: "ag_anuencia", nome: "Ag. anuência", cor: "fucsia" },
    { id: "cip", nome: "Aguardando CIP", cor: "ciano" },   // benefício bloqueado/desbloqueado fica em p.beneficio (IN100)
    { id: "saldo_retornado", nome: "Saldo retornado", cor: "teal" },
    { id: "averbacao", nome: "Aguardando averbação", cor: "roxo" },
    { id: "averbado", nome: "Averbado", cor: "azul" },
    { id: "desbloqueio", nome: "Aguardando desbloqueio refin", curto: "Ag. desbloqueio refin", cor: "esmeralda" },   // port paga; falta desbloquear de novo para averbar o refin
    { id: "pendencia", nome: "Com pendência", cor: "laranja" },
    { id: "retido", nome: "Retido", cor: "rosa" },
    { id: "pago", nome: "Pago", cor: "verde" },
    { id: "comissao_recebida", nome: "Comissão recebida", cor: "lima" },
    { id: "cancelado", nome: "Cancelado", cor: "cinza" },
  ];
  const PAGOS = ["pago", "comissao_recebida"];   // contam no card "Pagos"
  // depois da CIP: o saldo já voltou (a data em que entrou aqui vira p.saldoRetEm)
  const POS_CIP = ["saldo_retornado", "averbacao", "averbado", "desbloqueio", "pago", "comissao_recebida"];
  // comissão garantida que ainda não recebi (o que já recebi fica em "comissao_recebida")
  const A_RECEBER = ["pago", "desbloqueio", "averbado", "averbacao"];

  // ---------------- banco de origem (de onde a parcela está sendo portada)
  const BANCOS = { "104": "Caixa", "001": "Banco do Brasil", "237": "Bradesco", "029": "Itaú Consignado", "341": "Itaú", "652": "Itaú",
    "033": "Santander", "626": "C6 Bank", "336": "C6 Bank", "623": "Banco PAN", "707": "Daycoval", "422": "Safra", "318": "BMG",
    "389": "Mercantil", "041": "Banrisul", "748": "Sicredi", "756": "Sicoob", "077": "Inter", "212": "Original", "655": "BV",
    "243": "Master", "069": "Crefisa", "121": "Agibank", "025": "Alfa", "004": "Banco do Nordeste", "003": "Banco da Amazônia",
    "335": "Digio", "637": "Sofisa", "208": "BTG Pactual", "633": "Rendimento", "743": "Semear", "047": "Banese", "021": "Banestes",
    "037": "Banpará", "246": "ABC Brasil", "218": "BS2", "012": "Inbursa", "254": "Paraná Banco", "643": "Pine", "070": "BRB",
    "935": "Facta", "329": "QI", "925": "BRB", "908": "Itaú", "954": "Digio", "903": "Inter", "079": "PicPay", "320": "CCB" };
  const PALAVRAS = [[/caixa|cef\b/, "Caixa"], [/banco do brasil|\bbb\b/, "Banco do Brasil"], [/bradesco/, "Bradesco"], [/ita[uú]/, "Itaú"],
    [/santander/, "Santander"], [/\bc6\b/, "C6 Bank"], [/\bpan\b/, "Banco PAN"], [/daycoval/, "Daycoval"], [/safra/, "Safra"], [/\bbmg\b/, "BMG"],
    [/mercantil/, "Mercantil"], [/banrisul/, "Banrisul"], [/inter\b/, "Inter"], [/crefisa/, "Crefisa"], [/agi/, "Agibank"], [/master/, "Master"],
    [/votorantim|\bbv\b/, "BV"], [/olé|ole\b/, "Olé"], [/paran[aá]/, "Paraná Banco"], [/facta/, "Facta"], [/brb/, "BRB"], [/sicoob/, "Sicoob"], [/sicredi/, "Sicredi"]];
  // "104 - CAIXA ECONOMICA FEDERAL", "104", "Banco Bradesco S.A." → nome curto
  function nomeBanco(t) {
    const s = String(t || "").trim();
    if (!s) return "";
    const cod = (s.match(/^\s*(\d{1,3})\b/) || [])[1];
    if (cod && BANCOS[cod.padStart(3, "0")]) return BANCOS[cod.padStart(3, "0")];
    const n = s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    for (const [re, nome] of PALAVRAS) if (re.test(n)) return nome;
    return s.replace(/^\d{1,3}\s*[-–]\s*/, "").replace(/\b(s\.?\/?a\.?|ltda)\b\.?/gi, "").trim().toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase());
  }

  // ---------------- comissão
  // padrão: saldo a partir de R$ 6.000 = 4,28%; abaixo = 3,33% (mesmo limite das tabelas do robô de digitação)
  const CFG_PADRAO = { limite: 6000, taxaAlta: 4.28, taxaBaixa: 3.33, meta: 1000000 };   // meta = refin pago no mês
  async function lerCfg() {
    const { dashCfg } = await chrome.storage.local.get("dashCfg");
    return Object.assign({}, CFG_PADRAO, dashCfg || {});
  }
  async function salvarCfg(cfg) { await chrome.storage.local.set({ dashCfg: cfg }); }

  // valor do refin (saldo + troco) × taxa. Com os contratos do robô, a taxa vale por contrato (cada um tem a sua tabela).
  function comissao(p, cfg) {
    const taxaDe = saldo => (saldo >= cfg.limite ? cfg.taxaAlta : cfg.taxaBaixa);
    const refin = Number(p.refin) || 0;
    if (p.taxaManual) return { valor: r2(refin * p.taxaManual / 100), taxa: Number(p.taxaManual), manual: true };
    if (Array.isArray(p.contratos) && p.contratos.length > 1) {
      const valor = r2(p.contratos.reduce((s, c) => s + ((Number(c.saldo) || 0) + (Number(c.troco) || 0)) * taxaDe(Number(c.saldo) || 0) / 100, 0));
      return { valor, taxa: refin ? Math.round(valor / refin * 10000) / 100 : 0, mista: true };
    }
    const taxa = taxaDe(Number(p.saldo) || 0);
    return { valor: r2(refin * taxa / 100), taxa };
  }

  // ---------------- gravação
  // até a v1.6.4 eram dois status de CIP; agora é um só e o bloqueio do benefício vai em p.beneficio
  const CIP_ANTIGO = { cip_bloq: "bloqueado", cip_desbloq: "desbloqueado" };
  async function listar() {
    const tudo = await chrome.storage.local.get(null);
    const lista = Object.keys(tudo).filter(k => k.startsWith(PREFIXO)).map(k => tudo[k]);
    const migrar = {};
    for (const p of lista) if (CIP_ANTIGO[p.status]) {
      if (!p.beneficio) { p.beneficio = CIP_ANTIGO[p.status]; p.beneficioFonte = "manual"; }
      p.status = "cip"; migrar[PREFIXO + p.id] = p;
    }
    if (Object.keys(migrar).length) await chrome.storage.local.set(migrar);
    return lista;
  }

  async function salvar(p) {
    p.id = p.id || novoId();
    // refin = saldo + liberado; sem esses dois (ex.: importado da planilha), fica o valor do refin informado
    if (Number(p.refinBanco) > 0) p.refin = r2(p.refinBanco);                  // valor lido do banco (já com encargos)
    else if ((Number(p.saldo) || 0) || (Number(p.liberado) || 0)) p.refin = r2((Number(p.saldo) || 0) + (Number(p.liberado) || 0));
    else p.refin = r2(p.refin);
    await chrome.storage.local.set({ [PREFIXO + p.id]: p });
    return p;
  }

  async function apagar(id) { await chrome.storage.local.remove(PREFIXO + id); }

  // muda o status e guarda a data (a data do "Pago" alimenta o filtro de período)
  async function mudarStatus(p, status) {
    if (p.status === status) return p;
    // saldo retornado: guarda o dia em que a proposta passou da CIP (alimenta "saldo retornado hoje / na semana")
    // é o dia do retorno da CIP (a data que estava em "Aguardando CIP"), se já passou; senão, hoje. Não muda mais depois,
    // mesmo quando a proposta vira averbado / pago (pedido do Murilo 18/12)
    if (POS_CIP.includes(status) && !POS_CIP.includes(p.status) && !p.saldoRetEm)
      p.saldoRetEm = p.retornoCip && p.retornoCip <= hoje() ? p.retornoCip : hoje();
    p.status = status;
    p.statusEm = hoje();
    if (PAGOS.includes(status)) p.pagoEm = p.pagoEm || hoje(); else delete p.pagoEm;
    return salvar(p);
  }

  // chamado pelo robô de digitação logo depois de gravar a proposta
  async function adicionarDoRobo(d) {
    return salvar({
      data: hoje(), nome: d.nome || "", cpf: String(d.cpf || "").replace(/\D/g, ""), whatsapp: String(d.whatsapp || "").replace(/\D/g, ""),
      parcela: Number(d.parcela) || 0, saldo: Number(d.saldo) || 0, liberado: Number(d.liberado) || 0,
      contratos: (d.contratos || []).map(c => ({ contrato: c.contrato || "", saldo: Number(c.saldo) || 0, troco: Number(c.troco) || 0 })),
      proposta: d.proposta || "", link: d.link || "", bancoOrigem: nomeBanco(d.banco), contratoOrigem: d.contrato || "", idade: Number(d.idade) || undefined, especie: d.especie || undefined,
      status: "assinatura", statusEm: hoje(), origem: "robo", criadoEm: new Date().toISOString(),
    });
  }

  // texto do status (planilha) → id. Aceita o nome completo, o curto e jeitos comuns de escrever ("Ag. Cip - Bloq").
  function statusDeTexto(t) {
    const n = String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
    const exato = STATUS.find(s => [s.nome, s.curto, s.id].filter(Boolean).some(x => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim() === n));
    if (exato) return exato.id;
    if (/aguard\w* desbloq|averbad\w* aguard|desbloq\w* refin/.test(n)) return "desbloqueio";
    if (/\bcip\b/.test(n)) return "cip";
    if (/comiss/.test(n)) return "comissao_recebida";
    if (/saldo/.test(n)) return "saldo_retornado";
    if (/anuen/.test(n)) return "ag_anuencia";
    if (/assin/.test(n)) return "assinatura";
    if (/averbad/.test(n)) return "averbado";
    if (/averb/.test(n)) return "averbacao";
    if (/anex|doc/.test(n)) return "anexar_doc";
    if (/analis/.test(n)) return "em_analise";
    if (/pend/.test(n)) return "pendencia";
    if (/retid/.test(n)) return "retido";
    if (/cancel/.test(n)) return "cancelado";
    if (/pag/.test(n)) return "pago";
    return null;
  }

  // "Ag. Cip - Bloq" → bloqueado; "CIP desbloqueado" → desbloqueado; sem nada → ""
  function beneficioDeTexto(t) {
    const n = String(t || "").toLowerCase();
    return /desbloq/.test(n) ? "desbloqueado" : /bloq/.test(n) ? "bloqueado" : "";
  }

  return { beneficioDeTexto, STATUS, PAGOS, POS_CIP, A_RECEBER, nomeBanco, PREFIXO, CFG_PADRAO, hoje, listar, salvar, apagar, mudarStatus, adicionarDoRobo, lerCfg, salvarCfg, comissao, statusDeTexto };
})();
