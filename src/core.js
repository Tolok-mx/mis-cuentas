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
  una: "Una vez", semanal: "Cada semana", quincenal: "Cada 2 semanas", mensual: "Cada mes", bimestral: "Cada 2 meses",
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

const emptyState = () => ({
  v: 1, settings: { name: "", cur: "MXN", notify: true, before: 1, hour: 9, hide: false },
  items: [], paid: {}, moves: [], budgets: {}, todos: [], goals: [],
});
function normalize(s) {
  const e = emptyState();
  if (!s || typeof s !== "object" || !Array.isArray(s.items)) return e;
  return { ...e, ...s, settings: { ...e.settings, ...s.settings, cur: "MXN" } };
}

// Fechas de un pago programado entre from y to, ambas incluidas
function occ(it, from, to) {
  const out = [];
  if (!it.start) return out; // apuntado sin fecha
  const end = it.end && it.end < to ? it.end : to;
  for (let k = 0; k < 3000; k++) {
    const d = it.freq === "una" ? it.start : FREQ_D[it.freq] ? addDays(it.start, k * FREQ_D[it.freq]) : addMonths(it.day ? it.start.slice(0, 8) + p2(it.day) : it.start, k * FREQ_M[it.freq]);
    if (d > end) break;
    if (d >= from) out.push(d);
    if (it.freq === "una") break;
  }
  return out;
}
const keyOf = (id, d) => id + "|" + d;
const isDone = (st, it, d, t) => { const r = st.paid[keyOf(it.id, d)]; return r ? !r.open : !!it.auto && d <= t; };

// Congela los domiciliados ya vencidos: cambiar el importe después no altera el historial
function settle(st, t) {
  let n = 0;
  for (const it of st.items) {
    if (!it.auto) continue;
    for (const d of occ(it, "0000-00-00", t)) {
      const k = keyOf(it.id, d);
      if (!st.paid[k]) { st.paid[k] = { a: it.amount, on: d }; n++; }
    }
  }
  return n;
}

// Pagos o ingresos sin resolver hasta una fecha, incluidos los atrasados
function openUntil(st, t, to) {
  const out = [];
  for (const it of st.items) for (const d of occ(it, "0000-00-00", to)) {
    if (!isDone(st, it, d, t)) out.push({ src: "item", key: keyOf(it.id, d), id: it.id, name: it.name, amount: it.amount, kind: it.kind, cat: it.cat, due: d, date: d, status: d < t ? "late" : "pending", nd: it.nd });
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
    const date = r.on && r.on.slice(0, 7) > due.slice(0, 7) ? r.on : due; // un atraso cuenta en el mes en que se paga
    if (date >= a && date <= b) rows.push({ src: "item", key: k, id: it.id, name: it.name, amount: r.a, kind: it.kind, cat: it.cat, due, date, status: "paid", nd: date === due ? it.nd : 0 });
  }
  for (const it of st.items) for (const d of occ(it, a, b)) {
    const k = keyOf(it.id, d), r = st.paid[k];
    if (r && !r.open) continue;
    const auto = !r && it.auto && d <= t;
    rows.push({ src: "item", key: k, id: it.id, name: it.name, amount: it.amount, kind: it.kind, cat: it.cat, due: d, date: d, status: auto ? "paid" : d < t ? "late" : "pending", nd: it.nd });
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
    rows, pendRows: pendOut,
    inDone: sum(rows, (r) => r.kind === "ingreso" && r.status === "paid"), inPend: sum(pend, (r) => r.kind === "ingreso"),
    outDone: sum(rows, (r) => r.kind === "gasto" && r.status === "paid"), outPend: sum(pendOut, () => true),
    schedDone: sum(rows, (r) => r.src === "item" && r.kind === "gasto" && r.status === "paid"),
    noAmount: pendOut.filter((r) => r.amount == null).length,
  };
  s.left = s.inDone + s.inPend - s.outDone - s.outPend;
  s.progress = s.schedDone + s.outPend > 0 ? s.schedDone / (s.schedDone + s.outPend) : 0;
  return s;
}

const activo = (i, t) => i.start <= addDays(t, 31) && !(i.end && i.end < t);
// Coste mensual equivalente de los fijos activos
function monthlyFixed(st, kind, t) {
  return st.items.filter((i) => i.kind === kind && i.freq !== "una" && activo(i, t))
    .reduce((s, i) => s + (i.amount || 0) * (FREQ_D[i.freq] ? 365.25 / 12 / FREQ_D[i.freq] : 1 / FREQ_M[i.freq]), 0);
}

const openTodos = (st) => st.todos.filter((x) => !x.done)
  .sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : (a.due || "9") > (b.due || "9") ? 1 : (b.star ? 1 : 0) - (a.star ? 1 : 0));

function demoState(t) {
  const s = emptyState(), ym = t.slice(0, 7);
  s.demo = true;
  const it = (name, amount, day, cat, o) => s.items.push({ id: "d" + s.items.length, name, amount, kind: "gasto", cat, freq: "mensual", auto: true, start: addMonths(addYM(ym, -6) + "-" + p2(day), 0), end: "", ...o });
  it("Nómina", 24500, 1, "nomina", { kind: "ingreso" });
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
