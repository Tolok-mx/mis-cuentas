import { readFileSync as R } from "node:fs"; import assert from "node:assert/strict";
const d = new URL(".", import.meta.url), f = (n) => R(new URL(n, d), "utf8");
const K = new Function(f("core.js") + f("notes.js") + ";return {parseNotes,applyNotes,quitaPegado,conservaMarcas,reorgRows,applyReorg,emptyState,occ,summary}")();
const t = "2026-12-31", go = (s, st = K.emptyState()) => K.parseNotes(s, t, st);
const s = (o) => [o.type, o.name, o.amount, o.date, o.freq, o.cat].join("|");
const T = {
  "SEGURO AEGON SALUD—> 183€ / DÍA 1": "pago|Seguro Aegon Salud|183|2027-01-01|mensual|seguros",
  "GASOIL —> 2800€ (de media) DÍA 10": "pago|Gasoil|2800|2027-01-10|mensual|transporte",
  "Netflix 299 el 5": "pago|Netflix|299|2027-01-05|mensual|suscripciones",
  "Renta $7,800 día 1 de cada mes": "pago|Renta|7800|2027-01-01|mensual|hogar",
  "CFE 540.50 bimestral 15 de enero": "pago|CFE|540.5|2027-01-15|bimestral|suministros",
  "Pagar tenencia $1,200 el 15 de marzo": "pago|Tenencia|1200|2027-03-15|una|impuestos",
  "pagar dentista 900 el viernes": "pago|Dentista|900|2027-01-01|una|salud",
  "Nómina 12 mil cada mes el 28": "ingreso|Nómina|12000|2027-01-28|mensual|nomina",
  "gasté 350 en tacos ayer": "gasto|Tacos|350|2026-12-30|una|restaurantes",
  "Súper 1,250": "gasto|Súper|1250|2026-12-31|una|comida",
  "- [ ] Llamar al banco mañana": "tarea|Llamar al banco|||".replace("|||", "||2027-01-01|una|"),
  "Comprar 2 focos": "tarea|Comprar 2 focos|||una|".replace("|||", "|||"),
  "comprar tenis $1299": "tarea|Comprar tenis $1299|||una|",
  "Pasear al perro": "tarea|Pasear al perro|||una|",
  "Juan me debe 500": "ingreso|Juan me debe|500|2027-01-01|una|otrosing", "Debo 300 a Luis": "pago|Luis|300|2027-01-01|una|otros", "me pagan la clase 800 el 10": "ingreso|Clase|800|2027-01-10|una|nomina",
  "Internet y celular: 649": "pago|Internet y celular|649|2027-01-01|mensual|internet",
  "Luz día 12": "pago|Luz||2027-01-12|mensual|suministros",
  "Spotify 139 mensual": "pago|Spotify|139|2027-01-01|mensual|suscripciones",
  "Gym 599 03/01": "pago|Gym|599|2027-01-03|una|salud",
  "iCloud 200GB $49 día 16": "pago|ICloud 200GB|49|2027-01-16|mensual|suscripciones",
  "Clases de inglés $400 cada lunes": "pago|Clases de inglés|400|2027-01-04|semanal|otros",
  "Predial 2500 anual 20/01/2027": "pago|Predial|2500|2027-01-20|anual|impuestos",
  "Cita dentista el 8 a las 5": "tarea|Cita dentista a las 5||2027-01-08|una|",
  "Mensualidad coche 3250 fin de mes": "pago|Mensualidad coche|3250|2026-12-31|mensual|deudas",
  "Uber 85 hoy": "gasto|Uber|85|2026-12-31|una|transporte",
};
let bad = 0;
const OLD = {
  "Gasté 350 en tacos ayer": "gasto|Tacos|350||una|restaurantes", "Súper 1,250": "gasto|Súper|1250||una|comida", "Netflix 299": "pago|Netflix|299|2027-01-31|mensual|suscripciones",
  "Renta $7,800 día 1": "pago|Renta|7800|2027-01-01|mensual|hogar", "Llamar al banco mañana": "tarea|Llamar al banco mañana|||una|", "Juan me debe 500": "ingreso|Juan me debe|500||una|otrosing",
  "Zapatos 900 15 de marzo": "gasto|Zapatos|900|2026-03-15|una|compras", "Ahorrar 20000 para viaje a Cancún": "meta|Viaje a Cancún|20000||una|otros",
  "Meta: enganche del coche $60,000 llevo 12 mil": "meta|Enganche del coche|60000||una|otros", "Ahorro 5000": "meta|Ahorro|||una|otros",
};
for (const k in OLD) { const g = K.parseNotes(k, t, K.emptyState(), true).rows.map(s).join(" ++ "); if (g !== OLD[k]) { bad++; console.log("FALLO antes", k, "\n   ", g, "\n   ", OLD[k]); } }
{
  const nota = `NOVIEMBRE
Súper 1200
Luz 540 día 12
Diciembre
Cena 480
GASTOS FIJOS
Renta 7800 día 1
Spotify 139
DEUDAS
Tarjeta Banamex 4500
Debo a Luis 300
Me deben:
Ana 200
METAS 2027
Viaje a Japón 80,000 / llevo 15,000
Moto 5000 de 30000
Leer 12 libros
Fondo de emergencia 50 mil para diciembre 2027
Presupuesto
Comida 3500
Pendientes
Renovar la INE
Escuela:
Pagar inscripción
Presupuesto
Ocio 500
Octubre
Tacos 90`;
  const r = K.parseNotes(nota, t, K.emptyState(), true).rows, g = r.map((o) => [o.type, o.name, o.amount, o.saved ?? "", o.date, o.freq, o.nd || "", o.pend || "", o.g || ""].join("|"));
  const w = ["gasto|Súper|1200||2026-11-01|una|1||", "gasto|Luz|540||2026-11-12|una|||", "gasto|Cena|480||2026-12-01|una|1||", "pago|Renta|7800||2027-01-01|mensual|||", "pago|Spotify|139||2027-01-31|mensual|1||", "pago|Tarjeta Banamex|4500|||una|||", "pago|Luis|300|||una|||", "ingreso|Ana|200|||una||1|",
    "meta|Viaje a Japón|80000|15000||una|||", "meta|Moto|30000|5000||una|||", "meta|Leer 12 libros||0||una|||", "meta|Fondo de emergencia|50000|0|2027-12-31|una|||", "presupuesto|Comida|3500|||una|||", "tarea|Renovar la INE||||una|||", "tarea|Pagar inscripción||||una|||Escuela", "presupuesto|Ocio|500|||una|||", "gasto|Tacos|90||2026-10-01|una|1||"];
  for (let i = 0; i < Math.max(g.length, w.length); i++) if (g[i] !== w[i]) { bad++; console.log("FALLO nota\n   ", g[i], "\n   ", w[i]); }
  const st = K.emptyState(); let n = 0; K.applyNotes(r, st, t, () => "z" + n++);
  const c = [st.items.length, st.moves.length, st.goals.length, st.todos.length, st.budgets.comida, K.summary(st, "2026-12", t).outDone]; if (String(c) !== "5,4,4,2,3500,480") { bad++; console.log("FALLO guardar", c); }
  if (!K.parseNotes(nota, t, st, true).rows.filter((x) => x.type !== "presupuesto").every((x) => !x.on)) { bad++; console.log("FALLO duplicados"); }
}
{ // formato "Cuándo: qué", con periodos y secciones propias (datos inventados)
  const r = K.parseNotes(`HOY
- 31 dic 2026: Confirmar que pagué Coppel ($120), vencía el 28 de diciembre

PAGOS DE ENERO
- 5 ene 2027: Pagar Izzi $400.50
- Enero (falta fecha): Pagar escuela $100
- Fin de enero: Apartar $90 para salidas con Eva

PAGOS DE ABRIL EN ADELANTE
- Día 3 de cada mes, abril a septiembre 2027: bbva $10
- Día 5 de cada mes, hasta diciembre 2028: Izzi $400.50
- 5 dic 2027 (confirmar mes): Cargo anual de Izzi $30
- 18 abr y 18 may 2027: Klar $73.92 (en mayo termino)
- Día 17, septiembre y octubre 2027: MercadoLibre $92
- Febrero y marzo 2028: MercadoLibre $43 cada mes

CADA MES
- Escuela $100
- Salidas con Eva $90
- Cada 2 meses: Gato $50 (enero, marzo, mayo...)

DINERO: POR RESOLVER
- 22 a 24 ene 2027: Confirmar que me cayó la quincena
- Desde marzo: Tener unos $43 extra al mes
- Juntar $180 para titulación (en 2 años)

MI MARCA
- Si me llaman: preguntar sueldo, IMSS y 2 cosas
- Cada semana: Grabar un video`, t, K.emptyState(), true).rows;
  const g = r.map((o) => [o.type, o.name, o.amount ?? "", o.date, o.freq === "una" ? "" : o.freq, o.end || "", o.nd || "", o.w || "", o.rep || "", o.note || "", o.g || ""].join("|"));
  const w = ["tarea|Confirmar que pagué Coppel ($120), vencía el 28 de diciembre||2026-12-31|||||||Hoy", "pago|Izzi|400.5|2027-01-05|||||||", "pago|BBVA|10|2027-04-03|mensual|2027-09-30|||||", "pago|Izzi|400.5|2027-04-05|mensual|2028-12-31|||||",
    "pago|Cargo anual de Izzi|30|2027-12-05|anual|||||confirmar mes|", "pago|Klar|73.92|2027-04-18||||||en mayo termino|", "pago|Klar|73.92|2027-05-18||||||en mayo termino|", "pago|MercadoLibre|92|2027-09-17|mensual|2027-10-31|||||", "pago|MercadoLibre|43|2028-02-29|||1||||", "pago|MercadoLibre|43|2028-03-31|||1||||",
    "pago|Escuela|100|2027-01-31|mensual||1||||", "pago|Salidas con Eva|90|2027-01-31|mensual||1||||", "pago|Gato|50|2027-01-31|bimestral||1||||", "tarea|Confirmar que me cayó la quincena||2027-01-24||||22 a 24 ene 2027|||Dinero: por resolver", "tarea|Tener unos $43 extra al mes||||||Desde marzo|||Dinero: por resolver", "meta|Titulación|180|2028-12-31|||||||",
    "tarea|Si me llaman: preguntar sueldo, IMSS y 2 cosas|||||||||Mi marca", "tarea|Grabar un video||||||Cada semana|semanal||Mi marca"];
  for (let i = 0; i < Math.max(g.length, w.length); i++) if (g[i] !== w[i]) { bad++; console.log("FALLO formato\n   ", g[i], "\n   ", w[i]); }
}
{ // volver a pegar la nota conserva lo pagado, lo hecho y lo ahorrado
  const T = "2027-01-20", x = "PAGOS DE ENERO\n- 5 ene 2027: Pagar Izzi $400\n- 18 ene 2027: Pagar Klar $70\n- Enero (falta fecha): Pagar escuela $100\n\nCADA MES\n- Escuela $100\n\nMI MARCA\n- Grabar un video\n\nPRESUPUESTO\n- Comida 3000\n\nMETAS\n- Viaje 9000";
  let ms = 1798700000000, n = 0; const id = () => (ms).toString(36) + "a" + String(n++).padStart(3, "0"), s = K.emptyState();
  K.applyNotes(K.parseNotes(x, T, s, true).rows, s, T, id);
  const I = (z, q) => z.items.find((i) => i.name === q), P = (z, q) => { const it = I(z, q); return Object.keys(z.paid).filter((k) => k.startsWith(it.id)).map((k) => k.split("|")[1] + ":" + z.paid[k].a).join(); };
  s.paid[I(s, "Izzi").id + "|2027-01-05"] = { a: 410, on: "2027-01-06" }; s.paid[I(s, "Escuela").id + "|2027-01-31"] = { a: 100, on: "2027-01-08" }; s.paid[I(s, "Klar").id + "|2027-01-18"] = { a: 70, on: "2027-01-18" };
  s.todos[0].done = true; s.goals[0].saved = 500; const old = JSON.stringify(s); ms += 9e6;
  K.quitaPegado(s); const vacio = s.items.length; K.applyNotes(K.parseNotes(x.replace(/.*Klar.*\n/, ""), T, K.emptyState(), true).rows, s, T, id); K.conservaMarcas(JSON.parse(old), s, id);
  const got = [vacio, P(s, "Izzi"), P(s, "Escuela"), s.moves.map((m) => m.name + m.amount).join(), s.todos[0].done, s.goals[0].saved, JSON.stringify(s.budgets)].join(" / "), want = '0 / 2027-01-05:410 / 2027-01-31:100 / Klar70 / true / 500 / {"comida":3000}';
  if (got !== want) { bad++; console.log("FALLO volver a pegar\n   ", got, "\n   ", want); }
}
{ // lo que guardó la versión anterior
  const T0 = new Date(2026, 11, 31, 12).getTime(); let n = 0; const id = () => (T0 + (n++ >> 2)).toString(36) + "ab" + n.toString(36), st = K.emptyState();
  st.items = [{ id: id(), name: "Renta", amount: 7800, kind: "gasto", cat: "hogar", freq: "mensual", auto: true, start: "2027-01-01", day: 1, end: "" }, { id: id(), name: "Netflix", amount: 299, kind: "gasto", cat: "suscripciones", freq: "mensual", auto: true, start: "2027-01-01", end: "" }];
  st.moves = [{ id: id(), name: "Súper", amount: 1200, kind: "gasto", cat: "comida", date: t }, { id: id(), name: "Viaje a Cancún", amount: 20000, kind: "gasto", cat: "viajes", date: t }, { id: id(), name: "Zapatos", amount: 900, kind: "gasto", cat: "compras", date: "2026-11-15" }];
  st.todos = [{ id: id(), text: "METAS", due: "", done: false }, { id: id(), text: "Leer 12 libros", due: "", done: false }, { id: id(), text: "Llamar a Ana", due: "", done: false }];
  st.moves.push({ id: (T0 + 9e6).toString(36) + "zz", name: "Café a mano", amount: 40, kind: "gasto", cat: "restaurantes", date: t });
  st.paid[st.items[0].id + "|2027-01-01"] = { a: 7800, on: "2027-01-01" };
  const r = K.reorgRows(st, t); K.applyReorg(r, st, t, id);
  const c = JSON.stringify([st.items.map((x) => x.name + x.start), st.moves.map((x) => x.name + x.date), st.todos.map((x) => x.text), st.goals.map((x) => x.name + x.target), Object.keys(st.paid).length]);
  const w = JSON.stringify([["Renta2027-01-01", "Netflix2027-01-31"], ["Zapatos2026-11-15", "Café a mano2026-12-31", "Súper"].sort(), ["Llamar a Ana"], ["Viaje a Cancún20000", "Leer 12 librosnull"].sort(), 1]);
  const srt = JSON.parse(c); srt[1].sort(); srt[3].sort(); if (JSON.stringify(srt) !== w) { bad++; console.log("FALLO reacomodar\n   ", JSON.stringify(srt), "\n   ", w); }
}
for (const k in T) { const r = go(k).rows; const g = r.map(s).join(" ++ "); if (T[k] === null) console.log("·", k, "=>", g); else if (g !== T[k]) { bad++; console.log("FALLO", k, "\n   ", g, "\n   ", T[k]); } }
const many = (x) => go(x).rows.map(s);
const eq = (a, b) => { try { assert.deepEqual(a, b); } catch { bad++; console.log("FALLO", a, b); } };
eq(many("Sueldo 8000 quincenal").map((x) => x.split("|").slice(0, 5).join("|")), ["ingreso|Sueldo|8000|2027-01-15|mensual", "ingreso|Sueldo|8000|2026-12-31|mensual"]);
eq(many("Nómina $9,500 los días 15 y 30").length, 2);
eq(many("Luz 500, agua 200, renta 3000").map((x) => x.split("|").slice(1, 3).join(" ")), ["Luz 500", "Agua 200", "Renta 3000"]);
eq(many("Ingresos:\nVentas 3000\n\nTareas\n- Lavar el coche\n- 3 cartas\nGastos fijos:\nClub 400\nTOTAL FIJO= 3559,18€").map((x) => x.split("|").slice(0, 2).join(" ")), ["ingreso Ventas", "tarea Lavar el coche", "tarea 3 cartas", "pago Club"]);
eq(go("TOTAL FIJO= 3559,18€").skipped.length, 1);
eq(go("[x] Enviar la factura").rows[0].done, true);
const st = K.emptyState(); let n = 0; const note = "Netflix 299 día 5\nSúper 500\nLlamar a Ana\nTarjeta 900 fin de mes";
K.applyNotes(go(note).rows, st, t, () => "i" + n++); eq([st.items.length, st.moves.length, st.todos.length], [2, 1, 1]);
eq(go(note, st).rows.every((r) => !r.on), true);
eq(K.occ(st.items[1], "2027-02-01", "2027-04-30"), ["2027-02-28", "2027-03-31", "2027-04-30"]);
for (let i = 0; i < 1500; i++) for (const ol of [true, false]) K.parseNotes(Array.from({ length: 30 }, () => "aé1 9$/-.,:()díacadael€%ñ[*+?\\\n"[Math.random() * 32 | 0]).join(""), t, K.emptyState(), ol);
console.log(bad ? bad + " fallos" : "Notas: bien"); process.exit(bad ? 1 : 0);
