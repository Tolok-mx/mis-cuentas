// ---------- Almacenamiento: archivo en el iPhone y copia en iCloud Drive ----------
const FILE = "mis-cuentas-datos.json";
const LOCAL = FileManager.local();
const LPATH = LOCAL.joinPath(LOCAL.documentsDirectory(), FILE);
let CLOUD = null, CPATH = "";
try { CLOUD = FileManager.iCloud(); CPATH = CLOUD.joinPath(CLOUD.documentsDirectory(), FILE); } catch (e) { CLOUD = null; }

async function loadState() {
  if (LOCAL.fileExists(LPATH)) {
    try { return normalize(JSON.parse(LOCAL.readString(LPATH))); } catch (e) { console.error(e); }
  }
  if (CLOUD) try {
    if (CLOUD.fileExists(CPATH)) { await CLOUD.downloadFileFromiCloud(CPATH); return normalize(JSON.parse(CLOUD.readString(CPATH))); }
  } catch (e) { console.error(e); }
  return emptyState();
}
function saveState(json) {
  LOCAL.writeString(LPATH, json);
  if (CLOUD) try { CLOUD.writeString(CPATH, json); } catch (e) { console.error(e); }
}
const appURL = (tab) => "scriptable:///run/" + encodeURIComponent(Script.name()) + (tab ? "?tab=" + tab : "");

// ---------- Avisos ----------
async function planNotifications(st) {
  const old = (await Notification.allPending()).map((n) => n.identifier).filter((i) => i && i.startsWith("mc-"));
  if (old.length) await Notification.removePending(old);
  if (!st.settings.notify || st.demo) return;
  const t = hoy(), list = [];
  const at = (d) => { const x = toDate(d); x.setHours(+st.settings.hour, 0, 0, 0); return x; };
  const now = new Date(), b = +st.settings.before;
  for (const r of openUntil(st, t, addDays(t, 60))) {
    if (r.kind !== "gasto") continue;
    const when = r.nd ? "Antes de que acabe el mes" : b === 0 ? "Hoy" : b === 1 ? "Mañana" : "El " + fechaCorta(r.date);
    list.push({ id: "mc-" + r.key, at: at(addDays(r.date, -b)), title: r.name, body: when + (r.amount == null ? " toca pagar" : " · " + fmt(r.amount, st.settings.cur)), tab: "pagos" });
  }
  for (const x of st.todos) if (!x.done && x.due) list.push({ id: "mc-t-" + x.id, at: at(x.due), title: x.text, body: "Tarea para hoy", tab: "tareas" });
  // iOS admite 64 avisos programados por app
  for (const n of list.filter((x) => x.at > now).sort((a, c) => a.at - c.at).slice(0, 50)) {
    const o = new Notification();
    o.identifier = n.id; o.title = n.title; o.body = n.body; o.sound = "default"; o.openURL = appURL(n.tab);
    o.setTriggerDate(n.at);
    await o.schedule();
  }
}

// ---------- Widgets ----------
const C = { bg: "#000000", tile: "#1C1C1F", red: "#E0202B", hot: "#FF4D55", soft: "#A0A0A6", track: "#2A2A2E" };
const col = (h) => new Color(h);
function txt(p, s, size, w, color, o = {}) {
  const x = p.addText(String(s));
  x.font = ({ h: Font.heavySystemFont, b: Font.boldSystemFont, s: Font.semiboldSystemFont, m: Font.mediumSystemFont })[w || "m"](size);
  if (color) x.textColor = col(color);
  x.lineLimit = 1; x.minimumScaleFactor = o.min || 0.6;
  return x;
}
function box(p, dir, w, h) {
  const s = p.addStack();
  if (dir === "v") s.layoutVertically(); else s.layoutHorizontally();
  if (w || h) s.size = new Size(w || 0, h || 0);
  return s;
}
function rounded(ctx, x, y, w, h, r, color) {
  if (w <= 0 || h <= 0) return;
  const p = new Path(); r = Math.min(r, w / 2, h / 2);
  p.addRoundedRect(new Rect(x, y, w, h), r, r); ctx.addPath(p); ctx.setFillColor(col(color)); ctx.fillPath();
}
function canvas(w, h) { const d = new DrawContext(); d.size = new Size(w, h); d.opaque = false; d.respectScreenScale = true; return d; }
function barImg(p, w, h, v) {
  const d = canvas(w, h);
  rounded(d, 0, 0, w, h, h / 2, C.track);
  if (v > 0) rounded(d, 0, 0, Math.max(h, w * Math.min(1, v)), h, h / 2, C.red);
  const i = p.addImage(d.getImage()); i.imageSize = new Size(w, h);
}
function dayTile(p, r, size) {
  const s = box(p, "h", size, size);
  s.backgroundColor = col(r.status === "late" ? C.red : C.tile); s.cornerRadius = size * 0.28; s.centerAlignContent();
  txt(s, r.nd ? MESC[+r.date.slice(5, 7) - 1] : +r.date.slice(8), size * (r.nd ? 0.3 : 0.42), "h", "#FFFFFF");
}
function payRow(p, r, cur, size, hide) {
  const s = box(p, "h"); s.centerAlignContent(); s.url = appURL("pagos");
  dayTile(s, r, size); s.addSpacer(9);
  const v = box(s, "v");
  txt(v, r.name, 13, "b", "#FFFFFF", { min: 0.8 });
  v.addSpacer(1);
  txt(v, (r.status === "late" ? "Atrasado" : r.nd ? "sin día" : MESC[+r.date.slice(5, 7) - 1]) + " · " + (r.amount == null ? "Variable" : hide || fmt(r.amount, cur)), 12, "m", r.status === "late" ? C.hot : C.soft);
  s.addSpacer();
}
// Si solo llevas tu dinero, sin pagos fijos, el widget muestra lo que tienes
const conDinero = (s, st, t) => { s.solo = !!st.settings.saldo && !st.items.length; s.tengo = saldoHoy(st, t); s.left = quedara(st, s, t.slice(0, 7), t); return s; };
function pendBlock(p, s, cur, w, hide) {
  txt(p, s.solo ? "Tienes hoy" : "Pendiente", 14, "m", C.soft); p.addSpacer(1);
  txt(p, hide || fmt(s.solo ? s.tengo : s.outPend, cur, 0), 31, "h", "#FFFFFF", { min: 0.5 }); p.addSpacer(1);
  const n = s.pendRows.length;
  txt(p, s.solo ? "" : n ? "en " + n + (n === 1 ? " cobro" : " cobros") : "Todo pagado", 14, "m", C.soft); p.addSpacer(7);
  barImg(p, w, 5, s.progress); p.addSpacer(7);
  txt(p, "Pagado " + (hide || fmt(s.schedDone, cur, 0)), 12, "m", C.soft);
}

function wPagos(w, st, fam, t, hide) {
  const cur = st.settings.cur, s = conDinero(summary(st, t.slice(0, 7), t), st, t);
  const up = openUntil(st, t, addDays(t, 60)).filter((r) => r.kind === "gasto");
  if (fam === "small") return pendBlock(w, s, cur, 122, hide);
  const top = box(w, "h"); top.topAlignContent();
  const l = box(top, "v", 122, 0); pendBlock(l, s, cur, 118, hide);
  top.addSpacer(16);
  const r = fam === "medium" ? box(top, "v") : box(top, "v", 146, 0);
  const list = (p, L, size) => L.forEach((x, i) => { if (i) p.addSpacer(9); payRow(p, x, cur, size, hide); });
  if (fam === "medium") {
    txt(r, "Cobros", 15, "b", "#FFFFFF"); r.addSpacer(7);
    if (up.length) list(r, up.slice(0, 2), 36); else txt(r, "Nada a la vista", 13, "m", C.soft);
    top.addSpacer();
    return;
  }
  for (const [n, v, c] of [["Ingresos", s.inDone + s.inPend, "#FFFFFF"], ["Egresos", s.outAll, "#FFFFFF"], ["Te quedará", s.left, s.left < 0 ? C.hot : "#FFFFFF"]]) {
    const q = box(r, "h"); q.centerAlignContent();
    txt(q, n, 13, "m", C.soft); q.addSpacer(); txt(q, hide || fmt(v, cur, 0), 15, "b", c); r.addSpacer(12);
  }
  w.addSpacer(12);
  txt(w, "Cobros", 15, "b", "#FFFFFF"); w.addSpacer(8);
  if (up.length) list(w, up.slice(0, 4), 36); else txt(w, "Nada a la vista", 13, "m", C.soft);
}

function wCalendario(w, st, fam, t) {
  const ym = t.slice(0, 7), rows = monthRows(st, ym, t), by = {};
  rows.filter((r) => !r.nd).forEach((r) => (by[r.date] = by[r.date] || []).push(r));
  const off = (toDate(ym + "-01").getDay() + 6) % 7, n = daysIn(ym), nr = Math.ceil((off + n) / 7);
  const cw = fam === "small" ? 18 : 41, ch = fam === "large" ? 41 : nr > 5 ? 16 : 18, fs = fam === "large" ? 15 : 11;
  const h = box(w, "h");
  txt(h, cap(MES[+ym.slice(5) - 1]), fam === "large" ? 20 : 13, "b", "#FFFFFF"); h.addSpacer();
  if (fam !== "small") txt(h, "Pendiente " + (st.settings.hide ? "••••" : fmt(summary(st, ym, t).outPend, st.settings.cur, 0)), 13, "s", C.soft);
  w.addSpacer(fam === "large" ? 10 : 4);
  const line = (f) => { const s = box(w, "h"); for (let c = 0; c < 7; c++) { const k = box(s, "h", cw, f.h); k.centerAlignContent(); f.d(k, c); } };
  if (fam === "large") line({ h: 18, d: (k, c) => txt(k, "LMXJVSD"[c], 12, "m", C.soft) });
  for (let r = 0; r < nr; r++) line({ h: ch, d: (k, c) => {
    const d = r * 7 + c - off + 1;
    if (d < 1 || d > n) return;
    const date = ym + "-" + p2(d), L = by[date], sz = Math.min(cw, ch) - (fam === "large" ? 6 : 1);
    const b = box(k, "h", sz, sz); b.centerAlignContent(); b.cornerRadius = sz * (date === t ? 0.5 : 0.3);
    const pend = L && L.some((x) => x.status !== "paid" && x.kind === "gasto");
    if (date === t) b.backgroundColor = col("#FFFFFF"); else if (pend) b.backgroundColor = col(C.red); else if (L) b.backgroundColor = col(C.tile);
    txt(b, d, fs, L || date === t ? "b" : "m", date === t ? "#000000" : "#FFFFFF", { min: 0.5 });
  } });
  if (fam === "large") {
    w.addSpacer(8);
    const nx = openUntil(st, t, addDays(t, 60)).find((r) => r.kind === "gasto");
    txt(w, nx ? nx.name + " · " + (nx.nd ? MES[+nx.date.slice(5, 7) - 1] : fechaCorta(nx.date)) + (nx.amount == null || st.settings.hide ? "" : " · " + fmt(nx.amount, st.settings.cur)) : "Nada pendiente", 13, "m", C.soft);
  }
}

function wTareas(w, st, fam, t) {
  const L = openTodos(st), max = fam === "large" ? 9 : 4;
  const h = box(w, "h"); h.centerAlignContent();
  txt(h, "Tareas", 16, "b", "#FFFFFF"); h.addSpacer(); txt(h, L.length, 16, "h", C.hot); w.addSpacer(8);
  if (!L.length) return void txt(w, "Todo hecho", 14, "m", C.soft);
  L.slice(0, max).forEach((x, i) => {
    if (i) w.addSpacer(fam === "large" ? 11 : 6);
    const s = box(w, "h"); s.centerAlignContent();
    const o = box(s, "h", 14, 14); o.cornerRadius = 7; o.borderWidth = 1.5; o.borderColor = col(x.due && x.due < t ? C.hot : C.soft);
    s.addSpacer(8); txt(s, x.text, 13, x.star ? "b" : "m", "#FFFFFF", { min: 0.85 }); s.addSpacer();
    if (x.due && fam !== "small") txt(s, x.due < t ? "Atrasada" : x.due === t ? "Hoy" : fechaCorta(x.due), 12, "m", x.due < t ? C.hot : C.soft);
  });
}

function wGrafica(w, st, fam, t) {
  const ym = t.slice(0, 7), cur = st.settings.cur, m = [];
  for (let i = -2; i <= 3; i++) m.push([addYM(ym, i), summary(st, addYM(ym, i), t)]); // dos meses atrás y tres por venir
  const s = conDinero(m[2][1], st, t), W = fam === "small" ? 122 : 286, H = fam === "large" ? 190 : fam === "small" ? 66 : 74;
  const h = box(w, "h"); h.topAlignContent();
  const v = box(h, "v");
  txt(v, "Te quedará", 13, "m", C.soft); txt(v, st.settings.hide ? "••••" : fmt(s.left, cur, 0), fam === "large" ? 34 : 24, "h", "#FFFFFF", { min: 0.5 });
  if (fam !== "small") {
    h.addSpacer(); const k = box(h, "v");
    txt(k, "● Ingresos", 12, "m", "#FFFFFF"); k.addSpacer(2); txt(k, "● Egresos", 12, "m", C.hot);
  }
  w.addSpacer(8);
  const d = canvas(W, H), top = Math.max(1, ...m.map((x) => Math.max(x[1].inAll, x[1].outAll))), cw = W / 6, bw = Math.min(16, cw * 0.32), B = H - 16;
  m.forEach(([k, x], i) => {
    const cx = cw * i + cw / 2;
    [[x.inAll, x.inDone, "#FFFFFF", "#6E6E74", -bw - 1], [x.outAll, x.outDone, C.red, "#6B1218", 1]].forEach(([n, h, c, pre, dx]) => { const H1 = (n / top) * (B - 2), H2 = (h / top) * (B - 2); rounded(d, cx + dx, B - H1, bw, H1, 3, pre); rounded(d, cx + dx, B - H2, bw, H2, 3, c); }); // tono apagado: previsto
    d.setFont(Font.mediumSystemFont(10)); d.setTextColor(col(i === 2 ? "#FFFFFF" : C.soft)); d.setTextAlignedCenter();
    d.drawTextInRect(MESC[+k.slice(5) - 1], new Rect(cw * i, B + 3, cw, 13));
  });
  const im = w.addImage(d.getImage()); im.imageSize = new Size(W, H);
}

function wBloqueo(w, st, fam, t) {
  const s = summary(st, t.slice(0, 7), t), nx = openUntil(st, t, addDays(t, 60)).find((r) => r.kind === "gasto"), cur = st.settings.cur;
  conDinero(s, st, t); const a = st.settings.hide ? "••••" : fmt(s.solo ? s.tengo : s.outPend, cur, 0), q = s.solo ? "Tienes" : "Pendiente";
  if (fam === "accessoryInline") return void txt(w, q + " " + a, 14, "m");
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const l = txt(w, s.pendRows.length, 22, "h"); l.centerAlignText(); txt(w, "pagos", 10, "m").centerAlignText(); return;
  }
  txt(w, q, 12, "m"); txt(w, a, 20, "h");
  txt(w, nx ? (nx.nd ? MES[+nx.date.slice(5, 7) - 1] : fechaCorta(nx.date)) + " · " + nx.name : "Nada a la vista", 12, "m", null, { min: 0.8 });
}

function makeWidget(st, fam, param, t) {
  const w = new ListWidget(), mode = (param || "").trim().toLowerCase();
  const n = new Date(); w.refreshAfterDate = new Date(Math.min(+n + 30 * 6e4, +new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 1)));
  if (fam.startsWith("accessory")) { w.url = appURL("pagos"); wBloqueo(w, st, fam, t); return w; }
  w.backgroundColor = col(C.bg); w.setPadding(16, 16, 16, 16);
  const f = fam === "extraLarge" ? "large" : fam;
  const [tab, draw] = mode.startsWith("tar") ? ["tareas", wTareas] : mode.startsWith("cal") ? ["pagos", wCalendario] : mode.startsWith("gr") ? ["analisis", wGrafica] : ["inicio", wPagos];
  w.url = appURL(tab);
  draw(w, st, f, t, st.settings.hide ? "••••" : "");
  w.addSpacer();
  return w;
}

// ---------- App ----------
async function runApp(st) {
  const wv = new WebView();
  await wv.loadHTML(HTML.replace("<script>", "<script>window.__SCRIPTABLE=1;"));
  const tab = (args.queryParameters || {}).tab || "";
  await wv.evaluateJavaScript("window.__boot(" + JSON.stringify(st) + "," + JSON.stringify(tab) + ")");
  let open = true, last = null, idle = 0;
  const wait = (ms) => new Promise((r) => Timer.schedule(ms, false, r));
  const pull = async () => {
    const j = await wv.evaluateJavaScript("window.__pull()");
    if (j) { saveState(j); last = j; idle = 0; }
    const m = await wv.evaluateJavaScript("window.__msg()");
    if (m) for (const x of JSON.parse(m)) if (x.t === "copy") Pasteboard.copyString(x.v);
  };
  const plan = async (s) => { try { await planNotifications(s); } catch (e) { console.error(e); } };
  const closed = wv.present(true).then(() => { open = false; });
  await plan(st);
  while (open) {
    try { await pull(); } catch (e) { console.error(e); }
    if (last && ++idle > 5) { const s = JSON.parse(last); last = null; await plan(s); }
    await wait(350);
  }
  await closed;
  try { await pull(); } catch (e) { console.error(e); }
  if (last) await plan(JSON.parse(last));
}

const STATE = await loadState();
if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(makeWidget(STATE, config.widgetFamily || "medium", args.widgetParameter, hoy()));
else await runApp(STATE);
Script.complete();
