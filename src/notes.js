// Convierte notas escritas a mano en pagos, ingresos, gastos y tareas. Todo ocurre en el teléfono.
const GUESS = [
  [/seguro/i, "seguros"], [/renta\b|alquiler|hipoteca|mantenimiento|casa\b/i, "hogar"], [/\bluz\b|\bcfe\b|\bagua\b|\bgas\b|electric/i, "suministros"],
  [/fibra|m[oó]vil|\batt\b|internet|digi\b|movistar|vodafone|telcel|telmex|izzi|totalplay|megacable|celular|tel[eé]fono|at&t/i, "internet"],
  [/netflix|spotify|icloud|prime\b|\bhbo|disney|youtube|gpt|claude|premium|suscrip|\bmax\b/i, "suscripciones"],
  [/pr[eé]stamo|cr[eé]dito|tarjeta|financia|cuota|deuda|mensualidad/i, "deudas"],
  [/\bs[uú]per(mercado)?\b|mercad(o\b(?! libre)|ona)|despensa|soriana|chedraui|costco|lidl|aldi|carrefour|oxxo|walmart|bodega aurrer/i, "comida"],
  [/restaurante|\bcena|comida|desayuno|tacos|caf[eé]|burger|pizza|\bbar\b|starbucks/i, "restaurantes"],
  [/gasolina|gasoil|uber|didi|taxi|cami[oó]n|metro\b|estacionamiento|parking|coche|carro|\bauto\b/i, "transporte"],
  [/\bgym\b|gimnasio|farmacia|m[eé]dico|dentista|doctor|medicina/i, "salud"], [/impuesto|\bsat\b|predial|tenencia|\biva\b|contador|gestor|aut[oó]nomo/i, "impuestos"],
  [/escuela|colegiatura|universidad|inscripci[oó]n|\bcurso|titulaci[oó]n/i, "educacion"], [/\bcine|juego|concierto|fiesta|salidas?\b/i, "ocio"], [/vuelo|hotel|viaje|avi[oó]n/i, "viajes"], [/ropa|amazon|zara|zapat|tenis|liverpool|mercado ?libre|shein/i, "compras"],
];
const guessCat = (s) => (GUESS.find((g) => g[0].test(s)) || [])[1] || "";
const FIJAS = ["hogar", "suministros", "internet", "suscripciones", "seguros", "deudas", "impuestos"];
const plano = (s) => s.toLowerCase().replace(/[áéíóúü]/g, (c) => "aeiouu"["áéíóúü".indexOf(c)]);
const MESN = "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|may|jun|jul|ago|sept|sep|oct|nov|dic";
const mesNum = (m) => (m.startsWith("set") ? 9 : MESC.findIndex((x) => m.startsWith(x)) + 1);
const DSEM = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const VERBO = /^(llamar|comprar|ir|mandar|enviar|recoger|sacar|hacer|agendar|revisar|renovar|llevar|limpiar|arreglar|pedir|preguntar|buscar|imprimir|cita|recordar|avisar|acordar|decidir|tener|grabar|agregar|actualizar|empezar|subir|publicar|aprender|no|si|terminar|estudiar|lavar|reservar|cambiar|devolver|escribir|contestar|entregar|preparar|organizar|ver|leer|cancelar|confirmar|junta|reunion|cumple\w*)\b/;
const INGRESO = /\b(nomina|sueldo|salario|aguinaldo|quincena|me pagan|me pagaron|me depositan|me depositaron|me deben?|ingresos?|honorarios|beca|pension|vendi|ventas?|cobrare|cobre|bono)\b/;
const PASADO = /\b(gaste|pague|compre|gastado|pagad[oa]|me pagaron|me depositaron|vendi|cobre)\b/;

function sigDia(day, t) {
  const f = (ym) => ym + "-" + p2(Math.min(day, daysIn(ym))), a = f(t.slice(0, 7));
  return a >= t ? a : f(addYM(t.slice(0, 7), 1));
}
function limpiaNombre(s) {
  s = s.replace(/\((de media|aprox\.?|aproximad\w*|promedio|variable|\s*)\)/gi, " ").replace(/\b(aprox\.?|aproximadamente|de media|en promedio)(?=\s|$)/gi, " ")
    .replace(/[—–→=|>_*]+|-{2,}|:(?=\s|$)|(^|\s)[-\/]+(?=\s|$)|\$|\(\s*\)/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/^(tengo que |hay que |debo )?(pagar|debo|pagu[eé]|pago de|gast[eé]|compr[eé]|me (pagan|pagaron|depositan|depositaron)|vend[ií])\s+/i, "");
  for (let a; a !== s;) {
    a = s;
    s = s.replace(/^(de|del|en|la|el|los|las|lo|por|un|una|son|es|a|y|con)\s+/i, "").replace(/(^|\s)(el|de|del|en|por|a|al|para|cada|los|las|la|y|son|es|vence|d[ií]as?|con|pagad[oa]|mes)$/i, "").replace(/^[\s,.;:\/-]+|[\s,;:\/-]+$|\.$/g, "");
  }
  if (s.length > 3 && s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|\s)(\S)(?=\S{2})/g, (m, a, b) => a + b.toUpperCase());
  if (/^(bbva|cfe|hsbc|sat|imss)$/i.test(s)) s = s.toUpperCase();
  return cap(s).slice(0, 80);
}
// En un apartado de pagos, estos nombres son créditos y no un viaje o una compra
const CREDITO = /\b(nu|didi|mercado ?(libre|pago)|bbva|banamex|santander|hsbc|banorte|klar|stori|kueski|coppel|elektra|aplazo)\b/;
const finMes = (ym) => ym + "-" + p2(daysIn(ym));
// Pago que se repite pero sin día: se coloca a fin de mes para que cuente sin salir atrasado antes
function sinDia(o, t, ym) { o.nd = 1; o.day = 31; o.date = finMes(ym || (+t.slice(8) > 15 ? addYM(t.slice(0, 7), 1) : t.slice(0, 7))); return o; }

// "5 ene 2027", "Enero (falta fecha)", "Fin de enero", "18 abr y 18 may 2027", "Día 3 de cada mes, abril a septiembre 2027", "Cada 2 meses"...
function leeCuando(p, anio, desdeMes) {
  let nota = "";
  const w0 = p.replace(/\(([^)]*)\)/g, (m, a) => { if (!/falta/i.test(a)) nota = a.trim(); return " "; }).replace(/\s+/g, " ").trim();
  const s = plano(w0).replace(/\s*,\s*/g, " "), M = "(" + MESN + ")(?: (?:de |del )?(20\\d\\d))?", R = (x) => new RegExp("^" + x + "$").exec(s);
  const ym = (m, y, y2) => (y || y2 || anio(mesNum(m))) + "-" + p2(mesNum(m)), dd = (a, d) => a + "-" + p2(Math.min(d, daysIn(a))), ok = (...d) => d.every((x) => +x >= 1 && +x <= 31);
  const par = (a, ya, b, yb) => { const B = ym(b, yb); let A = ym(a, ya, B.slice(0, 4)); if (A > B) A = addYM(A, -12); return [A, B]; };
  const res = (o) => ({ w: w0, nota, ...o });
  let m;
  if ((m = R("(?:el )?(\\d{1,2}) (?:de )?" + M)) && ok(m[1])) return res({ dates: [dd(ym(m[2], m[3]), +m[1])], w: "" });
  if ((m = R("(?:el )?(\\d{1,2}) (?:de )?" + M + " y (?:el )?(\\d{1,2}) (?:de )?" + M)) && ok(m[1], m[4])) { const [a, b] = par(m[2], m[3], m[5], m[6]); return res({ dates: [dd(a, +m[1]), dd(b, +m[4])], w: "" }); }
  if ((m = R("(?:el |los )?(\\d{1,2}) y (?:el )?(\\d{1,2}) (?:de )?" + M)) && ok(m[1], m[2])) { const a = ym(m[3], m[4]); return res({ dates: [dd(a, +m[1]), dd(a, +m[2])], w: "" }); }
  if ((m = R("(?:del? )?(\\d{1,2}) ?(?:a|al|-) ?(\\d{1,2}) (?:de )?" + M)) && ok(m[1], m[2])) return res({ dates: [dd(ym(m[3], m[4]), +m[2])] });
  if ((m = R("(primera|segunda|tercera|cuarta|ultima) semana de " + M))) return res({ dates: [dd(ym(m[2], m[3]), { primera: 7, segunda: 14, tercera: 21, cuarta: 28, ultima: 31 }[m[1]])] });
  if ((m = R("(?:a )?(fin|finales|final|mediados|principios|inicios) de " + M))) return res({ dates: [dd(ym(m[2], m[3]), /^fin/.test(m[1]) ? 31 : m[1] === "mediados" ? 15 : 5)] });
  if ((m = R("(?:en )?" + M))) return res({ dates: [finMes(ym(m[1], m[2]))], nd: 1 });
  if ((m = R("(?:de |entre )?" + M + " (y|a|al|-) " + M))) { const [a, b] = par(m[1], m[2], m[4], m[5]), L = []; for (let k = a; k <= b && L.length < 36; k = addYM(k, 1)) L.push(k); return res({ dates: (m[3] === "y" ? [a, b] : L).map(finMes), nd: 1 }); }
  if ((m = /^(?:el |los )?dias? (\d{1,2})(?: (?:de )?cada mes)?(?: (.*))?$/.exec(s)) && ok(m[1])) {
    const d = +m[1], r = m[2] || "", q = (x) => new RegExp("^" + x + "$").exec(r), sig = desdeMes || "";
    let k;
    if (!r) return res({ rec: 1, day: d, from: sig, to: "" });
    if ((k = q("(?:de |desde )?" + M + " (?:a|al|y|hasta) " + M))) { const [a, b] = par(k[1], k[2], k[3], k[4]); return res({ rec: 1, day: d, from: a, to: b }); }
    if ((k = q("hasta " + M))) return res({ rec: 1, day: d, from: sig, to: ym(k[1], k[2]) });
    if ((k = q("(?:desde|a partir de) " + M))) return res({ rec: 1, day: d, from: ym(k[1], k[2]), to: "" });
    if ((k = q("(?:de )?" + M))) return res({ dates: [dd(ym(k[1], k[2]), d)], w: "" });
    return null;
  }
  if ((m = R("(?:desde|a partir de) " + M))) return res({ rec: 1, day: 0, from: ym(m[1], m[2]), to: "" });
  if ((m = R("(?:hasta|antes de) " + M))) return res({ dates: [finMes(ym(m[1], m[2]))] });
  if ((m = R("cada (semana|mes|quincena|año|(?:2|dos) semanas|(?:2|3|6|dos|tres|seis) meses)"))) return res({ rec: 1, day: 0, from: "", to: "", freq: { semana: "semanal", mes: "mensual", quincena: "quincenal", año: "anual", "2 semanas": "quincenal", "dos semanas": "quincenal", "2 meses": "bimestral", "dos meses": "bimestral", "3 meses": "trimestral", "tres meses": "trimestral", "6 meses": "semestral", "seis meses": "semestral" }[m[1]] });
  return null;
}

const TITULOS = [
  ["meta", "metas?|objetivos?|propositos?|metas de ahorro|metas financieras|ahorros|plan de ahorro"], ["presupuesto", "presupuestos?"],
  ["medeben", "me deben|por cobrar|cobros a favor"], ["ingreso", "ingresos?|entradas|sueldos?"],
  ["deuda", "deudas?|por pagar|pagos pendientes|pendientes? (de|por) pag(o|ar)|debo|cuentas por pagar"],
  ["pago", "pagos?|gastos fijos|gastos mensuales|gastos recurrentes|fijos|mensualidades|suscripciones|servicios|recibos|cobros|seguros"],
  ["gasto", "gastos?|compras|gastado|gastos variables|gastos hormiga"], ["tarea", "tareas|pendientes|to ?do|to do list|por hacer|recordatorios|cosas|quehaceres|cosas por hacer"],
];
const COLA = "( (fijos|fijas|variables|mensual(es)?|pendientes|del mes|del año|de este (mes|año)|por hacer|por pagar|personales|financieras|mias|a (corto|mediano|largo) plazo|(de |del )?(" + MESN + ")|en adelante))*";
// Un renglón que solo es un título: "METAS 2027", "Gastos fijos:", "** Tareas **"
function titulo(s) {
  const h = plano(s).replace(/\b20\d\d\b/g, " ").replace(/[^a-zñ0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  if (!h || /\d/.test(h)) return "";
  return (TITULOS.find(([, re]) => new RegExp("^(mis |los |las |lista de )?(" + re + ")" + COLA + "$").test(h)) || [""])[0];
}
const METAS = /^(meta|objetivo|proposito)\b|\b(ahorrar|juntar)\b|^(mi |mis )?ahorros?\b|^fondo de\b/;
const METAS2 = /^(ahorrar|juntar|bajar \d|bajar de peso|leer \d+ libros|aprender|viajar|conocer|dejar de|emprender|independizarme|abrir mi|terminar la (carrera|escuela))\b/;
const NUMS = "\\$?\\s*(\\d[\\d.,]*)\\s*(mil|k)?(?![\\w])\\s*(?:pesos|mxn)?";
const numMil = (n, k) => { const v = parseAmount(String(n).replace(/[.,]$/, "")); return v === null ? null : k ? v * 1000 : v; };
function leeMeta(raw, t, done) {
  let l = plano(raw), m, saved = 0, amount = null, date = "", todoTxt = raw;
  const cut = (re) => { const x = re.exec(l); if (x) { raw = raw.slice(0, x.index) + " " + raw.slice(x.index + x[0].length); l = l.slice(0, x.index) + " " + l.slice(x.index + x[0].length); } return x; };
  if ((m = cut(/\(?\ben (\d{1,2}|un|dos|tres|cinco) (años?|meses|mes)\b\)?/))) date = addMonths(t, (+m[1] || { un: 1, dos: 2, tres: 3, cinco: 5 }[m[1]]) * (m[2][0] === "a" ? 12 : 1));
  else if ((m = cut(new RegExp("(?:\\b(?:para el|para|antes del?|en|el)\\s+)?(?:\\b(\\d{1,2})\\s+de\\s+)?\\b(" + MESN + ")\\b(?:\\s*(?:del?\\s+)?(20\\d\\d))?")))) {
    const f = (y) => { const ym = y + "-" + p2(mesNum(m[2])); return ym + "-" + p2(Math.min(+m[1] || 31, daysIn(ym))); }, y = +(m[3] || t.slice(0, 4));
    date = f(y); if (!m[3] && date < t) date = f(y + 1);
  } else if ((m = cut(/\b(?:para el|para|en|antes del?)\s+(?:el\s+)?(20\d\d)\b/))) date = m[1] + "-12-31";
  if ((m = cut(new RegExp("(?:ya\\s+)?\\b(?:llevo|llevamos|tengo|ahorrado|abonado|ya hay|junte|guardado)\\s*:?\\s*" + NUMS)))) saved = numMil(m[1], m[2]) || 0;
  if (!saved && (m = cut(new RegExp(NUMS + "\\s*(?:\\/|\\bde\\b)\\s*" + NUMS)))) { saved = numMil(m[1], m[2]) || 0; amount = numMil(m[3], m[4]); }
  if (amount === null) {
    const re = new RegExp("(\\$)?\\s*(?<![\\w.,])(\\d[\\d.,]*)\\s*(mil|k)?(?![\\w])\\s*(pesos|mxn)?(?!\\s*(km|kg|kilos?|libros|veces|dias|horas|min|paginas|seguidores|personas|años|meses|%))", "g");
    while ((m = re.exec(l))) { const v = numMil(m[2], m[3]); if (v && (m[1] || m[3] || m[4] || (v >= 100 && !/^20[2-4]\d$/.test(m[2])))) { amount = v; raw = raw.slice(0, m.index) + " " + raw.slice(m.index + m[0].length); l = l.slice(0, m.index) + " " + l.slice(m.index + m[0].length); break; } }
  }
  if (amount !== null && !saved && /^(mi |mis )?ahorros?\b(?! (para|de))/.test(l)) { saved = amount; amount = null; }
  let name = raw.replace(/^\s*(meta|objetivo|prop[oó]sito)\s*(de\s+)?:?/i, ""), ahorro = amount !== null || saved;
  name = ahorro ? limpiaNombre(limpiaNombre(name).replace(/^(ahorrar|juntar)\s*(para\s+)?/i, "").replace(/^para\s+/i, "")) : cap(name.replace(/\*\*/g, "").replace(/\s+/g, " ").replace(/[\s,;:(]+$/, "").trim());
  return { on: true, type: "meta", name: name || "Ahorro", amount, saved, cat: "otros", date, freq: "una", done, warn: "" };
}

// old = organización anterior: sin fecha se queda sin fecha, no se le pone la de hoy
function parseNotes(text, t, st, old) {
  const out = [], skipped = [];
  let ctx = "", once = false, medeben = false, mesCtx = "", diaCtx = "", grupo = "", ctxFreq = "", desde = false;
  // Año de un mes escrito sin año: el que tenga en la propia nota; si no, el que toque
  const dicho = {}, todoL = plano(String(text)); let futuro = false;
  for (const m of todoL.matchAll(new RegExp("\\b(" + MESN + ") (?:de |del )?(20\\d\\d)\\b", "g"))) { const k = mesNum(m[1]); dicho[k] = dicho[k] || +m[2]; if (m[2] + "-" + p2(k) > t.slice(0, 7)) futuro = true; }
  const anio = (k) => { if (dicho[k]) return dicho[k]; const y = +t.slice(0, 4), a = y + "-" + p2(k), c = t.slice(0, 7); return old && !futuro ? (a > c ? y - 1 : y) : a < c ? y + 1 : y; };
  const lines = [];
  for (const L of String(text).slice(0, 60000).split(/\r?\n/)) {
    const nums = L.match(/(?:\$\s*)?\d[\d.,]*\d|\d/g) || [];
    // "Luz 500, agua 200, renta 3000" son tres apuntes
    const pre = /^\W*([^:$]{3,70}):\s+\S/.exec(L), fechada = pre && leeCuando(pre[1], () => 2000, "");
    if (!fechada && nums.length > 1 && /[,;]\s+[a-záéíóúñ]/i.test(L) && L.split(/[,;]\s+(?=[a-záéíóúñ])/i).every((x) => /\d/.test(x))) lines.push(...L.split(/[,;]\s+(?=[a-záéíóúñ])/i)); else lines.push(L);
  }
  const CAPS = (x) => x && x === x.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(x) && !/^\s*([-*•☐✓]|\d)/.test(x) && !/[$€]|\d/.test(x.replace(/\b20\d\d\b/g, ""));
  for (let li = 0; li < lines.length; li++) {
    const orig = lines[li];
    const done = /^\s*[-*•]?\s*(\[x\]|[✓✔☑✅])/i.test(orig);
    let raw = orig.replace(/^[\s\-–—*•·▪◦☐□○◯✓✔☑✅►>#\uFE0F]*(\[[ x]?\]\s*)?/i, "").replace(/\*\*|__/g, "").replace(/^\d{1,2}[.)]\s+(?=\D)/, "").replace(/\t+/g, " ").trim(), l = plano(raw);
    if (!/[a-z0-9]/.test(l)) continue;
    if (/^(sub)?total|^suma\b|^saldo|^balance|^me quedan?\b/.test(l)) { skipped.push(raw); continue; }
    // --- Títulos de sección, mes o día ---
    const solo = l.replace(/[^a-zñ0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    let hm = new RegExp("^(?:mes de )?(" + MESN + ")(?: (?:de |del )?(20\\d\\d))?$").exec(solo);
    if (hm) { const y = +(hm[2] || t.slice(0, 4)), f = (yy) => yy + "-" + p2(mesNum(hm[1])); mesCtx = f(y);
      if (!hm[2]) { // el año que digan sus propios renglones; si no, el mes más reciente
        const blo = []; for (const x of lines.slice(li + 1)) { if (!x.trim() || titulo(x) || CAPS(x.trim())) break; blo.push(plano(x)); }
        const e = new RegExp("\\b" + hm[1].slice(0, 3) + "[a-z]* (?:de |del )?(20\\d\\d)\\b").exec(blo.join("\n"));
        if (e) mesCtx = f(+e[1]); else if (old && mesCtx > t.slice(0, 7)) mesCtx = f(y - 1);
      } desde = false; ctxFreq = ""; diaCtx = ""; if (["tarea", "meta", "presupuesto"].includes(ctx)) ctx = ""; continue; }
    hm = new RegExp("^(?:(?:" + DSEM.join("|") + ") )?(\\d{1,2}) (?:de )?(" + MESN + ")(?: (?:de |del )?(20\\d\\d))?$").exec(solo);
    if (hm && +hm[1] >= 1 && +hm[1] <= 31) { const f = (yy) => { const ym = yy + "-" + p2(mesNum(hm[2])); return ym + "-" + p2(Math.min(+hm[1], daysIn(ym))); }, y = +(hm[3] || t.slice(0, 4)); diaCtx = !hm[3] && old && f(y) > t ? f(y - 1) : f(y); continue; }
    let c = titulo(l);
    const conTotal = /^(mis )?(ingresos|gastos|pagos|deudas|servicios|suscripciones)\b/.test(l) && titulo(l.replace(/[$€]?\s*\d[\d.,]*.*$/, ""));
    if (!c && conTotal) { c = conTotal; skipped.push(raw); }
    if (c) {
      const hmes = c !== "meta" && c !== "tarea" && new RegExp("\\bde (" + MESN + ")\\b(?: (?:de |del )?(20\\d\\d))?( en adelante)?").exec(l);
      desde = !!(hmes && hmes[3]); ctxFreq = "";
      once = c === "deuda"; medeben = c === "medeben"; grupo = "";
      ctx = c === "deuda" ? "pago" : c === "medeben" ? "ingreso" : c;
      if (ctx === "tarea" || ctx === "meta" || ctx === "presupuesto" || (ctx === "pago" && /fij|mensual|suscrip|servicio/.test(l))) { mesCtx = ""; diaCtx = ""; }
      if (hmes) { mesCtx = (hmes[2] || anio(mesNum(hmes[1]))) + "-" + p2(mesNum(hmes[1])); diaCtx = ""; }
      if (c === "tarea" && CAPS(orig.trim())) grupo = "";
      continue;
    }
    const cf = /^(?:pagos? )?(cada mes|mensual(?:es)?|cada año|anual(?:es)?|cada semana|semanal(?:es)?)$/.exec(solo);
    if (cf) { ctx = "pago"; ctxFreq = /mes|mensual/.test(cf[1]) ? "mensual" : /sem/.test(cf[1]) ? "semanal" : "anual"; mesCtx = diaCtx = grupo = ""; once = medeben = desde = false; continue; }
    const sigL = lines.slice(li + 1).find((x) => x.trim());
    if (old && CAPS(orig.trim()) && sigL && !CAPS(sigL.trim())) { ctx = "tarea"; grupo = cap(raw.toLowerCase()).slice(0, 40); mesCtx = diaCtx = ctxFreq = ""; once = medeben = desde = false; continue; }
    // --- "Cuándo: qué" ---
    const dos = old && /^([^:$]{3,70}):\s+(\S.*)$/.exec(raw), cu = dos && leeCuando(dos[1], anio, desde ? mesCtx : "");
    if (cu) { out.push(...apunteFechado(cu, dos[2], { ctx, grupo, done, medeben, mesCtx }, t, st)); continue; }
    if (!/\d/.test(l) && /:\s*$/.test(l)) { ctx = /super|compra|lista|hacer/.test(l) || old ? "tarea" : ""; once = medeben = false; grupo = cap(raw.replace(/[\s:]+$/, "")).slice(0, 40); continue; }
    if (ctx === "meta" || ((!ctx || ctx === "tarea") && (METAS.test(l) || (old && METAS2.test(l))))) {
      const o = leeMeta(raw, t, done), n = plano(o.name);
      if ((st.goals || []).some((g) => plano(g.name) === n)) { o.on = false; o.warn = "Ya la tienes"; }
      out.push(o); continue;
    }
    if (ctx === "presupuesto") {
      const m = new RegExp(NUMS).exec(l);
      if (m) { const nom = limpiaNombre(raw.slice(0, m.index) + raw.slice(m.index + m[0].length)), k = Object.keys(CATS).find((x) => plano(CATS[x][0]).includes(plano(nom)) && nom.length > 3); out.push({ on: true, type: "presupuesto", name: nom || "Presupuesto", amount: numMil(m[1], m[2]), cat: k || guessCat(nom) || "otros", date: "", freq: "una", done: false, warn: "" }); continue; }
    }
    const full = raw;
    const cut = (re) => { const m = re.exec(l); if (!m) return null; raw = raw.slice(0, m.index) + " " + raw.slice(m.index + m[0].length); l = l.slice(0, m.index) + " " + l.slice(m.index + m[0].length); return m; };
    // --- Cada cuánto ---
    let freq = "", days = [], soft = false, date = "", md = null, quin = false, rel = "", nd = false;
    if (cut(/\b(cada (2|dos) semanas)\b/)) freq = "quincenal";
    else if (cut(/\b(bimestral(es)?|(de )?cada (2|dos) meses|(al|por) bimestre)\b/)) freq = "bimestral";
    else if (cut(/\b(trimestral(es)?|cada (3|tres) meses)\b/)) freq = "trimestral";
    else if (cut(/\b(semestral(es)?|cada (6|seis) meses)\b/)) freq = "semestral";
    else if (cut(/\b(anual(es)?|cada año|al año|por año)(?![a-zñ])/)) freq = "anual";
    else if (cut(/\b(quincenal(es)?|(cada|por|a la) quincena|cada (15|quince) dias)\b/)) quin = true;
    else if (cut(/\b(semanal(es)?|(cada|por|a la) semana)\b/)) freq = "semanal";
    else if (cut(/\b(mensual(es)?|(de )?cada mes|(al|por|del) mes)\b|\/\s*mes\b/) || /\bmensualidad\b/.test(l)) freq = "mensual";
    if (!freq && !quin && ctxFreq && ctx === "pago") freq = ctxFreq;
    // --- Cuándo ---
    let m;
    if ((m = cut(/\b(\d{4})-(\d{2})-(\d{2})\b/)) && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) date = m[1] + "-" + m[2] + "-" + p2(Math.min(+m[3], daysIn(m[1] + "-" + m[2])));
    else if ((m = cut(new RegExp("(?:\\b(?:para el|vence el|el|dia)\\s+)?\\b(\\d{1,2})\\s*(?:de\\s+|\\/|-)?(" + MESN + ")\\b\\.?(?:\\s*(?:del?\\s+)?(20\\d{2}))?"))) && +m[1] >= 1 && +m[1] <= 31) md = [+m[1], mesNum(m[2]), m[3]];
    else if ((m = /(?:\b(?:para el|vence el|el|dia)\s+)?(?<![\d$.,])(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{4}|\d{2}))?(?![\d.,\/])/.exec(l)) && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) { cut(new RegExp(m[0].replace(/[\/-]/g, "\\$&"))); md = [+m[1], +m[2], m[3] && (m[3].length === 2 ? "20" + m[3] : m[3])]; }
    else if ((m = cut(/\b(?:(?:los|el)\s+)?dias?\s+(\d{1,2})\s*(?:y|,|\/)\s*(\d{1,2}|ultimo|fin de mes)\b|\b(?:los|el)\s+(\d{1,2})\s+y\s+(?:el\s+)?(\d{1,2}|ultimo|fin de mes)\b|\b(15)\s+y\s+(30|31|ultimo|fin de mes)\b/))) { days = [m[1] || m[3] || m[5], m[2] || m[4] || m[6]].map((x) => +x || 31); }
    else if (cut(/\b((a|el|cada)\s+)?(fin de mes|ultimo dia( del mes)?|dia ultimo)\b/)) days = [31];
    else if ((m = cut(/\b(?:(?:cada|el|los)\s+)?dias?\s+(\d{1,2})\b(?:\s+de cada mes)?/))) days = [+m[1]];
    else if ((m = cut(/\bcada\s+(\d{1,2})\b(?!\s*(dias|meses|semanas|años))/))) days = [+m[1]];
    else if ((m = cut(/\b(?:para el|vence el|vence|el)\s+(\d{1,2})\b(?![.,]\d|\s*(%|kg|gb|mil\b|pesos))/))) { days = [+m[1]]; soft = true; }
    else if (old && (m = new RegExp("\\b(pasado mañana|(?<!la )mañana|hoy|antier|anteayer|ayer|(?<!cada |todos los )(?:(?:para el|el|este|proximo) )?(?:" + DSEM.join("|") + "))(?![a-zñ])").exec(l))) { rel = raw; cut(new RegExp(m[0] + "(?![a-zñ])")); }
    else if (cut(/\bpasado mañana(?![a-zñ])/)) date = addDays(t, 2);
    else if (cut(/(?<!la )\bmañana(?![a-zñ])/)) date = addDays(t, 1);
    else if (cut(/\bhoy\b/)) date = t;
    else if (cut(/\b(antier|anteayer)\b/)) date = addDays(t, -2);
    else if (cut(/\bayer\b/)) date = addDays(t, -1);
    else if ((m = cut(new RegExp("\\b(?:(cada|todos los)\\s+|(?:para el|el|este|proximo)\\s+)?(" + DSEM.join("|") + ")s?\\b")))) { date = addDays(t, (DSEM.indexOf(m[2]) - toDate(t).getDay() + 7) % 7); if (m[1]) freq = "semanal"; }
    if (md || (date && !freq)) cut(new RegExp("\\b(" + DSEM.join("|") + ")\\b"));
    if (mesCtx && !md && !date && !freq && !quin && ctx !== "tarea") {
      if (days.length === 1) { date = mesCtx + "-" + p2(Math.min(days[0], daysIn(mesCtx))); days = []; }
      else if (!days.length && diaCtx.slice(0, 7) !== mesCtx) { date = mesCtx + "-01"; nd = true; }
    }
    if (diaCtx && !md && !date && !freq && !quin && !days.length) date = diaCtx;
    const hist = !!(mesCtx || diaCtx);
    days = [...new Set(days.filter((d) => d >= 1 && d <= 31))];
    if (quin) { if (!days.length && !date && !md) days = [15, 31]; else if (days.length < 2) freq = "quincenal"; }
    // --- Cuánto ---
    const todo = VERBO.test(l), cat0 = guessCat(full);
    const pre = raw;
    let amount = null;
    const mul = (n, k) => (n === null ? null : k && /mil|k/.test(k) ? n * 1000 : n);
    if ((m = /\$\s*(\d[\d.,]*)\s*(mil|k)?\b/.exec(l)) || (m = /(?<![\w.,])(\d[\d.,]*)\s*(mil|k)?\s*(?:€|\$|(?:pesos|mxn|mx|varos|euros|usd|dolares)\b)/.exec(l))) { amount = mul(parseAmount(m[1].replace(/[.,]$/, "")), m[2]); cut(new RegExp(m[0].replace(/[$.]/g, "\\$&") + "(\\s*(pesos|mxn|mx|usd|varos))?")); }
    else if (!todo && ctx !== "tarea") {
      const re = /(?<![\w.,:\/#-])(\d[\d.,]*)(?:\s*(mil|k)\b)?(?!\w|:\d|[.,]?\d|\s*(%|kg|gb|tb|mb|megas|am\b|pm\b|hrs?\b|horas?\b|litros|dias|meses|años|veces|personas))/g, c = [];
      while ((m = re.exec(l))) if (!/\ba las?\s*$/.test(l.slice(0, m.index))) { const v = mul(parseAmount(m[1].replace(/[.,]$/, "")), m[2]); if (v && v < 1e7) c.push({ v, s: m[0] }); }
      if (c.length) {
        const big = c.reduce((a, b) => (b.v > a.v ? b : a)); amount = big.v;
        const esc2 = (s) => s.replace(/[.$]/g, "\\$&"); cut(new RegExp("(?<![\\d.,])" + esc2(big.s) + "(?!\\d)"));
        const d = c.find((x) => x !== big && Number.isInteger(x.v) && x.v <= 31);
        if (d && !days.length && !date && !md && FIJAS.includes(cat0)) { days = [d.v]; soft = true; cut(new RegExp("(?<!\\d)" + d.s + "(?!\\d)")); }
      }
    }
    // --- Qué es ---
    const lf = plano(full), inc = INGRESO.test(lf) && !(ctx === "pago" && cat0) || (ctx === "ingreso" && !FIJAS.includes(cat0)), pend = medeben || /\bme deben?\b/.test(lf), past = PASADO.test(lf), pagar = /\bpagar\b|\bdebo\b/.test(lf), when = !!(days.length || date || md || freq || quin || rel);
    const fija = (!once && (FIJAS.includes(cat0) || ctx === "pago")) || /\b(nomina|sueldo|salario|quincena)\b/.test(lf);
    let type;
    if (amount === null) type = done || todo || ctx === "tarea" ? "tarea" : when && inc ? "ingreso" : when && (pagar || fija) || ctx === "pago" ? "pago" : "tarea";
    else if ((todo && ctx !== "pago") || (ctx === "tarea" && !pagar)) type = "tarea";
    else type = inc ? "ingreso" : past || done ? "gasto" : "pago";
    if (days.length && !freq && (!soft || fija) && type !== "tarea" && !past) freq = "mensual";
    const mk = (day) => {
      const o = { on: true, type, name: "", amount, cat: "", date, freq: freq || "una", done, warn: "" };
      if (nd) o.nd = 1; if (pend) o.pend = 1; if (type === "tarea" && grupo) o.g = grupo;
      if (day) { o.date = sigDia(day, t); if (freq && FREQ_M[freq]) o.day = day; if (past && !freq && o.date > t) o.date = addMonths(o.date, -1); }
      if (md) {
        const y = +(md[2] || (dicho[md[1]] && old ? md[2] = String(dicho[md[1]]) : 0) || t.slice(0, 4)), f = (yy) => { const ym = yy + "-" + p2(md[1]); return ym + "-" + p2(Math.min(md[0], daysIn(ym))); };
        o.date = f(y);
        if (!md[2] && old && type === "tarea") o.date = [f(y - 1), f(y), f(y + 1)].sort((a, b) => Math.abs(diffDays(t, a)) - Math.abs(diffDays(t, b)))[0];
        else if (!md[2] && old && !pagar && !freq && !fija) { if (past && o.date > t) o.date = f(y - 1); }
        else if (!md[2]) { if (past && o.date > t) o.date = f(y - 1); else if (!past && o.date < t && (type === "tarea" || pagar || freq || diffDays(o.date, t) > 60)) o.date = f(y + 1); }
      }
      if (type === "tarea") { o.name = cap((done || old ? full : rel || pre).replace(/\s+/g, " ").replace(/\s+([.,;])/g, "$1").replace(/[\s,;:]+$|\s(para|el|a|antes del?)\s*$/gi, "").trim()) || full; o.amount = null; o.freq = "una"; delete o.day; return o; }
      if (type === "pago" && !pagar && !freq && amount !== null && ctx !== "pago") {
        if (!when) { if (fija) { o.freq = "mensual"; } else o.type = "gasto"; } else if (o.date && o.date <= t) o.type = "gasto"; else if (rel && !fija) o.type = "gasto";
      }
      if (type === "pago" && hist && !freq && o.date && o.date <= t) o.type = "gasto";
      if (type === "pago" && ctx === "gasto" && !when) { o.type = "gasto"; o.freq = "una"; }
      if (!when && o.type !== "gasto" && fija && !past) o.freq = "mensual";
      if (ctxFreq && o.type === "pago") o.auto = false;
      if (nd && (o.type === "pago" || o.pend)) o.date = finMes(o.date.slice(0, 7));
      if (old && !o.date && (o.freq === "mensual" || o.freq === "bimestral")) sinDia(o, t);
      if (!o.date && !old) {
        if (o.type === "gasto" || (o.type === "ingreso" && o.freq === "una" && !/\bme deben?\b/.test(lf))) o.date = t;
        else { o.date = addYM(t.slice(0, 7), 1) + "-01"; o.warn = "Pon la fecha"; }
      }
      o.name = limpiaNombre(raw);
      if (o.type === "ingreso") { o.cat = /nomina|sueldo|salario|quincena|aguinaldo|me pagan/.test(lf) ? "nomina" : /trabajo|proyecto|cliente|honorarios|freelance/.test(lf) ? "freelance" : /vent|vendi/.test(lf) ? "ventas" : "otrosing"; if (!o.name) o.name = CATS_IN[o.cat][0]; }
      else { o.cat = ctx === "pago" && CREDITO.test(lf) ? "deudas" : cat0 || "otros"; if (!o.name) { o.name = cat0 ? CATS[cat0][0] : "Sin nombre"; if (!cat0) o.warn = "Ponle un nombre"; } }
      return o;
    };
    for (const o of days.length ? days.map(mk) : [mk()]) {
      const n = plano(o.name);
      const dup = o.type === "tarea" ? st.todos.some((x) => plano(x.text) === n && x.done === !!o.done)
        : st.items.some((x) => !x.end && plano(x.name) === n && x.amount === o.amount && x.freq === o.freq && (x.freq === "una" ? x.start === o.date : x.start.slice(8) === o.date.slice(8) || (x.day && x.day === o.day))) || st.moves.some((x) => plano(x.name) === n && x.amount === o.amount && x.date === o.date);
      if (dup) { o.on = false; o.warn = "Ya la tienes"; }
      out.push(o);
    }
  }
  return { rows: uneRepetidos(out).slice(0, 400), skipped };
}
function apunteFechado(cu, body, c, t, st) {
  const bl = plano(body), base = { on: true, done: c.done, warn: "", freq: "una" };
  if (METAS.test(bl)) { const g = leeMeta(body, t, c.done); g.date = (cu.dates && cu.dates[cu.dates.length - 1]) || g.date; return [g]; }
  const mm = /\$\s*(\d[\d.,]*)\s*(mil\b|k\b)?/.exec(body) || (c.ctx !== "tarea" && !VERBO.test(bl) && new RegExp(NUMS).exec(body)), monto = mm ? numMil(mm[1], mm[2]) : null;
  const paga = /^(pagar|apartar|abonar|liquidar|transferir)\b/.test(bl), esPago = monto !== null && !VERBO.test(bl) && (paga || c.ctx !== "tarea") || (paga && c.ctx === "pago");
  if (!esPago) {
    const o = { ...base, type: "tarea", name: cap(body.trim()), amount: null, cat: "otros", date: "" };
    if (cu.dates) o.date = cu.dates[cu.dates.length - 1];
    if (cu.rec && cu.freq) o.rep = cu.freq;
    if (cu.w && !cu.day) o.w = cu.w;
    if (cu.rec && cu.day) { o.rep = "mensual"; o.date = sigDia(cu.day, t); }
    if (c.grupo) o.g = c.grupo;
    if (st.todos.some((x) => plano(x.text) === plano(o.name))) { o.on = false; o.warn = "Ya la tienes"; }
    return [o];
  }
  let resto = body.slice(0, mm ? mm.index : undefined) + " " + (mm ? body.slice(mm.index + mm[0].length) : ""), nota = cu.nota;
  const mes0 = new RegExp("\\((" + MESN + ")\\b").exec(bl);
  resto = resto.replace(/\(([^)]*)\)/g, (m, a) => { if (a.trim()) nota = [nota, a.trim()].filter(Boolean).join(". "); return " "; }).replace(/\b(cada|al) mes\b/i, " ");
  const name = limpiaNombre(resto.replace(/^\s*(apartar|abonar|liquidar|transferir)\s+(para\s+)?/i, "").replace(/^\s*para\s+/i, "")), cat = CREDITO.test(plano(name)) ? "deudas" : guessCat(name) || "otros";
  const inc = c.medeben || (c.ctx === "ingreso") || (INGRESO.test(bl) && c.ctx !== "pago"), past = PASADO.test(bl) || c.ctx === "gasto";
  const o0 = { ...base, type: inc ? "ingreso" : "pago", name: name || "Sin nombre", amount: monto, cat: inc ? "otrosing" : cat, auto: false };
  if (inc) o0.pend = 1;
  if (nota) o0.note = nota.slice(0, 120);
  let L;
  if (cu.dates) L = cu.dates.map((d) => ({ ...o0, date: d, ...(cu.nd ? { nd: 1 } : {}), ...(/\bcargo anual\b|\banualidad\b/.test(bl) ? { freq: "anual" } : {}) }));
  else {
    const o = { ...o0, freq: cu.freq || "mensual" }, ini = cu.from || "";
    if (cu.day) { const f = (a) => a + "-" + p2(Math.min(cu.day, daysIn(a))); o.day = cu.day; o.date = ini ? f(ini) : sigDia(cu.day, t); if (cu.to) o.end = finMes(cu.to); }
    else if (FREQ_M[o.freq]) { let a = ini; if (!a && mes0) { const k = mesNum(mes0[1]), c0 = t.slice(0, 7); a = c0.slice(0, 5) + p2(k); if (a < c0) a = addYM(a, 12); delete o.note; } sinDia(o, t, a); }
    else o.date = "";
    L = [o];
  }
  for (const o of L) {
    if (o.freq === "una" && o.date <= t && !paga && !inc && (past || c.ctx !== "pago" || (c.mesCtx && c.mesCtx < t.slice(0, 7)))) { o.type = "gasto"; delete o.auto; }
    if (st.items.some((x) => plano(x.name) === plano(o.name) && x.amount === o.amount && x.start === o.date && x.freq === o.freq) || st.moves.some((x) => plano(x.name) === plano(o.name) && x.amount === o.amount && x.date === o.date)) { o.on = false; o.warn = "Ya la tienes"; }
  }
  return L;
}
// "Enero: Gym $500" y, en Cada mes, "Gym $500": es el mismo pago, no dos
function uneRepetidos(out) {
  const quita = new Set(), k = (o) => plano(o.name);
  for (const r of out) {
    if (!r.nd || !FREQ_M[r.freq] || r.type === "tarea" || quita.has(r)) continue;
    const L = out.filter((o) => o !== r && !quita.has(o) && o.type === r.type && o.freq === "una" && o.amount === r.amount && o.date && k(o) === k(r));
    if (!L.length) continue;
    const suelto = (o) => o.nd || o.date === finMes(o.date.slice(0, 7)), S1 = L.filter(suelto).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (S1.length) {
      if (S1[0].date < r.date || r.freq === "mensual") r.date = finMes(S1[0].date.slice(0, 7));
      const n = (o) => (+o.date.slice(0, 4) - +r.date.slice(0, 4)) * 12 + +o.date.slice(5, 7) - +r.date.slice(5, 7);
      for (const o of S1) if (n(o) >= 0 && n(o) % FREQ_M[r.freq] === 0) quita.add(o);
    } else { const u = L.map((o) => o.date).sort().pop(); if (r.date.slice(0, 7) <= u.slice(0, 7)) r.date = finMes(addYM(u.slice(0, 7), FREQ_M[r.freq])); }
  }
  return out.filter((o) => !quita.has(o));
}
// Guarda un apunte revisado. keep: el elemento que sustituye, si ya existía
function ponApunte(o, st, t, id, keep) {
  const i = (keep && keep.id) || id();
  if (o.type === "tarea") return void st.todos.push({ id: i, text: o.name, due: o.date || "", star: !!(keep && keep.star), done: !!o.done, ...(o.g ? { g: o.g } : {}), ...(o.w ? { w: o.w } : {}), ...(o.rep ? { rep: o.rep } : {}) });
  if (o.type === "meta") return void st.goals.push({ id: i, name: o.name, target: o.amount, saved: o.saved || 0, due: o.date || "", done: !!o.done });
  if (o.type === "presupuesto") { if (o.amount) st.budgets[o.cat] = (st.budgets[o.cat] || 0) + o.amount; return; }
  const kind = o.type === "ingreso" ? "ingreso" : "gasto";
  if (o.type !== "pago" && o.freq === "una" && !o.pend && o.date <= t) return void st.moves.push({ id: i, name: o.name, amount: o.amount, kind, cat: o.cat, date: o.date, ...(o.nd ? { nd: 1 } : {}) });
  const it = { id: i, name: o.name, amount: o.amount, kind, cat: o.cat, freq: o.freq, auto: o.auto === undefined ? o.freq !== "una" : o.auto, start: o.date, end: o.end || "" };
  if (o.day && FREQ_M[o.freq]) it.day = o.day;
  if (o.nd && o.date) it.nd = 1;
  if (o.note) it.note = o.note;
  st.items.push(it);
}
function applyNotes(rows, st, t, id) { for (const o of rows) if (o.on && o.type === "presupuesto" && o.amount) delete st.budgets[o.cat]; for (const o of rows) if (o.on) ponApunte(o, st, t, id); }

// --- Reacomodar lo que se pegó con la versión anterior ---
// El id lleva la hora de creación: lo que se guardó en el mismo instante vino de una nota pegada.
function lotesPegados(st) {
  const all = [], ts = (id) => { const n = parseInt(String(id).slice(0, 8), 36); return n > 17e11 && n < 3e12 ? n : 0; };
  for (const src of ["items", "moves", "todos", "goals"]) for (const x of st[src] || []) { const n = ts(x.id); if (n) all.push({ src, x, n }); }
  all.sort((a, b) => a.n - b.n);
  const lotes = [];
  for (const e of all) { const L = lotes[lotes.length - 1]; if (L && e.n - L[L.length - 1].n < 150) L.push(e); else lotes.push([e]); }
  return lotes.filter((L) => L.length > 1);
}
// Quita todo lo que entró pegando notas; lo añadido a mano se queda
function quitaPegado(st) {
  for (const L of lotesPegados(st)) for (const { src, x } of L) {
    st[src] = st[src].filter((y) => y.id !== x.id);
    if (src === "items") for (const m of [st.paid, st.fd || {}, st.fa || {}, st.ap || {}]) for (const k in m) if (k.startsWith(x.id + "|")) delete m[k];
  }
}
// Al volver a pegar la nota: lo pagado, los días asignados, las tareas hechas y lo ahorrado pasan a los apuntes nuevos
function conservaMarcas(old, st, id) {
  const viejo = new Set(st.items.map((x) => x.id)), O = old.items.filter((x) => !viejo.has(x.id)), ids = new Set(old.items.map((x) => x.id)), N = st.items.filter((x) => !ids.has(x.id));
  const eq = (a, b) => plano(a) === plano(b);
  for (const it of O) for (const k of new Set(Object.keys(old.paid).concat(Object.keys(old.fd || {}), Object.keys(old.fa || {}), Object.keys(old.ap || {})))) {
    if (!k.startsWith(it.id + "|")) continue;
    const d = k.slice(it.id.length + 1), r = old.paid[k], f = (old.fd || {})[k], C = N.filter((n) => n.kind === it.kind && eq(n.name, it.name)).flatMap((n) => occ(n, d.slice(0, 8) + "01", finDe(d)).map((x) => [n, x])).filter(([n, x]) => !st.paid[keyOf(n.id, x)]);
    const c = C.find((x) => x[1] === d) || (C.length === 1 ? C[0] : null);
    if (c) { const q = keyOf(c[0].id, c[1]); if (r) st.paid[q] = r; if (f) { st.fd = st.fd || {}; st.fd[q] = f; } if (old.fa && k in old.fa) { st.fa = st.fa || {}; st.fa[q] = old.fa[k]; } if (old.ap && k in old.ap) { st.ap = st.ap || {}; st.ap[q] = old.ap[k]; } }
    else if (r && !r.open && !r.skip && !it.auto && r.a) st.moves.push({ id: "h" + id(), name: it.name, amount: r.a, kind: it.kind, cat: it.cat, date: r.on || d }); // ya no está en la nota, pero se pagó
  }
  for (const x of st.todos) { const o = old.todos.find((y) => y.id !== x.id && eq(y.text, x.text)); if (o && !old.todos.some((y) => y.id === x.id)) { if (o.done) x.done = true; if (o.star) x.star = true; } }
  for (const g of st.goals) { const o = (old.goals || []).find((y) => y.id !== g.id && eq(y.name, g.name)); if (o && !old.goals.some((y) => y.id === g.id)) { g.saved = Math.max(g.saved || 0, o.saved || 0); if (o.done) g.done = true; } }
}
function reorgRows(st, t) {
  const lotes = lotesPegados(st).map((L) => L.filter((e) => e.src !== "goals"));
  const rows = [], GRANDE = /viaje|vacacion|ahorro|fondo|enganche|boda|moto\b|laptop|compu|iphone|terreno|negocio|\bmeta\b/;
  for (const L of lotes) {
    if (!L.length) continue;
    const dia = ymd(new Date(L[0].n)), sig = addYM(dia.slice(0, 7), 1) + "-01";
    const conMetas = L.some((e) => e.src === "todos" && titulo(e.x.text) === "meta");
    let ctx = "";
    for (const { src, x } of L) {
      const ref = { src, id: x.id };
      if (src === "todos") {
        const base = { on: true, type: "tarea", name: x.text, amount: null, cat: "otros", date: x.due || "", freq: "una", done: !!x.done, warn: "", ref }, l = plano(x.text);
        for (const p of ["g", "w", "rep"]) if (x[p]) base[p] = x[p];
        const h = titulo(x.text) || (new RegExp("^(" + MESN + ")( (de |del )?20\\d\\d)?$").test(l.replace(/[^a-zñ0-9 ]/g, "").trim()) ? "mes" : "");
        if (h) { ctx = h; rows.push({ ...base, on: false, hint: "Era un título de tu nota" }); continue; }
        if ((ctx === "meta" && (!VERBO.test(l) || /^leer\b/.test(l))) || METAS.test(l) || METAS2.test(l)) { const m = leeMeta(x.text, t, !!x.done); rows.push({ ...m, date: m.date || x.due || "", ref, hint: "Estaba en tareas" }); continue; }
        rows.push(base);
      } else if (src === "moves") {
        const hoyFalso = x.date === dia, o = { on: true, type: x.kind === "ingreso" ? "ingreso" : "gasto", name: x.name, amount: x.amount, cat: x.cat, date: hoyFalso ? "" : x.date, freq: "una", done: false, warn: "", ref };
        if (x.nd) o.nd = 1;
        if (hoyFalso) o.hint = "Estaba como si fuera de ese día";
        if (hoyFalso && o.type === "gasto" && (METAS.test(plano(x.name)) || (GRANDE.test(plano(x.name)) && (conMetas || x.amount >= 1000)))) { o.type = "meta"; o.saved = 0; o.hint = "Parece una meta. Tócala si no lo es"; }
        rows.push(o);
      } else {
        const inventada = x.start === sig && !x.day && (x.freq === "una" || !!FREQ_M[x.freq]);
        const o = { on: true, type: x.kind === "ingreso" ? "ingreso" : "pago", name: x.name, amount: x.amount, cat: x.cat, date: inventada ? "" : x.start, freq: x.freq, done: false, warn: "", ref, auto: x.auto, end: x.end };
        for (const p of ["day", "nd", "note"]) if (x[p]) o[p] = x[p];
        if (x.kind === "ingreso" && x.freq === "una") o.pend = 1;
        if (inventada) { o.hint = "Tu nota no traía el día"; if (x.freq === "mensual" || x.freq === "bimestral") sinDia(o, t, sig.slice(0, 7)); }
        rows.push(o);
      }
    }
  }
  return rows;
}
function applyReorg(rows, st, t, id) {
  for (const o of rows) {
    const { src, id: rid } = o.ref, i = st[src].findIndex((x) => x.id === rid);
    if (i < 0) continue;
    const old = st[src][i], n = { ...o }, before = { items: st.items.length };
    if (o.on && src === "todos" && o.type === "tarea") { Object.assign(old, { text: o.name, due: o.date || "" }); continue; }
    st[src].splice(i, 1);
    if (o.on) ponApunte(n, st, t, id, old);
    if (src === "items") {
      const sigue = o.on && st.items.length === before.items; // sigue siendo un pago programado
      for (const k in st.paid) if (k.startsWith(rid + "|") && (!sigue || ((!o.date || o.hint) && old.auto && st.paid[k].on === k.slice(rid.length + 1)))) delete st.paid[k];
    }
  }
}
