// Convierte notas escritas a mano en pagos, ingresos, gastos y tareas. Todo ocurre en el teléfono.
const GUESS = [
  [/seguro/i, "seguros"], [/renta\b|alquiler|hipoteca|mantenimiento|casa\b/i, "hogar"], [/\bluz\b|\bcfe\b|\bagua\b|\bgas\b|electric/i, "suministros"],
  [/fibra|m[oó]vil|internet|digi\b|movistar|vodafone|telcel|telmex|izzi|totalplay|megacable|celular|tel[eé]fono|at&t/i, "internet"],
  [/netflix|spotify|icloud|prime\b|\bhbo|disney|youtube|gpt|claude|premium|suscrip|\bmax\b/i, "suscripciones"],
  [/pr[eé]stamo|cr[eé]dito|tarjeta|financia|cuota|deuda|mensualidad/i, "deudas"],
  [/\bs[uú]per(mercado)?\b|mercad(o\b(?! libre)|ona)|despensa|soriana|chedraui|costco|lidl|aldi|carrefour|oxxo|walmart|bodega aurrer/i, "comida"],
  [/restaurante|\bcena|comida|desayuno|tacos|caf[eé]|burger|pizza|\bbar\b|starbucks/i, "restaurantes"],
  [/gasolina|gasoil|uber|didi|taxi|cami[oó]n|metro\b|estacionamiento|parking|coche|carro|\bauto\b/i, "transporte"],
  [/\bgym\b|gimnasio|farmacia|m[eé]dico|dentista|doctor|medicina/i, "salud"], [/impuesto|\bsat\b|predial|tenencia|\biva\b|contador|gestor|aut[oó]nomo/i, "impuestos"],
  [/\bcine|juego|concierto|fiesta/i, "ocio"], [/vuelo|hotel|viaje|avi[oó]n/i, "viajes"], [/ropa|amazon|zara|zapat|tenis|liverpool|mercado libre|shein/i, "compras"],
];
const guessCat = (s) => (GUESS.find((g) => g[0].test(s)) || [])[1] || "";
const FIJAS = ["hogar", "suministros", "internet", "suscripciones", "seguros", "deudas", "impuestos"];
const plano = (s) => s.toLowerCase().replace(/[áéíóúü]/g, (c) => "aeiouu"["áéíóúü".indexOf(c)]);
const MESN = "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|may|jun|jul|ago|sept|sep|oct|nov|dic";
const mesNum = (m) => (m.startsWith("set") ? 9 : MESC.findIndex((x) => m.startsWith(x)) + 1);
const DSEM = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const VERBO = /^(llamar|comprar|ir|mandar|enviar|recoger|sacar|hacer|agendar|revisar|renovar|llevar|limpiar|arreglar|pedir|preguntar|buscar|imprimir|cita|recordar|avisar|terminar|estudiar|lavar|reservar|cambiar|devolver|escribir|contestar|entregar|preparar|organizar|ver|leer|cancelar|confirmar|junta|reunion|cumple\w*)\b/;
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
  return cap(s).slice(0, 80);
}

const TITULOS = [
  ["meta", "metas?|objetivos?|propositos?|metas de ahorro|metas financieras|ahorros|plan de ahorro"], ["presupuesto", "presupuestos?"],
  ["medeben", "me deben|por cobrar|cobros a favor"], ["ingreso", "ingresos?|entradas|sueldos?"],
  ["deuda", "deudas?|por pagar|pagos pendientes|pendientes? (de|por) pag(o|ar)|debo|cuentas por pagar"],
  ["pago", "pagos?|gastos fijos|gastos mensuales|gastos recurrentes|fijos|mensualidades|suscripciones|servicios|recibos|cobros|seguros"],
  ["gasto", "gastos?|compras|gastado|gastos variables|gastos hormiga"], ["tarea", "tareas|pendientes|to ?do|to do list|por hacer|recordatorios|cosas|quehaceres|cosas por hacer"],
];
const COLA = "( (fijos|fijas|variables|mensual(es)?|pendientes|del mes|del año|de este (mes|año)|por hacer|por pagar|personales|financieras|mias|a (corto|mediano|largo) plazo|(de |del )?(" + MESN + ")))*";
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
  let l = plano(raw), m, saved = 0, amount = null, date = "";
  const cut = (re) => { const x = re.exec(l); if (x) { raw = raw.slice(0, x.index) + " " + raw.slice(x.index + x[0].length); l = l.slice(0, x.index) + " " + l.slice(x.index + x[0].length); } return x; };
  if ((m = cut(new RegExp("(?:\\b(?:para el|para|antes del?|en|el)\\s+)?(?:\\b(\\d{1,2})\\s+de\\s+)?\\b(" + MESN + ")\\b(?:\\s*(?:del?\\s+)?(20\\d\\d))?")))) {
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
  let ctx = "", once = false, medeben = false, mesCtx = "", diaCtx = "", grupo = "";
  const lines = [];
  for (const L of String(text).slice(0, 60000).split(/\r?\n/)) {
    const nums = L.match(/(?:\$\s*)?\d[\d.,]*\d|\d/g) || [];
    // "Luz 500, agua 200, renta 3000" son tres apuntes
    if (nums.length > 1 && /[,;]\s+[a-záéíóúñ]/i.test(L) && L.split(/[,;]\s+(?=[a-záéíóúñ])/i).every((x) => /\d/.test(x))) lines.push(...L.split(/[,;]\s+(?=[a-záéíóúñ])/i)); else lines.push(L);
  }
  for (const orig of lines) {
    const done = /^\s*[-*•]?\s*(\[x\]|[✓✔☑✅])/i.test(orig);
    let raw = orig.replace(/^[\s\-–—*•·▪◦☐□○◯✓✔☑✅►>#\uFE0F]*(\[[ x]?\]\s*)?/i, "").replace(/\*\*|__/g, "").replace(/^\d{1,2}[.)]\s+(?=\D)/, "").replace(/\t+/g, " ").trim(), l = plano(raw);
    if (!/[a-z0-9]/.test(l)) continue;
    if (/^(sub)?total|^suma\b|^saldo|^balance|^me quedan?\b/.test(l)) { skipped.push(raw); continue; }
    // --- Títulos de sección, mes o día ---
    const solo = l.replace(/[^a-zñ0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    let hm = new RegExp("^(?:mes de )?(" + MESN + ")(?: (?:de |del )?(20\\d\\d))?$").exec(solo);
    if (hm) { const y = +(hm[2] || t.slice(0, 4)), f = (yy) => yy + "-" + p2(mesNum(hm[1])); mesCtx = !hm[2] && old && f(y) > t.slice(0, 7) ? f(y - 1) : f(y); diaCtx = ""; if (["tarea", "meta", "presupuesto"].includes(ctx)) ctx = ""; continue; }
    hm = new RegExp("^(?:(?:" + DSEM.join("|") + ") )?(\\d{1,2}) (?:de )?(" + MESN + ")(?: (?:de |del )?(20\\d\\d))?$").exec(solo);
    if (hm && +hm[1] >= 1 && +hm[1] <= 31) { const f = (yy) => { const ym = yy + "-" + p2(mesNum(hm[2])); return ym + "-" + p2(Math.min(+hm[1], daysIn(ym))); }, y = +(hm[3] || t.slice(0, 4)); diaCtx = !hm[3] && old && f(y) > t ? f(y - 1) : f(y); continue; }
    let c = titulo(l);
    const conTotal = /^(mis )?(ingresos|gastos|pagos|deudas|servicios|suscripciones)\b/.test(l) && titulo(l.replace(/[$€]?\s*\d[\d.,]*.*$/, ""));
    if (!c && conTotal) { c = conTotal; skipped.push(raw); }
    if (c) {
      once = c === "deuda"; medeben = c === "medeben"; grupo = "";
      ctx = c === "deuda" ? "pago" : c === "medeben" ? "ingreso" : c;
      if (ctx === "tarea" || ctx === "meta" || ctx === "presupuesto" || (ctx === "pago" && /fij|mensual|suscrip|servicio/.test(l))) { mesCtx = ""; diaCtx = ""; }
      continue;
    }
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
        const y = +(md[2] || t.slice(0, 4)), f = (yy) => { const ym = yy + "-" + p2(md[1]); return ym + "-" + p2(Math.min(md[0], daysIn(ym))); };
        o.date = f(y);
        if (!md[2] && old && type === "tarea") o.date = [f(y - 1), f(y), f(y + 1)].sort((a, b) => Math.abs(diffDays(t, a)) - Math.abs(diffDays(t, b)))[0];
        else if (!md[2] && old && !pagar && !freq && !fija) { if (past && o.date > t) o.date = f(y - 1); }
        else if (!md[2]) { if (past && o.date > t) o.date = f(y - 1); else if (!past && o.date < t && (type === "tarea" || pagar || freq || diffDays(o.date, t) > 60)) o.date = f(y + 1); }
      }
      if (type === "tarea") { o.name = cap((done ? full : rel || pre).replace(/\s+/g, " ").replace(/\s+([.,;])/g, "$1").replace(/[\s,;:]+$|\s(para|el|a|antes del?)\s*$/gi, "").trim()) || full; o.amount = null; o.freq = "una"; delete o.day; return o; }
      if (type === "pago" && !pagar && !freq && amount !== null && ctx !== "pago") {
        if (!when) { if (fija) { o.freq = "mensual"; } else o.type = "gasto"; } else if (o.date && o.date <= t) o.type = "gasto"; else if (rel && !fija) o.type = "gasto";
      }
      if (type === "pago" && hist && !freq && o.date && o.date <= t) o.type = "gasto";
      if (type === "pago" && ctx === "gasto" && !when) { o.type = "gasto"; o.freq = "una"; }
      if (!when && o.type !== "gasto" && fija && !past) o.freq = "mensual";
      if (!o.date && !old) {
        if (o.type === "gasto" || (o.type === "ingreso" && o.freq === "una" && !/\bme deben?\b/.test(lf))) o.date = t;
        else { o.date = addYM(t.slice(0, 7), 1) + "-01"; o.warn = "Pon la fecha"; }
      }
      o.name = limpiaNombre(raw);
      if (o.type === "ingreso") { o.cat = /nomina|sueldo|salario|quincena|aguinaldo|me pagan/.test(lf) ? "nomina" : /trabajo|proyecto|cliente|honorarios|freelance/.test(lf) ? "freelance" : /vent|vendi/.test(lf) ? "ventas" : "otrosing"; if (!o.name) o.name = CATS_IN[o.cat][0]; }
      else { o.cat = cat0 || "otros"; if (!o.name) { o.name = cat0 ? CATS[cat0][0] : "Sin nombre"; if (!cat0) o.warn = "Ponle un nombre"; } }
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
  return { rows: out.slice(0, 300), skipped };
}
// Guarda un apunte revisado. keep: el elemento que sustituye, si ya existía
function ponApunte(o, st, t, id, keep) {
  const i = (keep && keep.id) || id();
  if (o.type === "tarea") return void st.todos.push({ id: i, text: o.name, due: o.date || "", star: !!(keep && keep.star), done: !!o.done, ...(o.g ? { g: o.g } : {}) });
  if (o.type === "meta") return void st.goals.push({ id: i, name: o.name, target: o.amount, saved: o.saved || 0, due: o.date || "", done: !!o.done });
  if (o.type === "presupuesto") { if (o.amount) st.budgets[o.cat] = (st.budgets[o.cat] || 0) + o.amount; return; }
  const kind = o.type === "ingreso" ? "ingreso" : "gasto";
  if (o.type !== "pago" && o.freq === "una" && !o.pend && o.date <= t) return void st.moves.push({ id: i, name: o.name, amount: o.amount, kind, cat: o.cat, date: o.date, ...(o.nd ? { nd: 1 } : {}) });
  const it = { id: i, name: o.name, amount: o.amount, kind, cat: o.cat, freq: o.freq, auto: o.auto === undefined ? o.freq !== "una" : o.auto, start: o.date, end: o.end || "" };
  if (o.day && FREQ_M[o.freq]) it.day = o.day;
  st.items.push(it);
}
function applyNotes(rows, st, t, id) { for (const o of rows) if (o.on) ponApunte(o, st, t, id); }

// --- Reacomodar lo que se pegó con la versión anterior ---
// El id lleva la hora de creación: lo que se guardó en el mismo instante vino de una nota pegada.
function reorgRows(st, t) {
  const all = [], ts = (id) => { const n = parseInt(String(id).slice(0, 8), 36); return n > 17e11 && n < 3e12 ? n : 0; };
  for (const src of ["items", "moves", "todos"]) for (const x of st[src]) { const n = ts(x.id); if (n) all.push({ src, x, n }); }
  all.sort((a, b) => a.n - b.n);
  const lotes = [];
  for (const e of all) { const L = lotes[lotes.length - 1]; if (L && e.n - L[L.length - 1].n < 150) L.push(e); else lotes.push([e]); }
  const rows = [], GRANDE = /viaje|vacacion|ahorro|fondo|enganche|boda|moto\b|laptop|compu|iphone|terreno|negocio|\bmeta\b/;
  for (const L of lotes) {
    if (L.length < 2) continue;
    const dia = ymd(new Date(L[0].n)), sig = addYM(dia.slice(0, 7), 1) + "-01";
    const conMetas = L.some((e) => e.src === "todos" && titulo(e.x.text) === "meta");
    let ctx = "";
    for (const { src, x } of L) {
      const ref = { src, id: x.id };
      if (src === "todos") {
        const base = { on: true, type: "tarea", name: x.text, amount: null, cat: "otros", date: x.due || "", freq: "una", done: !!x.done, warn: "", ref }, l = plano(x.text);
        if (x.g) base.g = x.g;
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
        if (x.day) o.day = x.day;
        if (x.kind === "ingreso" && x.freq === "una") o.pend = 1;
        if (inventada) o.hint = "Tu nota no traía el día";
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
      for (const k in st.paid) if (k.startsWith(rid + "|") && (!sigue || (!o.date && old.auto && st.paid[k].on === k.slice(rid.length + 1)))) delete st.paid[k];
    }
  }
}
