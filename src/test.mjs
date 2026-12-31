// node src/test.mjs : prueba la lógica y ejecuta "Mis Cuentas.js" contra una imitación de Scriptable
import { readFileSync as R, writeFileSync as W } from "node:fs";
import assert from "node:assert/strict";
const d = new URL(".", import.meta.url), core = R(new URL("core.js", d), "utf8"), js = R(new URL("../Mis Cuentas.js", d), "utf8");
const AF = Object.getPrototypeOf(async () => {}).constructor;
const K = new Function(core + ";return {occ,settle,openUntil,summary,monthRows,fmt,parseAmount,emptyState,demoState,addMonths,monthlyFixed,saldoDiario,asignaDia,hoy,cambiaMonto,ponSaldo,saldoHoy,saldoAl,saldoInicio,hazICS,conComas,reparte,quedara}")();

assert.equal(K.fmt(1151.95, "EUR"), "1.151,95 €"); assert.equal(K.fmt(-3, "USD"), "−$3.00"); assert.equal(K.fmt(12000, "COP"), "$12.000");
assert.deepEqual(["1.234,56", "1,234.56", "12.5", "1.234", "", "abc", "0,5"].map(K.parseAmount), [1234.56, 1234.56, 12.5, 1234, null, null, 0.5]);
assert.deepEqual(K.occ({ start: "2026-01-31", freq: "mensual" }, "2026-02-01", "2026-04-30"), ["2026-02-28", "2026-03-31", "2026-04-30"]);
assert.deepEqual(K.occ({ start: "2024-02-29", freq: "anual" }, "2025-01-01", "2028-12-31"), ["2025-02-28", "2026-02-28", "2027-02-28", "2028-02-29"]);
const s = K.emptyState(), t = "2026-12-31";
s.items = [
  { id: "a", name: "Auto", amount: 100, kind: "gasto", cat: "hogar", freq: "mensual", auto: true, start: "2026-11-05" },
  { id: "b", name: "Manual", amount: 50, kind: "gasto", cat: "hogar", freq: "una", auto: false, start: "2026-11-20" },
  { id: "c", name: "Nómina", amount: 1000, kind: "ingreso", cat: "nomina", freq: "mensual", auto: true, start: "2026-12-01" },
];
let q = K.summary(s, "2026-12", t);
assert.deepEqual([q.outPend, q.outDone, q.inDone, q.left], [50, 100, 1000, 850]);
const pre = JSON.stringify(q); K.settle(s, t); assert.equal(JSON.stringify({ ...K.summary(s, "2026-12", t), rows: 0 }), JSON.stringify({ ...JSON.parse(pre), rows: 0 }));
s.items[0].amount = 120; assert.equal(K.summary(s, "2026-12", t).outDone, 100); assert.equal(K.summary(s, "2027-01", t).outPend, 120);
s.paid["b|2026-11-20"] = { a: 50, on: t }; q = K.summary(s, "2026-12", t);
assert.deepEqual([q.outPend, q.outDone, q.left], [0, 150, 850]); assert.equal(K.summary(s, "2026-11", t).outPend, 0);
s.paid["a|2026-12-05"] = { open: true }; K.settle(s, t); assert.equal(K.summary(s, "2026-12", t).outPend, 120);
{ // nómina con días elegidos
  const n = { id: "n", name: "Nómina", amount: 5000, kind: "ingreso", cat: "nomina", freq: "dias", days: [31, 15], auto: true, start: "2027-01-10", end: "" };
  assert.deepEqual(K.occ(n, "2027-01-01", "2027-02-28"), ["2027-01-15", "2027-01-31", "2027-02-15", "2027-02-28"]);
  assert.deepEqual(K.occ({ ...n, wk: 1 }, "2027-01-01", "2027-02-28"), ["2027-01-15", "2027-01-29", "2027-02-15", "2027-02-26"]);
  assert.deepEqual(K.occ({ ...n, days: [1], wk: 1 }, "2027-04-01", "2027-05-31"), ["2027-04-01", "2027-04-30"]); // 1 de mayo es sábado
  assert.deepEqual(K.occ({ ...n, end: "2027-02-20" }, "2027-02-01", "2027-12-31"), ["2027-02-15"]);
  const z = K.emptyState(); z.items = [n, { id: "g", name: "Renta", amount: 6000, kind: "gasto", cat: "hogar", freq: "mensual", auto: false, start: "2027-01-05" }];
  const e = K.summary(z, "2027-01", "2027-01-16"), f = K.summary(z, "2027-02", "2027-01-16");
  assert.deepEqual([e.inDone, e.inPend, e.inAll, e.outAll, e.net], [5000, 5000, 10000, 6000, 4000]); assert.deepEqual([f.inAll, f.outAll, f.net], [10000, 6000, 4000]);
  assert.equal(K.monthlyFixed(z, "ingreso", "2027-01-16"), 10000);
  const D = K.saldoDiario(f, "2027-02", "2027-01-16"); assert.deepEqual([D[3], D[4], D[14], D[27], D.length], [0, -6000, -1000, 4000, 28]);
  const E = K.saldoDiario(e, "2027-01", "2027-01-16"); assert.deepEqual([E[14], E[15], E[30]], [5000, -1000, 4000]); // lo atrasado cuenta hoy
  K.settle(z, "2027-02-20"); assert.equal(K.summary(z, "2027-01", "2027-02-20").inDone, 10000);
}
{ // asignar un fijo a un día: ni se duplica ni cambia el total
  const t = "2027-01-10", mk = () => { const z = K.emptyState(); z.items = [{ id: "s", name: "Salida", amount: 900, kind: "gasto", cat: "ocio", freq: "mensual", auto: false, start: "2027-01-31", day: 31, nd: 1, end: "" }]; return z; };
  const v = (z, ym) => K.monthRows(z, ym, t).map((r) => r.date + (r.nd ? "?" : "") + r.status[0]).join();
  let z = mk(); assert.equal(v(z, "2027-01"), "2027-01-31?p"); K.asignaDia(z, "s", "2027-01-31", "2027-01-17");
  assert.deepEqual([v(z, "2027-01"), v(z, "2027-02"), K.summary(z, "2027-01", t).outPend], ["2027-01-17p", "2027-02-28?p", 900]);
  assert.equal(K.openUntil(z, t, "2027-01-20").length, 1); z.paid["s|2027-01-31"] = { a: 900, on: t }; assert.equal(v(z, "2027-01"), "2027-01-17p"); assert.equal(K.summary(z, "2027-01", t).outPend, 0);
  K.asignaDia(z, "s", "2027-02-28", "2027-02-12", true); assert.deepEqual([v(z, "2027-01"), v(z, "2027-02"), v(z, "2027-03")], ["2027-01-17p", "2027-02-12p", "2027-03-12p"]); assert.equal(K.summary(z, "2027-01", t).outAll, 900);
  z = mk(); z.items[0].auto = true; K.asignaDia(z, "s", "2027-01-31", "2027-01-09"); K.settle(z, t); assert.equal(K.summary(z, "2027-01", t).outDone, 900); K.settle(z, "2027-02-01"); assert.equal(Object.keys(z.paid).length, 1);
  z = mk(); z.items[0].start = ""; delete z.items[0].day; K.asignaDia(z, "s", "", "2027-01-20"); assert.equal(v(z, "2027-02"), "2027-02-20p");
}
{ // cantidades de un mes o de todos, y dinero que tienes
  const t = "2027-01-10", z = K.emptyState(), A = (ym) => K.monthRows(z, ym, t).map((r) => r.amount).join();
  z.items = [{ id: "r", name: "Renta", amount: 600, kind: "gasto", cat: "hogar", freq: "mensual", auto: false, start: "2027-01-20", end: "" }, { id: "n", name: "Nómina", amount: 1000, kind: "ingreso", cat: "nomina", freq: "mensual", auto: true, start: "2027-01-15", end: "" }];
  z.moves = [{ id: "m", name: "Pan", amount: 5, kind: "gasto", cat: "comida", date: t }];
  K.ponSaldo(z, 300, t); assert.deepEqual([K.saldoHoy(z, t), K.saldoAl(z, t, "2027-01-31"), K.saldoAl(z, t, "2027-02-28")], [300, 700, 1100]);
  assert.equal(K.saldoInicio(z, "2027-01", t) + K.summary(z, "2027-01", t).net, 700); assert.equal(K.saldoInicio(z, "2027-02", t), 700); assert.equal(K.saldoInicio(z, "2026-12", t), null);
  K.cambiaMonto(z, "r|2027-02-20", 650, false); assert.deepEqual([A("2027-01"), A("2027-02"), A("2027-03")], ["5,1000,600", "1000,650", "1000,600"]);
  z.moves.push({ id: "m2", name: "Gas", amount: 20, kind: "gasto", cat: "hogar", date: t }, { id: "m3", name: "Viejo", amount: 99, kind: "gasto", cat: "hogar", date: "2027-01-02" }); assert.equal(K.saldoHoy(z, t), 280); // lo anterior ya estaba en la cifra
  z.paid["r|2027-01-20"] = { a: 600, on: t }; assert.equal(K.saldoHoy(z, t), -320); K.cambiaMonto(z, "r|2027-01-20", 500, false); assert.equal(K.saldoHoy(z, t), -220);
  K.cambiaMonto(z, "r|2027-03-20", 700, true); assert.deepEqual([A("2027-02"), A("2027-04")], ["1000,700", "1000,700"]); assert.equal(z.paid["r|2027-01-20"].a, 500);
  const c = K.hazICS([{ uid: "r|2027-02-20", date: "2027-02-20", title: "Pagar Renta; ñandú, ".repeat(6), desc: "" }], { before: 1, hour: 9, now: new Date("2027-01-10T12:00:00Z") });
  assert(c.startsWith("BEGIN:VCALENDAR\r\n") && c.endsWith("END:VCALENDAR\r\n") && c.includes("UID:r-2027-02-20@mis-cuentas") && c.includes("DTSTART:20270220T090000") && c.includes("TRIGGER:-P1D") && c.includes("\\;") && !c.includes("TRIGGER:-P0D"));
  assert(c.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)); assert.equal((c.match(/BEGIN:VALARM/g) || []).length, 2);
}
{ // comas al escribir, tecla por tecla ("<" borra)
  const tec = (q, ini = "") => { let v = ini, coma = false; for (const k of q) { const n = k === "<" ? v.slice(0, -1) : v + k, r = K.conComas(n, v, n.length, coma); v = r.v; coma = r.coma; assert.equal(r.c, v.length); } return v; };
  for (const [q, w] of [["7000", "7,000"], ["1234567", "1,234,567"], ["2304.56", "2,304.56"], ["2304.569", "2,304.56"], ["5,000", "5,000"], ["12,5", "12.5"], ["1,234,567", "1,234,567"], ["7000<", "700"], ["7000<<<<", ""], [".5", "0.5"], ["007", "7"], ["12a3", "123"], ["1..5", "1.5"]]) assert.equal(tec(q), w, q);
  const r = (v, p, c) => { const x = K.conComas(v, p, c); return x.v + "|" + x.c; };
  assert.equal(r("19,000", "1,000", 2), "19,000|2"); assert.equal(r("1,2000", "1,000", 3), "12,000|2"); assert.equal(r("5000", "5,000", 1), "0|0"); assert.equal(r("12000", "12,000", 2), "1,000|1"); assert.equal(r("$2,304.56", "", 9), "2,304.56|8"); assert.equal(r("12000", "", 5), "12,000|6");
  for (const n of [5000, 2304.56, 0.5, 19799.4, 1234567.89, 12]) assert.equal(K.parseAmount(K.conComas(String(n), "", 0).v), n);
}
{ // repartir cada quincena entre los pagos
  const t = "2027-01-04", z = K.emptyState(), g = (id, n, a, d) => ({ id, name: n, amount: a, kind: "gasto", cat: "otros", freq: "una", auto: false, start: d, end: "" });
  z.items = [{ id: "n", name: "Nómina", amount: 1000, kind: "ingreso", cat: "nomina", freq: "dias", days: [15, 31], auto: true, start: t, end: "" }, g("a", "Luz", 300, "2027-01-20"), g("b", "Renta", 1500, "2027-02-02"), g("c", "Gas", 100, "2027-01-08")];
  const V = () => { const R = K.reparte(z, t, "2027-02-10"); return [R.slots.map((s) => s.date.slice(5) + ":" + s.rows.map((x) => x.r.name + x.a + (x.luego ? "+" : "")).join() + "=" + s.free), R.faltan.map((f) => f.r.name + f.a), R.total]; };
  assert.deepEqual(V(), [["01-15:Luz300,Renta500+=200", "01-31:Renta1000=0"], ["Gas100"], 100]); // la renta se junta entre dos quincenas; el gas vence antes de cobrar
  K.ponSaldo(z, 250, t); assert.deepEqual(V(), [["01-04:Gas100=150", "01-15:Luz300,Renta500+=200", "01-31:Renta1000=0"], [], 0]);
  z.items[2].amount = 2000; assert.deepEqual(V(), [["01-04:Gas100,Renta150+=0", "01-15:Luz300,Renta700+=0", "01-31:Renta1000=0"], ["Renta150"], 150]);
  delete z.settings.saldo; z.moves = [{ id: "m", name: "Pago", amount: 400, kind: "ingreso", cat: "nomina", date: "2027-01-02" }, { id: "m2", name: "Café", amount: 50, kind: "gasto", cat: "comida", date: "2027-01-03" }]; assert.equal(K.reparte(z, t, "2027-02-10").slots[0].amount, 350);
}
{ // el dinero de hoy cubre los gastos y lo apartado se queda apartado
  const t = "2027-01-04", z = K.emptyState(), q = (ym) => K.quedara(z, K.summary(z, ym, t), ym, t);
  z.items = [{ id: "a", name: "Luz", amount: 300, kind: "gasto", cat: "hogar", freq: "una", auto: false, start: t, end: "" }, { id: "b", name: "Renta", amount: 500, kind: "gasto", cat: "hogar", freq: "una", auto: false, start: "2027-02-03", end: "" }, { id: "n", name: "Venta", amount: 900, kind: "ingreso", cat: "ventas", freq: "una", auto: false, start: "2027-01-20", end: "" }];
  assert.equal(q("2027-01"), 600); K.ponSaldo(z, 1000, t); assert.deepEqual([q("2027-01"), q("2027-02")], [1600, 1100]);
  const L = () => K.reparte(z, t, "2027-02-28").slots.map((s) => s.free); assert.deepEqual(L(), [700, 400]);
  z.ap["b|2027-02-03"] = 200; assert.deepEqual(L(), [500, 600]);
  z.paid["a|2027-01-04"] = { a: 300, on: t }; assert.equal(K.saldoHoy(z, t), 700); assert.deepEqual([q("2027-01"), L()[0]], [1600, 500]); // pagar algo apartado no cambia lo disponible
}
console.log("Lógica: bien");

// --- Imitación de Scriptable que dibuja el widget en HTML ---
const E = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
class Color { constructor(h) { assert.match(h, /^#[0-9A-F]{6}$/i); this.h = h; } }
class Size { constructor(w, h) { this.width = w; this.height = h; } }
class Rect { constructor(x, y, w, h) { Object.assign(this, { x, y, w, h }); } }
const fo = (w) => (s) => ({ s, w });
const Font = { heavySystemFont: fo(800), boldSystemFont: fo(700), semiboldSystemFont: fo(600), mediumSystemFont: fo(500) };
class Path { addRoundedRect(r, a) { this.r = r; this.a = a; } }
class DrawContext { o = ""; addPath(p) { this.p = p; } setFillColor(c) { this.c = c; } fillPath() { const { r, a } = this.p; this.o += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="${a}" fill="${this.c.h}"/>`; } setFont(f) { this.f = f; } setTextColor(c) { this.tc = c; } setTextAlignedCenter() {} drawTextInRect(s, r) { this.o += `<text x="${r.x + r.w / 2}" y="${r.y + 10}" text-anchor="middle" font-size="${this.f.s}" fill="${this.tc.h}">${E(s)}</text>`; } getImage() { return { svg: this.o, z: this.size }; } }
class Stack {
  k = []; dir = "h";
  layoutVertically() { this.dir = "v"; } layoutHorizontally() { this.dir = "h"; } centerAlignContent() { this.al = "center"; } topAlignContent() { this.al = "flex-start"; }
  addText(s) { const x = { t: s, centerAlignText() { this.c = 1; } }; this.k.push(x); return x; } addSpacer(n) { this.k.push({ sp: n ?? "f" }); } addStack() { const s = new Stack(); this.k.push(s); return s; } addImage(i) { const x = { i }; this.k.push(x); return x; }
  html() {
    const z = this.size, box = z ? (z.width ? `width:${z.width}px;` : "") + (z.height ? `height:${z.height}px;` : "") + "flex:none;" : "min-width:0;";
    const flex = this.dir === "v" ? "column;align-items:flex-start" : `row;align-items:${this.al || "flex-start"}`;
    const grow = this.k.some((x) => x.sp === "f") ? "flex:1;align-self:stretch;" : "";
    return `<div style="display:flex;flex-direction:${flex};${z && z.height ? "justify-content:center;" : ""}${box}${this.dir === "h" && !z ? (grow ? "width:100%;" : "") : ""}${this.backgroundColor ? `background:${this.backgroundColor.h};` : ""}border-radius:${this.cornerRadius || 0}px;${this.borderWidth ? `border:${this.borderWidth}px solid ${this.borderColor.h};box-sizing:border-box;` : ""}">${this.kids()}</div>`;
  }
  kids() { return this.k.map((x) => x instanceof Stack ? x.html() : x.sp !== undefined ? `<div style="${x.sp === "f" ? "flex:1" : `flex:none;width:${this.dir === "h" ? x.sp : 0}px;height:${this.dir === "v" ? x.sp : 0}px`}"></div>` : x.i ? `<svg style="flex:none" width="${x.imageSize.width}" height="${x.imageSize.height}" viewBox="0 0 ${x.i.z.width} ${x.i.z.height}">${x.i.svg}</svg>` : `<div class="t" style="font-size:${x.font.s}px;font-weight:${x.font.w};color:${x.textColor?.h || "#fff"}">${E(x.t)}</div>`).join(""); }
}
class ListWidget extends Stack { dir = "v"; setPadding() {} }
class LinearGradient {}
let files = {}, notes = [], set, boots = 0;
const FM = { documentsDirectory: () => "/d", joinPath: (a, b) => a + "/" + b, fileExists: (p) => p in files, readString: (p) => files[p], writeString: (p, v) => { files[p] = v; }, downloadFileFromiCloud: async () => {} };
class Notification { static async allPending() { return notes; } static async removePending(i) { notes = notes.filter((n) => !i.includes(n.identifier)); } setTriggerDate(x) { this.at = x; } async schedule() { assert(this.identifier && this.at > new Date()); notes.push(this); } }
let dirty;
class WebView { async loadHTML(h) { assert(h.includes("window.__SCRIPTABLE=1;")); } async evaluateJavaScript(c) { if (c.startsWith("window.__boot")) return ++boots; if (c.includes("__pull")) { const x = dirty; dirty = ""; return x; } return ""; } present() { return new Promise((r) => setTimeout(r, 60)); } }
const G = (cfg, param) => ({ Color, Size, Rect, Font, Path, DrawContext, ListWidget, LinearGradient, Notification, WebView, FileManager: { local: () => FM, iCloud: () => { throw new Error("sin iCloud"); } }, Script: { name: () => "Mis Cuentas", setWidget: (w) => { set = w; }, complete() {} }, Timer: { schedule: (ms, r, f) => setTimeout(f, 5) }, Pasteboard: { copyString() {} }, args: { widgetParameter: param, queryParameters: {} }, config: cfg });
const run = async (cfg, param) => { const g = G(cfg, param); set = null; await new AF(...Object.keys(g), js)(...Object.values(g)); return set; };

const now = new Date(), T = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
const demo = K.demoState(T), P = "/d/mis-cuentas-datos.json";
dirty = JSON.stringify({ ...demo, demo: false }); await run({});
assert.equal(boots, 1); assert(files[P]); assert(notes.length > 3 && notes.length <= 50); console.log("App: guarda y programa", notes.length, "avisos");
const dim = { small: [158, 158], medium: [338, 158], large: [338, 354], accessoryRectangular: [160, 72], accessoryCircular: [72, 72], accessoryInline: [200, 26] };
let out = `<!DOCTYPE html><meta charset=utf-8><style>body{background:#443c35;color:#fff;font-family:Inter,"Segoe UI",sans-serif;display:flex;flex-wrap:wrap;gap:18px;padding:18px;margin:0}.w{border-radius:24px;padding:16px;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column}.t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;line-height:1.2;min-width:0;flex-shrink:1}</style>`;
for (const [st, modes] of [[demo, ["", "calendario", "tareas", "grafica"]], [K.emptyState(), ["", "calendario", "tareas", "grafica"]]]) {
  files[P] = JSON.stringify(st);
  for (const m of modes) for (const f in dim) {
    const acc = f.startsWith("acc"); if (acc && m) continue;
    const w = await run({ runsInWidget: !acc, runsInAccessoryWidget: acc, widgetFamily: f }, m); assert(w && w.k.length, f + m);
    if (st === demo || (f === "medium")) out += `<div class="w" data-n="${m || "pagos"} ${f}" style="width:${dim[f][0]}px;height:${dim[f][1]}px;${acc ? "background:#222;padding:4px;border-radius:12px" : `background:${w.backgroundColor.h}`}">${w.kids()}</div>`;
  }
}
W(process.argv[2] || new URL("../widgets.html", d), out);
{ // solo dinero: sin pagos fijos los widgets muestran lo que tienes
  const z = K.emptyState(); K.ponSaldo(z, 5000, T); z.moves.push({ id: "a", name: "Café", amount: 250, kind: "gasto", cat: "comida", date: T }, { id: "b", name: "Venta", amount: 1000, kind: "ingreso", cat: "ventas", date: T }); assert.equal(K.saldoHoy(z, T), 5750);
  files[P] = JSON.stringify(z);
  for (const f of ["small", "medium", "large", "accessoryRectangular", "accessoryInline"]) { const h = (await run({ runsInWidget: !f.startsWith("acc"), runsInAccessoryWidget: f.startsWith("acc"), widgetFamily: f }, "")).kids(); assert(h.includes("5,750") && h.includes("Tienes") && !h.includes("Pendiente"), f); }
}
console.log("Widgets: todos se dibujan");
