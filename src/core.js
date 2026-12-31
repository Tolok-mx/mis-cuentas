// Lógica compartida por la app y los widgets. Sin dependencias.
const CATS = {
  hogar: ["Hogar", "#4A90D9"], suministros: ["Luz, agua y gas", "#F08A3C"], internet: ["Celular e internet", "#3D6BF0"],
  suscripciones: ["Suscripciones", "#2FA876"], seguros: ["Seguros", "#1E8FC7"], deudas: ["Préstamos", "#C93A3A"],
  comida: ["Comida", "#D9602B"], restaurantes: ["Restaurantes", "#7A9E2E"], transporte: ["Transporte", "#7A6BD9"],
  compras: ["Compras", "#A85BB5"], salud: ["Salud", "#D94A7A"], ocio: ["Ocio", "#1FA3A3"], viajes: ["Viajes", "#B5793A"],
  impuestos: ["Impuestos", "#6B7280"], educacion: ["Educación", "#7C869C"], otros: ["Otros", "#7C869C"],
};
const CATS_IN = {
  nomina: ["Nómina", "#1F9D5B"], freelance: ["Trabajos", "#2C7FB8"], ventas: ["Ventas", "#B8892C"], otrosing: ["Otros ingresos", "#7C869C"],
};
const FREQ = {
  una: "Una vez", dias: "Días del mes que elijo", semanal: "Cada semana", quincenal: "Cada 2 semanas", mensual: "Cada mes", bimestral: "Cada 2 meses",
  trimestral: "Cada 3 meses", semestral: "Cada 6 meses", anual: "Cada año",
};
const FREQ_M = { mensual: 1, bimestral: 2, trimestral: 3, semestral: 6, anual: 12 };
const FREQ_D = { semanal: 7, quincenal: 14 };
// símbolo, símbolo delante, separador de miles, separador decimal, decimales
const CUR = {
  EUR: ["€", 0, ".", ",", 2], USD: ["$", 1, ",", ".", 2], MXN: ["$", 1, ",", ".", 2], COP: ["$", 1, ".", ",", 0],
  ARS: ["$", 1, ".", ",", 2], CLP: ["$", 1, ".", ",", 0], PEN: ["S/ ", 1, ",", ".", 2], UYU: ["$", 1, ".", ",", 2],
  DOP: ["RD$", 1, ",", ".", 2], GTQ: ["Q", 1, ",", ".", 2], BOB: ["Bs ", 1, ".", ",", 2], GBP: ["£", 1, ",", ".", 2],
};
const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESC = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const p2 = (n) => String(n).padStart(2, "0");
const ymd = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
const toDate = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const hoy = () => ymd(new Date());
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysIn = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
const addYM = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return d.getFullYear() + "-" + p2(d.getMonth() + 1); };
const addMonths = (s, n) => { const ym = addYM(s.slice(0, 7), n); return ym + "-" + p2(Math.min(+s.slice(8, 10), daysIn(ym))); };
const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const catOf = (c) => CATS[c] || CATS_IN[c] || CATS.otros;
const fechaCorta = (s) => +s.slice(8, 10) + " " + MESC[+s.slice(5, 7) - 1];
function fechaRel(s, t) {
  const d = diffDays(t, s);
  if (d === 0) return "Hoy";
  if (d === 1) return "Mañana";
  if (d === -1) return "Ayer";
  return cap(DIA[toDate(s).getDay()]) + ", " + fechaCorta(s);
}

function fmt(n, cur, dec) {
  const c = CUR[cur] || CUR.MXN;
  const k = dec === undefined ? c[4] : Math.min(dec, c[4]);
  const neg = n < 0 && +Math.abs(n).toFixed(k) !== 0;
  let [i, f] = Math.abs(n).toFixed(k).split(".");
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, c[2]);
  const v = i + (f ? c[3] + f : "");
  return (neg ? "−" : "") + (c[1] ? c[0] + v : v + " " + c[0]);
}
// Acepta "1.234,56", "1,234.56", "12.5", "1.234". Devuelve null si está vacío o no es válido.
function parseAmount(s) {
  s = String(s == null ? "" : s).replace(/[^\d.,]/g, "");
  if (!/\d/.test(s)) return null;
  const m = s.match(/^(.*)[.,](\d{1,2})$/);
  const v = m ? parseFloat((m[1].replace(/[.,]/g, "") || "0") + "." + m[2]) : parseFloat(s.replace(/[.,]/g, ""));
  return isFinite(v) ? Math.round(v * 100) / 100 : null;
}

// Comas de miles mientras se escribe. v: texto nuevo, prev: el anterior, c: cursor, coma: el decimal se escribió con coma
function conComas(v, prev, c, coma) {
  const dig = (s) => s.replace(/[^\d.]/g, "");
  if (v.length - prev.length > 1 && /[.,]/.test(v)) { const n = parseAmount(v); v = n === null ? "" : String(n); c = v.length; coma = false; } // pegado
  else if (v.length === prev.length + 1 && v[c - 1] === "," && !v.includes(".")) { v = v.slice(0, c - 1) + "." + v.slice(c); coma = true; }
  else if (v.length === prev.length - 1 && prev[c] === "," && dig(v) === dig(prev)) { v = v.slice(0, c - 1) + v.slice(c); c--; } // borrar la coma borra la cifra de antes
  let der = dig(v.slice(c)).length, s = dig(v), i = s.indexOf("."), d = i < 0 ? null : s.slice(i + 1).replace(/\./g, ""), e = i < 0 ? s : s.slice(0, i);
  if (d !== null && d.length > 2) { if (coma) { e += d; d = null; } else { der = Math.max(0, der - (d.length - 2)); d = d.slice(0, 2); } } // "5,000" escrito a mano son miles
  if (d === null) coma = false;
  e = e.replace(/^0+(?=\d)/, ""); if (!e && d !== null) e = "0";
  const o = e.replace(/\B(?=(\d{3})+$)/g, ",") + (d === null ? "" : "." + d);
  let p = o.length; while (p > 0 && der > 0) { p--; if (o[p] !== ",") der--; }
  if (o[p - 1] === ",") p--;
  return { v: o, c: p, coma };
}
const emptyState = () => ({
  v: 1, settings: { name: "", cur: "MXN", notify: true, before: 1, hour: 9, hide: false },
  items: [], paid: {}, moves: [], budgets: {}, todos: [], goals: [], fd: {}, fa: {}, ap: {},
});
function normalize(s) {
  const e = emptyState();
  if (!s || typeof s !== "object" || !Array.isArray(s.items)) return e;
  return { ...e, ...s, settings: { ...e.settings, ...s.settings, cur: "MXN" } };
}

// Días del mes elegidos; el 31 significa "último día"
const diasDe = (it) => (it.days && it.days.length ? [...it.days].sort((a, b) => a - b) : [it.day || +it.start.slice(8)]);
// Fechas de un pago programado entre from y to, ambas incluidas
function occ(it, from, to) {
  const out = [];
  if (!it.start) return out; // apuntado sin fecha
  const end = it.end && it.end < to ? it.end : to;
  if (it.freq === "dias") {
    const D = diasDe(it), lim = addYM(end.slice(0, 7), 1); // un mes más: el día 1 puede adelantarse al viernes anterior
    for (let m = it.start.slice(0, 7); m <= lim; m = addYM(m, 1)) for (const n of D) {
      let d = m + "-" + p2(Math.min(n, daysIn(m)));
      if (it.wk) { const w = toDate(d).getDay(); if (w === 6 || w === 0) d = addDays(d, w === 6 ? -1 : -2); }
      if (d >= it.start && d >= from && d <= end && !out.includes(d)) out.push(d);
    }
    return out.sort();
  }
  for (let k = 0; k < 3000; k++) {
    const d = it.freq === "una" ? it.start : FREQ_D[it.freq] ? addDays(it.start, k * FREQ_D[it.freq]) : addMonths(it.day ? it.start.slice(0, 8) + p2(it.day) : it.start, k * FREQ_M[it.freq]);
    if (d > end) break;
    if (d >= from) out.push(d);
    if (it.freq === "una") break;
  }
  return out;
}
const keyOf = (id, d) => id + "|" + d;
// Día asignado a mano a un pago concreto, siempre dentro de su mes; si no hay, el suyo
const diaDe = (st, k, d) => (st.fd && st.fd[k]) || d;
// Cantidad cambiada a mano solo en un pago concreto
const montoDe = (st, it, d) => { const v = st.fa && st.fa[keyOf(it.id, d)]; return v === undefined ? it.amount : v; };
const finDe = (d) => d.slice(0, 8) + p2(daysIn(d.slice(0, 7)));
const isDone = (st, it, d, t) => { const k = keyOf(it.id, d), r = st.paid[k]; return r ? !r.open : !!it.auto && diaDe(st, k, d) <= t; };
function asignaDia(st, id, d, dia, siempre) {
  const it = st.items.find((x) => x.id === id), t = hoy();
  st.fd = st.fd || {};
  if (!d || it.freq === "una") { // sin fecha, o un pago suelto: esa es su fecha
    if (it.freq !== "una") it.day = +dia.slice(8);
    it.start = dia; delete it.nd; if (d) delete st.paid[keyOf(id, d)]; return;
  }
  if (!siempre) { const k = keyOf(id, d); if (dia === d && !it.nd) delete st.fd[k]; else st.fd[k] = dia; return; }
  // para siempre: desde el primer mes sin pagar; lo ya pagado antes no se toca
  const n = +dia.slice(8), D = occ(it, "0000-00-00", finDe(dia)), ini = D.find((x) => !isDone(st, it, x, t)) || d, en = (x) => x.slice(0, 8) + p2(Math.min(n, daysIn(x.slice(0, 7))));
  st.fa = st.fa || {};
  st.ap = st.ap || {};
  for (const k of new Set(Object.keys(st.paid).concat(Object.keys(st.fd), Object.keys(st.fa), Object.keys(st.ap)))) {
    const x = k.slice(k.lastIndexOf("|") + 1); if (!k.startsWith(id + "|") || x < ini) continue;
    delete st.fd[k]; if (st.paid[k]) { const r = st.paid[k]; delete st.paid[k]; st.paid[keyOf(id, en(x))] = r; }
    if (k in st.fa) { const v = st.fa[k]; delete st.fa[k]; st.fa[keyOf(id, en(x))] = v; }
    if (k in st.ap) { const v = st.ap[k]; delete st.ap[k]; st.ap[keyOf(id, en(x))] = v; }
  }
  it.start = en(ini); it.day = n; delete it.nd;
}

// Congela los domiciliados ya vencidos: cambiar el importe después no altera el historial
function settle(st, t) {
  let n = 0;
  for (const it of st.items) {
    if (!it.auto) continue;
    for (const d of occ(it, "0000-00-00", finDe(t))) {
      const k = keyOf(it.id, d), x = diaDe(st, k, d);
      if (x <= t && !st.paid[k]) { st.paid[k] = { a: montoDe(st, it, d), on: x }; n++; }
    }
  }
  return n;
}

// Pagos o ingresos sin resolver hasta una fecha, incluidos los atrasados
function openUntil(st, t, to) {
  const out = [];
  for (const it of st.items) for (const d of occ(it, "0000-00-00", finDe(to))) {
    const k = keyOf(it.id, d), x = diaDe(st, k, d);
    if (x <= to && !isDone(st, it, d, t)) out.push({ src: "item", key: k, id: it.id, name: it.name, amount: montoDe(st, it, d), kind: it.kind, cat: it.cat, due: d, date: x, status: x < t ? "late" : "pending", nd: x === d && !(st.fd || {})[k] ? it.nd : 0 });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name)));
}

// Todo lo de un mes: hecho y por hacer
function monthRows(st, ym, t) {
  const a = ym + "-01", b = ym + "-" + p2(daysIn(ym)), rows = [];
  const byId = {};
  for (const it of st.items) byId[it.id] = it;
  for (const k in st.paid) {
    const r = st.paid[k], i = k.lastIndexOf("|"), it = byId[k.slice(0, i)], due = k.slice(i + 1);
    if (!it || r.skip || r.open) continue;
    const date = r.on && r.on.slice(0, 7) > due.slice(0, 7) ? r.on : diaDe(st, k, due); // un atraso cuenta en el mes en que se paga
    if (date >= a && date <= b) rows.push({ src: "item", key: k, id: it.id, name: it.name, amount: r.a, kind: it.kind, cat: it.cat, due, date, status: "paid", nd: date === due && !(st.fd || {})[k] ? it.nd : 0 });
  }
  for (const it of st.items) for (const d of occ(it, a, b)) {
    const k = keyOf(it.id, d), r = st.paid[k];
    if (r && !r.open) continue;
    const x = diaDe(st, k, d), auto = !r && it.auto && x <= t;
    rows.push({ src: "item", key: k, id: it.id, name: it.name, amount: montoDe(st, it, d), kind: it.kind, cat: it.cat, due: d, date: x, status: auto ? "paid" : x < t ? "late" : "pending", nd: x === d && !(st.fd || {})[k] ? it.nd : 0 });
  }
  for (const m of st.moves) if (m.date >= a && m.date <= b) rows.push({ src: "move", key: m.id, id: m.id, name: m.name, amount: m.amount, kind: m.kind, cat: m.cat, due: m.date, date: m.date, status: "paid", nd: m.nd });
  return rows.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
}
const sum = (rows, f) => rows.reduce((s, r) => (f(r) ? s + (r.amount || 0) : s), 0);

function summary(st, ym, t) {
  const rows = monthRows(st, ym, t), cur = ym === t.slice(0, 7);
  // en el mes actual, lo pendiente incluye lo atrasado de meses anteriores
  const pend = cur ? openUntil(st, t, ym + "-" + p2(daysIn(ym))) : rows.filter((r) => r.status !== "paid");
  const pendOut = pend.filter((r) => r.kind === "gasto");
  const s = {
    rows, pend, pendRows: pendOut,
    inDone: sum(rows, (r) => r.kind === "ingreso" && r.status === "paid"), inPend: sum(pend, (r) => r.kind === "ingreso"),
    outDone: sum(rows, (r) => r.kind === "gasto" && r.status === "paid"), outPend: sum(pendOut, () => true),
    schedDone: sum(rows, (r) => r.src === "item" && r.kind === "gasto" && r.status === "paid"),
    noAmount: pendOut.filter((r) => r.amount == null).length,
  };
  // total del mes: lo hecho y, si el mes no ha acabado, también lo previsto
  const past = ym < t.slice(0, 7);
  s.inAll = s.inDone + (past ? 0 : s.inPend); s.outAll = s.outDone + (past ? 0 : s.outPend); s.net = s.inAll - s.outAll;
  s.left = s.inDone + s.inPend - s.outDone - s.outPend;
  s.progress = s.schedDone + s.outPend > 0 ? s.schedDone / (s.schedDone + s.outPend) : 0;
  return s;
}

// Cambia la cantidad de un pago o ingreso. todas: en todos los meses, no solo en este
function cambiaMonto(st, k, a, todas) {
  const i = k.lastIndexOf("|"), id = k.slice(0, i), it = st.items.find((x) => x.id === id), r = st.paid[k];
  st.fa = st.fa || {};
  if (r && !r.open && !r.skip) r.a = a;
  if (todas || it.freq === "una") { it.amount = a; for (const q in st.fa) if (q.startsWith(id + "|")) delete st.fa[q]; }
  else if (!r || r.open) st.fa[k] = a;
}
// --- Dinero que tienes: la cifra que pusiste, más lo que ha entrado y salido desde entonces ---
const signo = (r) => (r.kind === "ingreso" ? 1 : -1) * (r.amount || 0);
function netoHecho(st, ok) {
  let x = 0; const by = {}; for (const it of st.items) by[it.id] = it;
  for (const k in st.paid) { const r = st.paid[k], i = k.lastIndexOf("|"), it = by[k.slice(0, i)]; if (it && !r.open && !r.skip && ok(r.on || k.slice(i + 1))) x += signo({ kind: it.kind, amount: r.a }); }
  for (const m of st.moves) if (m.date && ok(m.date)) x += signo(m);
  return x;
}
function ponSaldo(st, a, t) { st.settings.saldo = { a, on: t, d: netoHecho(st, (d) => d === t) }; }
function saldoHoy(st, t) { const c = st.settings.saldo; return c ? Math.round((c.a - c.d + netoHecho(st, (d) => d >= c.on && d <= t)) * 100) / 100 : null; }
const saldoAl = (st, t, to) => { const s = saldoHoy(st, t); return s === null ? null : openUntil(st, t, to).reduce((x, r) => x + signo(r), s); };
// Con cuánto empieza un mes, para que la gráfica acabe en lo que tendrás
function saldoInicio(st, ym, t) {
  const s = saldoHoy(st, t), c = t.slice(0, 7);
  if (s === null || ym < c) return null;
  // lo de este mes ya pagado, también por adelantado, salió de la cifra de hoy: se devuelve para no restarlo dos veces
  return monthRows(st, ym, t).filter((r) => r.status === "paid").reduce((x, r) => x - signo(r), ym === c ? s : saldoAl(st, t, finDe(addYM(ym, -1) + "-01")));
}
// Lo que quedará al cerrar un mes: con el dinero que tienes, si lo pusiste; si no, solo ingresos menos egresos
const quedara = (st, s, ym, t) => { const i = saldoInicio(st, ym, t); return i === null ? s.left : Math.round((i + s.net) * 100) / 100; };
// Reparte cada ingreso entre los pagos que vienen. Cada pago sale del último dinero que llega antes de que venza;
// si no alcanza, se guarda del anterior. Lo atrasado, si hoy no hay con qué, sale de lo primero que entre.
function reparte(st, t, to) {
  const c2 = (x) => Math.round(x * 100) / 100, O = openUntil(st, t, to), slots = [], faltan = [];
  let hay = saldoHoy(st, t), de = "saldo";
  if (hay === null) {
    // Sin saldo puesto: lo que queda de lo último que se cobró
    let u = ""; const by = {}; for (const it of st.items) by[it.id] = it;
    const ve = (d) => { if (d && d <= t && d > u && d >= addDays(t, -31)) u = d; };
    for (const k in st.paid) { const r = st.paid[k], i = k.lastIndexOf("|"), it = by[k.slice(0, i)]; if (it && it.kind === "ingreso" && !r.open && !r.skip) ve(r.on || k.slice(i + 1)); }
    for (const m of st.moves) if (m.kind === "ingreso") ve(m.date);
    if (u) { hay = netoHecho(st, (d) => d >= u && d <= t); de = u; }
  }
  if (hay !== null) slots.push({ date: t, hoy: 1, de, amount: Math.max(0, c2(hay)), inc: [], rows: [] });
  for (const r of O) if (r.kind === "ingreso") {
    const d = r.date < t ? t : r.date, l = slots[slots.length - 1];
    if (l && !l.hoy && l.date === d) { l.inc.push(r); l.amount = c2(l.amount + (r.amount || 0)); } else slots.push({ date: d, amount: r.amount || 0, inc: [r], rows: [] });
  }
  for (const s of slots) s.free = s.amount;
  // el mismo día, primero los grandes: así se parten menos pagos
  const G = O.filter((r) => r.kind === "gasto").sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : (y.amount || 0) - (x.amount || 0)));
  // lo que ya marcaste como apartado se queda apartado en el dinero de hoy
  if (slots.length && slots[0].hoy) for (const r of G) { const a = Math.min((st.ap || {})[r.key] || 0, r.amount || 0, slots[0].free); if (a > 0) { r.pre = a; slots[0].free = c2(slots[0].free - a); } }
  for (const r of G) {
    let u = -1; slots.forEach((s, i) => { if (s.date <= r.date || s.hoy) u = i; });
    const ord = []; for (let i = u; i >= 0; i--) ord.push(i);
    if (r.date < t) for (let i = 0; i < slots.length; i++) if (!ord.includes(i)) ord.push(i);
    if (r.amount == null) { if (ord.length) slots[ord[0]].rows.push({ r, a: null, ya: 0 }); continue; }
    let q = r.amount; const P = [];
    if (r.pre) { q = c2(q - r.pre); P.push([0, r.pre]); }
    for (const i of ord) { const a = Math.min(q, slots[i].free); if (a > 0) { slots[i].free = c2(slots[i].free - a); q = c2(q - a); const y = P.find((x) => x[0] === i); if (y) y[1] = c2(y[1] + a); else P.push([i, a]); } if (!q) break; }
    let ac = 0; for (const [i, a] of P.sort((x, y) => x[0] - y[0])) { slots[i].rows.push({ r, a, ya: ac }); ac = c2(ac + a); }
    if (q > 0) faltan.push({ r, a: q });
  }
  slots.forEach((s, i) => { const n = slots[i + 1]; for (const x of s.rows) x.luego = !!n && x.r.date >= n.date; });
  return { slots, faltan, total: c2(faltan.reduce((x, f) => x + f.a, 0)) };
}
// Archivo de calendario (.ics): un evento con hora por pago y su aviso
function hazICS(L, o) {
  const e = (s) => String(s).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\s*\n\s*/g, " "), q = [], z = o.now.toISOString().replace(/[-:]|\.\d+/g, ""), h = p2(o.hour);
  const pon = (l) => { let n = 0, a = ""; for (const c of l) { const b = c.codePointAt(0) < 128 ? 1 : c.codePointAt(0) < 2048 ? 2 : c.codePointAt(0) < 65536 ? 3 : 4; if (n + b > 73) { q.push(a); a = " "; n = 1; } a += c; n += b; } q.push(a); };
  const av = (tr, x) => ["BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:" + tr, "DESCRIPTION:" + e(x), "END:VALARM"].forEach(pon);
  ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mis Cuentas//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"].forEach(pon);
  for (const x of L) {
    const d = x.date.replace(/-/g, "");
    ["BEGIN:VEVENT", "UID:" + x.uid.replace(/[^\w-]/g, "-") + "@mis-cuentas", "DTSTAMP:" + z, "SEQUENCE:" + Math.floor(o.now / 6e4), "DTSTART:" + d + "T" + h + "0000", "DTEND:" + d + "T" + h + "1500", "SUMMARY:" + e(x.title), "TRANSP:TRANSPARENT"].forEach(pon);
    if (x.desc) pon("DESCRIPTION:" + e(x.desc));
    av("PT0S", x.title); if (o.before) av("-P" + o.before + "D", x.title);
    pon("END:VEVENT");
  }
  pon("END:VCALENDAR"); return q.join("\r\n") + "\r\n";
}
// Saldo acumulado día a día de un mes, empezando en 0
function saldoDiario(s, ym, t) {
  const n = daysIn(ym), a = Array(n).fill(0), z = (r) => (r.kind === "ingreso" ? 1 : -1) * (r.amount || 0);
  for (const r of s.rows) if (r.status === "paid") a[r.nd ? n - 1 : +r.date.slice(8) - 1] += z(r);
  if (ym >= t.slice(0, 7)) for (const r of s.pend) { const d = r.date < t && ym === t.slice(0, 7) ? t : r.date; a[r.nd ? n - 1 : +d.slice(8) - 1] += z(r); }
  let x = 0; return a.map((v) => (x += v));
}
const activo = (i, t) => i.start <= addDays(t, 31) && !(i.end && i.end < t);
// Coste mensual equivalente de los fijos activos
function monthlyFixed(st, kind, t) {
  return st.items.filter((i) => i.kind === kind && i.freq !== "una" && activo(i, t))
    .reduce((s, i) => s + (i.amount || 0) * (i.freq === "dias" ? diasDe(i).length : FREQ_D[i.freq] ? 365.25 / 12 / FREQ_D[i.freq] : 1 / FREQ_M[i.freq]), 0);
}

const openTodos = (st) => st.todos.filter((x) => !x.done)
  .sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : (a.due || "9") > (b.due || "9") ? 1 : (b.star ? 1 : 0) - (a.star ? 1 : 0));

function demoState(t) {
  const s = emptyState(), ym = t.slice(0, 7);
  s.demo = true;
  const it = (name, amount, day, cat, o) => s.items.push({ id: "d" + s.items.length, name, amount, kind: "gasto", cat, freq: "mensual", auto: true, start: addMonths(addYM(ym, -6) + "-" + p2(day), 0), end: "", ...o });
  it("Nómina", 12250, 1, "nomina", { kind: "ingreso", freq: "dias", days: [15, 31] });
  it("Renta", 7800, 2, "hogar");
  it("Seguro médico", 980, 4, "seguros");
  it("Luz", 540, 11, "suministros");
  it("Mensualidad del coche", 3250, 15, "deudas");
  it("Música", 139, 16, "suscripciones");
  it("Internet y celular", 649, 20, "internet");
  it("Gimnasio", 599, 28, "salud");
  s.items.push({ id: "du", name: "Servicio del coche", amount: 1850, kind: "gasto", cat: "transporte", freq: "una", auto: false, start: addDays(t, 3), end: "" });
  s.items.push({ id: "dw", name: "Agua", amount: 320, kind: "gasto", cat: "suministros", freq: "una", auto: false, start: t, end: "" });
  const M = [["Súper", 1120, "comida"], ["Cena", 480, "restaurantes"], ["Gasolina", 800, "transporte"], ["Tenis", 1299, "compras"], ["Cine", 260, "ocio"], ["Farmacia", 215, "salud"], ["Súper", 760, "comida"]];
  for (let k = 6; k >= 0; k--) M.forEach((m, i) => {
    const d = addYM(ym, -k) + "-" + p2(3 + i * 4);
    if (d <= t && (i + k) % 6 !== 5) s.moves.push({ id: "m" + k + i, name: m[0], amount: Math.round(m[1] * (1 + ((k * 7 + i * 3) % 5) / 8) * 100) / 100, kind: "gasto", cat: m[2], date: d });
  });
  s.budgets = { comida: 3500, restaurantes: 1000, transporte: 1500, compras: 1200 };
  s.todos = [
    { id: "t1", text: "Llamar al seguro", due: t, star: true, done: false }, { id: "t2", text: "Comprar regalo", due: addDays(t, 2), done: false },
    { id: "t3", text: "Renovar la INE", due: "", done: false }, { id: "t4", text: "Enviar la factura", due: "", done: true },
  ];
  settle(s, t);
  return s;
}
