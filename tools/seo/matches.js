// SEO: her bitmiş Türk lig maçı için statik bir sayfa (mac/…html) + "Maç sonuçları" merkez sayfası + sitemap.
// Kullanım: node tools/seo/matches.js            (son 3 gün)
//           DAYS=7 node tools/seo/matches.js     (son 7 gün)
//           MX_SRC=/yerel/klasor node tools/seo/matches.js   (test: klasörde YYYY-MM-DD.json)
const fs = require("fs"), path = require("path");
const SRC = process.env.MX_SRC || "https://api.scoreatlas.org/pub/mx", ROOT = process.cwd(), DIR = path.join(ROOT, "mac");
const DAYS = Math.max(1, Math.min(14, +process.env.DAYS || 3));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const slug = s => String(s).replace(/İ/g, "I").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const TZ = "Europe/Istanbul";
const dTR = (t, o) => new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, ...o }).format(new Date(t * 1000));
const ymd = t => new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date(t * 1000));
const LG = { 203: ["Trendyol Süper Lig", "tr-super-lig.html", "#SüperLig"], 204: ["Trendyol 1. Lig", "tr-1-lig.html"], 205: ["Nesine 2. Lig", "tr-2-lig.html"], 552: ["Nesine 3. Lig", "tr-3-lig.html"], 553: ["Nesine 3. Lig", "tr-3-lig.html"], 554: ["Nesine 3. Lig", "tr-3-lig.html"], 555: ["Nesine 3. Lig", "tr-3-lig.html"] };
const grpOf = m => { const s = (m.lg.name || "") + " " + (m.lg.round || ""); let g = /Group\s*(\d)/i.exec(s); if (g) return g[1] + ". Grup"; if (/White|Beyaz/i.test(s)) return "Beyaz Grup"; if (/Red|K[ıi]rm[ıi]z[ıi]/i.test(s)) return "Kırmızı Grup"; return ""; };
const wkOf = m => { const r = String(m.lg.round || ""); const n = /(\d+)\s*$/.exec(r); if (/Regular Season|Group|Grup|White|Red/i.test(r) && n) return n[1] + ". hafta"; if (/Play-?off/i.test(r)) return "Play-off"; return n ? n[1] + ". hafta" : ""; };
const mn = e => (e.m != null ? e.m + (e.x ? "+" + e.x : "") + "'" : "");
const gTxt = e => esc(e.p || "?") + " " + mn(e) + (/Own/i.test(e.de) ? " (k.k.)" : /Penalty/i.test(e.de) ? " (pen.)" : "");
const fileOf = m => `${slug(m.h.n)}-${slug(m.a.n)}-${ymd(m.t).split("-").reverse().join("-")}.html`;

function page(m) {
  const L = LG[m.lg.id] || [m.lg.name, "tr-ligler.html"], grp = grpOf(m), wk = wkOf(m), lgFull = L[0] + (grp ? " " + grp : ""), date = dTR(m.t, { day: "numeric", month: "long", year: "numeric" }), hh = dTR(m.t, { hour: "2-digit", minute: "2-digit" });
  const H = m.h.n, A = m.a.n, sc = m.gh + "-" + m.ga, win = m.pen ? (m.pen[0] > m.pen[1] ? H : A) : m.gh > m.ga ? H : m.ga > m.gh ? A : "";
  const G = t => m.ev.filter(e => e.ty === "Goal" && (/Own/i.test(e.de) ? e.tm !== t : e.tm === t));
  const C = m.ev.filter(e => e.ty === "Card"), gH = G(m.h.id), gA = G(m.a.id);
  const scorers = [...gH.map(e => [H, e]), ...gA.map(e => [A, e])].sort((x, y) => (x[1].m || 0) - (y[1].m || 0));
  const fn = fileOf(m), url = "https://scoreatlas.org/mac/" + fn;
  // tekil, olgusal özet (ek/çekim hatası olmasın diye yalın cümleler)
  const P = [`${lgFull}${wk ? " " + wk : ""} maçında ${H} ile ${A} karşı karşıya geldi.`, `Maç ${sc} sona erdi${m.pen ? `, seri penaltılarda ${m.pen[0]}-${m.pen[1]}` : ""}.`, win ? `Maçı ${win} kazandı.` : "Takımlar puanları paylaştı."];
  if (m.ht) P.push(`İlk yarı ${m.ht[0]}-${m.ht[1]} tamamlandı.`);
  if (scorers.length) P.push("Goller: " + scorers.map(([t, e]) => `${esc(e.p || "?")} ${mn(e)}${/Own/i.test(e.de) ? " (k.k.)" : /Penalty/i.test(e.de) ? " (pen.)" : ""} (${esc(t)})`).join(", ") + ".");
  const reds = C.filter(e => /Red|Second/i.test(e.de)); if (reds.length) P.push("Kırmızı kart: " + reds.map(e => `${esc(e.p)} ${mn(e)}`).join(", ") + ".");
  const desc = `${H} - ${A} maçı ${sc} bitti (${date}). ${scorers.length ? "Goller: " + scorers.slice(0, 4).map(([, e]) => (e.p || "?").replace(/^[A-Z]\.\s*/, "") + " " + mn(e)).join(", ") + ". " : ""}${lgFull}${wk ? ", " + wk : ""}. Kadrolar ve maç özeti.`.replace(/^(.{0,157})(\s.*)?$/s, (x, k, r) => r ? k.replace(/[,\s]+$/, "") + "…" : k);
  const title = `${H} ${sc} ${A} Maç Sonucu (${dTR(m.t, { day: "2-digit", month: "2-digit", year: "numeric" })}) – Goller ve Kadrolar | ScoreAtlas`;
  const lu = t => m.lu.find(x => x.tm === t);
  const luB = (t, n) => { const x = lu(t); if (!x || !x.xi.length) return ""; return `<div class=card><h3>${esc(n)}${x.fo ? ` <small>${esc(x.fo)}</small>` : ""}</h3><p>${x.xi.map(esc).join(", ")}</p>${x.sb.length ? `<p class=mut>Yedekler: ${x.sb.map(esc).join(", ")}</p>` : ""}${x.co ? `<p class=mut>Teknik direktör: ${esc(x.co)}</p>` : ""}</div>`; };
  const cards = C.length ? `<h2>Kartlar</h2><ul class=ev>${C.sort((x, y) => (x.m || 0) - (y.m || 0)).map(e => `<li><span class="c ${/Red|Second/i.test(e.de) ? "r" : "y"}"></span>${mn(e)} ${esc(e.p)} <span class=mut>(${esc(e.tm === m.h.id ? H : A)})</span></li>`).join("")}</ul>` : "";
  const club = n => fs.existsSync(path.join(ROOT, "tr-club-" + slug(n) + ".html")) ? `<a href="/tr-club-${slug(n)}.html">${esc(n)}</a>` : esc(n);
  const ld = { "@context": "https://schema.org", "@type": "SportsEvent", name: `${H} - ${A}`, startDate: new Date(m.t * 1000).toISOString(), eventStatus: "https://schema.org/EventScheduled", sport: "Football", homeTeam: { "@type": "SportsTeam", name: H }, awayTeam: { "@type": "SportsTeam", name: A }, location: m.ven ? { "@type": "Place", name: m.ven } : undefined, superEvent: { "@type": "SportsEvent", name: L[0] }, url };
  const bc = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "ScoreAtlas", item: "https://scoreatlas.org/" }, { "@type": "ListItem", position: 2, name: "Maç sonuçları", item: "https://scoreatlas.org/tr-mac-sonuclari.html" }, { "@type": "ListItem", position: 3, name: `${H} - ${A}`, item: url }] };
  return { fn, html: `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><link rel="alternate" hreflang="tr" href="${url}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(`${H} ${sc} ${A} | ScoreAtlas`)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="https://scoreatlas.org/og-v3.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico"><script type="application/ld+json">${JSON.stringify(ld)}</script><script type="application/ld+json">${JSON.stringify(bc)}</script>
<style>body{margin:0;font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#eef3ef;color:#10241a}a{color:#0f7a37}header{background:#0d5c30;color:#fff;padding:12px 16px;display:flex;align-items:center;justify-content:space-between}header a{color:#fff;text-decoration:none;font-weight:800}main{max-width:760px;margin:0 auto;padding:14px}
.sb{background:#fff;border-radius:16px;padding:18px;text-align:center;box-shadow:0 1px 3px #0001}.sb .lg{font-size:13px;color:#5a6b61}.sb .row{display:flex;align-items:center;justify-content:center;gap:14px;margin:10px 0}.sb .tm{flex:1;font-weight:800;font-size:18px}.sb .sc{font-size:34px;font-weight:900;background:#16a24a;color:#fff;border-radius:12px;padding:4px 14px}.mut{color:#5a6b61;font-size:14px}
h1{font-size:22px;margin:16px 0 6px}h2{font-size:18px;margin:20px 0 8px}h3{margin:0 0 6px;font-size:16px}.card{background:#fff;border-radius:14px;padding:12px 14px;margin:8px 0;box-shadow:0 1px 3px #0001}ul.ev{list-style:none;padding:0;margin:0;background:#fff;border-radius:14px}ul.ev li{padding:9px 14px;border-top:1px solid #e3ebe6}ul.ev li:first-child{border-top:0}.c{display:inline-block;width:10px;height:14px;border-radius:2px;margin-right:8px;vertical-align:-2px}.c.y{background:#f5c518}.c.r{background:#dc2f3c}
.btn{display:inline-block;background:#16a24a;color:#fff;text-decoration:none;font-weight:700;padding:10px 16px;border-radius:12px;margin:10px 0}.lk a{margin-right:12px}</style></head>
<body><header><a href="/?hl=tr">ScoreAtlas</a><a href="/tr-mac-sonuclari.html" style="font-weight:600;font-size:14px">Maç sonuçları</a></header><main>
<div class=sb><div class=lg>${esc(lgFull)}${wk ? " · " + esc(wk) : ""} · ${esc(date)} ${esc(hh)}</div><div class=row><div class=tm>${esc(H)}</div><div class=sc>${m.gh} - ${m.ga}</div><div class=tm>${esc(A)}</div></div>${m.ht ? `<div class=mut>İlk yarı: ${m.ht[0]}-${m.ht[1]}${m.pen ? ` · Penaltılar: ${m.pen[0]}-${m.pen[1]}` : ""}</div>` : ""}</div>
<h1>${esc(H)} - ${esc(A)} maç sonucu: ${sc}</h1><p>${P.join(" ")}</p>
${scorers.length ? `<h2>Goller</h2><ul class=ev>${scorers.map(([t, e]) => `<li>⚽ ${gTxt(e)} <span class=mut>(${esc(t)})${e.as ? " · asist: " + esc(e.as) : ""}</span></li>`).join("")}</ul>` : ""}
${cards}
${lu(m.h.id) || lu(m.a.id) ? `<h2>Kadrolar</h2>${luB(m.h.id, H)}${luB(m.a.id, A)}` : ""}
<h2>Maç bilgileri</h2><div class=card><p>${m.ven ? `Stadyum: ${esc(m.ven)}<br>` : ""}${m.ref ? `Hakem: ${esc(m.ref)}<br>` : ""}Tarih: ${esc(date)}, ${esc(hh)} (TSİ)</p></div>
<a class=btn href="/?m=${m.id}&hl=tr">Maç akışı ve istatistikler →</a>
<p class=lk>${club(H)} · ${club(A)} · <a href="/${L[1]}">${esc(L[0])} puan durumu</a> · <a href="/tr-mac-sonuclari.html">Tüm maç sonuçları</a></p>
</main></body></html>`, meta: { f: fn, t: m.t, id: m.id, lid: m.lg.id, lg: lgFull, wk, h: H, a: A, gh: m.gh, ga: m.ga } };
}

async function getDay(d) {
  if (!/^https?:/.test(SRC)) { const f = path.join(SRC, d + ".json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null; }
  for (let i = 0; i < 3; i++) { try { const r = await fetch(SRC + "?d=" + d + "&fresh=1", { headers: { "user-agent": "ScoreAtlas-seo/1.0" } }); if (r.ok) { const j = await r.json(); if (j && Array.isArray(j.m)) return j; } } catch (e) {} await sleep(5000 * (i + 1)); }
  return null;
}

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const IX = path.join(DIR, "index.json"); let idx = fs.existsSync(IX) ? JSON.parse(fs.readFileSync(IX, "utf8")) : [];
  const byId = new Map(idx.map(x => [x.id, x])); let n = 0;
  for (let k = 0; k < DAYS; k++) { const d = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date(Date.now() - k * 864e5)); const J = await getDay(d); console.log("gün", d, J ? J.m.length + " maç" : "YOK");
    if (!J) continue; for (const m of J.m) { if (m.gh == null || m.ga == null) continue; const p = page(m), f = path.join(DIR, p.fn), old = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
      if (old !== p.html) { fs.writeFileSync(f, p.html); n++; } byId.set(m.id, p.meta); } await sleep(1500); }
  idx = [...byId.values()].sort((x, y) => y.t - x.t); fs.writeFileSync(IX, JSON.stringify(idx));
  console.log("yazılan maç sayfası:", n, "toplam:", idx.length);
  // merkez sayfa: son 21 gün, tarihe ve lige göre
  const cut = Date.now() / 1000 - 21 * 86400, rec = idx.filter(x => x.t > cut), days = {};
  rec.forEach(x => { const d = ymd(x.t); ((days[d] = days[d] || {})[x.lg] = days[d][x.lg] || []).push(x); });
  const ord = l => (/Süper/.test(l) ? 0 : /1\. Lig/.test(l) ? 1 : /2\. Lig/.test(l) ? 2 : 3);
  const body = Object.keys(days).sort().reverse().map(d => `<h2>${esc(dTR(Date.parse(d + "T12:00:00Z") / 1000, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</h2>` + Object.keys(days[d]).sort((a, b) => ord(a) - ord(b) || a.localeCompare(b, "tr")).map(l => `<h3>${esc(l)}</h3><ul class=ev>${days[d][l].sort((x, y) => x.t - y.t).map(x => `<li><a href="/mac/${x.f}">${esc(x.h)} <b>${x.gh} - ${x.ga}</b> ${esc(x.a)}</a></li>`).join("")}</ul>`).join("")).join("");
  const hub = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Maç Sonuçları: Süper Lig, 1. Lig, 2. Lig ve 3. Lig | ScoreAtlas</title>
<meta name="description" content="Süper Lig, 1. Lig, 2. Lig ve 3. Lig maç sonuçları: skorlar, goller, kartlar ve kadrolar. Her gün güncellenir."><link rel="canonical" href="https://scoreatlas.org/tr-mac-sonuclari.html"><link rel="icon" href="/favicon.ico">
<style>body{margin:0;font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#eef3ef;color:#10241a}a{color:#10241a;text-decoration:none}header{background:#0d5c30;color:#fff;padding:12px 16px}header a{color:#fff;font-weight:800}main{max-width:760px;margin:0 auto;padding:14px}h1{font-size:22px}h2{font-size:18px;margin:22px 0 6px;text-transform:capitalize}h3{font-size:14px;color:#0f7a37;margin:12px 0 6px}ul.ev{list-style:none;padding:0;margin:0;background:#fff;border-radius:14px}ul.ev li{padding:9px 14px;border-top:1px solid #e3ebe6}ul.ev li:first-child{border-top:0}b{display:inline-block;min-width:44px;text-align:center;color:#0f7a37}</style></head>
<body><header><a href="/?hl=tr">ScoreAtlas</a></header><main><h1>Maç sonuçları</h1><p>Süper Lig, 1. Lig, 2. Lig ve 3. Lig'de oynanan maçların skorları, golleri ve kadroları. <a href="/?hl=tr" style="color:#0f7a37">Canlı skorlar →</a></p>${body || "<p>Henüz maç yok.</p>"}</main></body></html>`;
  fs.writeFileSync(path.join(ROOT, "tr-mac-sonuclari.html"), hub);
  // sitemap
  let sm = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8"); const today = new Date().toISOString().slice(0, 10);
  const want = [["tr-mac-sonuclari.html", today, "0.8"], ...idx.map(x => ["mac/" + x.f, ymd(x.t), "0.5"])];
  for (const [f, lm, pr] of want) { const loc = "<loc>https://scoreatlas.org/" + f + "</loc>"; if (sm.includes(loc)) sm = sm.replace(new RegExp("(" + loc.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "<lastmod>)[^<]*"), "$1" + lm); else sm = sm.replace("</urlset>", `<url>${loc}<lastmod>${lm}</lastmod><priority>${pr}</priority></url>\n</urlset>`); }
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sm); console.log("sitemap ok");
})();
