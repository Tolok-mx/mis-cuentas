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

function parseNotes(text, t, st) {
  const out = [], skipped = [];
  let ctx = "";
  const lines = [];
  for (const L of String(text).slice(0, 60000).split(/\r?\n/)) {
    const nums = L.match(/(?:\$\s*)?\d[\d.,]*\d|\d/g) || [];
    // "Luz 500, agua 200, renta 3000" son tres apuntes
    if (nums.length > 1 && /[,;]\s+[a-záéíóúñ]/i.test(L) && L.split(/[,;]\s+(?=[a-záéíóúñ])/i).every((x) => /\d/.test(x))) lines.push(...L.split(/[,;]\s+(?=[a-záéíóúñ])/i)); else lines.push(L);
  }
  for (const orig of lines) {
    const done = /^\s*[-*•]?\s*(\[x\]|[✓✔☑✅])/i.test(orig);
    let raw = orig.replace(/^[\s\-–—*•·▪◦☐□○◯✓✔☑✅►>\uFE0F]*(\[[ x]?\]\s*)?/i, "").replace(/^\d{1,2}[.)]\s+(?=\D)/, "").replace(/\t+/g, " ").trim(), l = plano(raw);
    if (!/[a-z0-9]/.test(l)) continue;
    if (/^(sub)?total|^suma\b|^saldo|^balance|^me quedan?\b/.test(l)) { skipped.push(raw); continue; }
    if (!/\d/.test(l)) {
      const h = l.replace(/[:.]+$/, "").replace(/[^a-zñ ]/g, " ").replace(/\s+/g, " ").trim(), colon = /:\s*$/.test(l);
      const is = (re) => new RegExp("^(mis |los |las |lista de )?(" + re + ")( (fijos|fijas|variables|mensuales|pendientes|del mes|de este mes|por hacer|por pagar|de (" + MESN + ")))*$").test(h);
      const c = is("ingresos?|entradas|sueldos?|cobros a favor") ? "ingreso" : is("pagos?|gastos fijos|gastos mensuales|fijos|suscripciones|servicios|deudas|por pagar|recibos|cobros|seguros") ? "pago" : is("gastos?|compras|gastado") ? "gasto" : is("tareas|pendientes|to ?do|to do list|por hacer|recordatorios|cosas|cosas por hacer|quehaceres") ? "tarea" : "";
      if (c) { ctx = c; continue; }
      if (colon) { ctx = /super|compra|lista|hacer/.test(h) ? "tarea" : ""; continue; }
    }
    const full = raw;
    const cut = (re) => { const m = re.exec(l); if (!m) return null; raw = raw.slice(0, m.index) + " " + raw.slice(m.index + m[0].length); l = l.slice(0, m.index) + " " + l.slice(m.index + m[0].length); return m; };
    // --- Cada cuánto ---
    let freq = "", days = [], soft = false, date = "", md = null, quin = false;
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
    else if (cut(/\bpasado mañana(?![a-zñ])/)) date = addDays(t, 2);
    else if (cut(/(?<!la )\bmañana(?![a-zñ])/)) date = addDays(t, 1);
    else if (cut(/\bhoy\b/)) date = t;
    else if (cut(/\b(antier|anteayer)\b/)) date = addDays(t, -2);
    else if (cut(/\bayer\b/)) date = addDays(t, -1);
    else if ((m = cut(new RegExp("\\b(?:(cada|todos los)\\s+|(?:para el|el|este|proximo)\\s+)?(" + DSEM.join("|") + ")s?\\b")))) { date = addDays(t, (DSEM.indexOf(m[2]) - toDate(t).getDay() + 7) % 7); if (m[1]) freq = "semanal"; }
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
    const lf = plano(full), inc = INGRESO.test(lf) && !(ctx === "pago" && cat0) || ctx === "ingreso", past = PASADO.test(lf), pagar = /\bpagar\b|\bdebo\b/.test(lf), when = !!(days.length || date || md || freq || quin);
    const fija = FIJAS.includes(cat0) || ctx === "pago" || /\b(nomina|sueldo|salario|quincena)\b/.test(lf);
    let type;
    if (amount === null) type = done || todo || ctx === "tarea" ? "tarea" : when && inc ? "ingreso" : when && (pagar || fija) || ctx === "pago" ? "pago" : "tarea";
    else if ((todo && ctx !== "pago") || (ctx === "tarea" && !pagar)) type = "tarea";
    else type = inc ? "ingreso" : past || done ? "gasto" : "pago";
    if (days.length && !freq && (!soft || fija) && type !== "tarea" && !past) freq = "mensual";
    const mk = (day) => {
      const o = { on: true, type, name: "", amount, cat: "", date, freq: freq || "una", done, warn: "" };
      if (day) { o.date = sigDia(day, t); if (freq && FREQ_M[freq]) o.day = day; if (past && !freq && o.date > t) o.date = addMonths(o.date, -1); }
      if (md) {
        const y = +(md[2] || t.slice(0, 4)), f = (yy) => { const ym = yy + "-" + p2(md[1]); return ym + "-" + p2(Math.min(md[0], daysIn(ym))); };
        o.date = f(y);
        if (!md[2]) { if (past && o.date > t) o.date = f(y - 1); else if (!past && o.date < t && (type === "tarea" || pagar || freq || diffDays(o.date, t) > 60)) o.date = f(y + 1); }
      }
      if (type === "tarea") { o.name = cap((done ? full : pre).replace(/\s+/g, " ").replace(/\s+([.,;])/g, "$1").replace(/[\s,;:]+$|\s(para|el|a|antes del?)\s*$/gi, "").trim()) || full; o.amount = null; o.freq = "una"; delete o.day; return o; }
      if (type === "pago" && !pagar && !freq && amount !== null && ctx !== "pago") {
        if (!when) { if (fija) { o.freq = "mensual"; } else o.type = "gasto"; } else if (o.date && o.date <= t) o.type = "gasto";
      }
      if (type === "pago" && ctx === "gasto" && !when) { o.type = "gasto"; o.freq = "una"; }
      if (!when && o.type !== "gasto" && fija && !past) o.freq = "mensual";
      if (!o.date) {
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
// Guarda los apuntes revisados dentro del estado
function applyNotes(rows, st, t, id) {
  for (const o of rows) {
    if (!o.on) continue;
    if (o.type === "tarea") { st.todos.push({ id: id(), text: o.name, due: o.date || "", star: false, done: !!o.done }); continue; }
    const kind = o.type === "ingreso" ? "ingreso" : "gasto";
    if (o.type !== "pago" && o.freq === "una" && o.date <= t) st.moves.push({ id: id(), name: o.name, amount: o.amount, kind, cat: o.cat, date: o.date });
    else { const it = { id: id(), name: o.name, amount: o.amount, kind, cat: o.cat, freq: o.freq, auto: o.freq !== "una", start: o.date, end: "" }; if (o.day && FREQ_M[o.freq]) it.day = o.day; st.items.push(it); }
  }
}
