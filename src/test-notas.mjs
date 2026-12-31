import { readFileSync as R } from "node:fs"; import assert from "node:assert/strict";
const d = new URL(".", import.meta.url), f = (n) => R(new URL(n, d), "utf8");
const K = new Function(f("core.js") + f("notes.js") + ";return {parseNotes,applyNotes,emptyState,occ,summary}")();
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
for (let i = 0; i < 3000; i++) go(Array.from({ length: 30 }, () => "aé1 9$/-.,:()díacadael€%ñ[*+?\\\n"[Math.random() * 32 | 0]).join(""));
console.log(bad ? bad + " fallos" : "Notas: bien"); process.exit(bad ? 1 : 0);
