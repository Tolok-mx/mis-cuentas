// node src/build.mjs  ->  "Mis Cuentas.js" (iPhone) y "Mis Cuentas - vista previa.html" (PC)
import { readFileSync as R, writeFileSync as W, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
const d = new URL(".", import.meta.url), f = (n) => R(new URL(n, d), "utf8");
const core = f("core.js"), html = f("app.html").replace("/*CORE*/", () => core).replace("/*NOTES*/", () => f("notes.js"));
W(new URL("../Mis Cuentas - vista previa.html", d), html);
const js = `// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: red; icon-glyph: wallet;
${core}
const HTML = ${JSON.stringify(html)};
${f("scriptable.js")}`;
W(new URL("../Mis Cuentas.js", d), js);
// Versión web instalable (GitHub Pages sirve /docs)
const head = `<meta name="description" content="Pagos, ingresos, gráficas y tareas. Tus datos se quedan en tu celular.">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; base-uri 'none'">
<meta name="theme-color" content="#000000"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Mis Cuentas">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">
<script>window.__WEB=1</script>
</head>`;
const web = html.replace("</head>", () => head), D = (n) => new URL("../docs/" + n, d);
mkdirSync(D(""), { recursive: true });
W(D("index.html"), web); W(D("mis-cuentas-scriptable.txt"), js); W(D(".nojekyll"), "");
W(D("manifest.webmanifest"), JSON.stringify({ name: "Mis Cuentas", short_name: "Mis Cuentas", lang: "es-MX", start_url: "./", scope: "./", display: "standalone", background_color: "#000000", theme_color: "#000000",
  icons: [192, 512].flatMap((s) => ["any", "maskable"].map((purpose) => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose }))) }));
const ver = createHash("sha256").update(web).digest("hex").slice(0, 10);
W(D("sw.js"), `const V="mis-cuentas-${ver}",F=["./","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(F)))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("mis-cuentas-")&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||!r.url.startsWith(self.registration.scope))return;
 e.respondWith(fetch(r).then(x=>{if(x.ok&&!r.url.endsWith(".txt")){const y=x.clone();e.waitUntil(caches.open(V).then(c=>c.put(r.mode==="navigate"?"./":r,y)))}return x}).catch(()=>caches.match(r.mode==="navigate"?"./":r).then(x=>x||Response.error())))});
`);
