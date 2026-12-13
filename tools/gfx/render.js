// ScoreAtlas automatische görsels: node render.js data.json out.jpg
// data = antwoord van https://api.scoreatlas.org/pub/gfx?t=b|r&d=YYYY-MM-DD
const fs = require("fs"), path = require("path");
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const [, , inp, out] = process.argv; const RAW = fs.readFileSync(inp, "utf8").replace(/```[a-z]*/g, "").trim();
// invoer: JSON, of de tekstvorm van /pub/gfx/{b|r}/DATUM.txt ("N=.. LO=.. T=.. D=.." + "G|naam" + "M|tijd|thuis|uit|gh|ga|pen|tr")
const D = RAW.startsWith("{") ? JSON.parse(RAW) : (() => { const o = { groups: [] }; let g = null; RAW.split(/\r?\n/).forEach(l => { l = l.trim(); if (!l) return;
  if (/^N=/.test(l)) { const kv = Object.fromEntries(l.split(/\s*\|\s*|\s+/).map(x => x.split("="))); o.n = +kv.N; o.lo = +kv.LO; o.t = kv.T; o.d = kv.D; return; }
  const p = l.split("|").map(x => x.trim()); if (p[0] === "G") { g = { n: p[1], m: [] }; o.groups.push(g); } else if (p[0] === "M" && g) g.m.push({ t: p[1], h: p[2], a: p[3], gh: p[4] === "-" ? null : +p[4], ga: p[5] === "-" ? null : +p[5], pen: p[6] === "-" ? "" : p[6], tr: p[7] === "1" ? 1 : 0 }); });
  const c = o.groups.reduce((a, g) => a + g.m.length, 0); if (o.n != null && c !== o.n) { console.error("aantal klopt niet: " + c + " != " + o.n); process.exit(4); } return o; })();
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"], GN = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const dt = new Date(D.d + "T12:00:00Z"), dlab = dt.getUTCDate() + " " + AY[dt.getUTCMonth()] + " " + GN[dt.getUTCDay()];
const R = D.t === "r" || /^r[0123]$/.test(D.t || ""), SH = { "Manchester City": "Man City", "Manchester United": "Man United", "Paris Saint Germain": "PSG", "Bayern München": "Bayern", "Borussia Dortmund": "Dortmund", "Atletico Madrid": "Atlético", "Tottenham": "Tottenham", "Nottingham Forest": "Nott. Forest", "Wolverhampton Wanderers": "Wolves", "Brighton & Hove Albion": "Brighton", "Borussia Mönchengladbach": "M'gladbach", "Bayer Leverkusen": "Leverkusen", "Eintracht Frankfurt": "Frankfurt" };
const nm = s => SH[s] || s;
// passend maken: alles moet in ~1010px passen met rijen van min. 52px; anders groepen achteraan inkorten
let G = (D.groups || []).map(g => ({ n: g.n, m: g.m.slice() })), more = 0; const LO = D.t === "l" || D.t === "k" || /^r[123]$/.test(D.t || ""), MR = LO ? 40 : 52, HH = LO ? 46 : 54;
const cnt = () => G.reduce((a, g) => a + g.m.length, 0), need = () => G.length * HH + Math.max(0, G.length - 1) * 12 + cnt() * MR + ((more || D.lo) ? 50 : 0);
while (G.length && need() > 1010) { const g = G[G.length - 1]; if (g.m.length > 2) { g.m.pop(); more++; } else { more += g.m.length; G.pop(); } }
const rows = cnt(), heads = G.length, avail = 1010 - heads * HH - Math.max(0, heads - 1) * 12 - ((more || D.lo) ? 50 : 0);
const RH = Math.max(MR, Math.min(78, Math.floor(avail / Math.max(rows, 1)))), FS = Math.round(Math.min(30, RH * 0.46));
const row = m => R ? `<div class="r${m.tr ? " tr" : ""}"><span class="h${m.gh > m.ga ? " w" : ""}">${esc(nm(m.h))}</span><span class="s">${m.gh}<i>–</i>${m.ga}</span><span class="a${m.ga > m.gh ? " w" : ""}">${esc(nm(m.a))}</span>${m.pen ? `<small>pen. ${esc(m.pen)}</small>` : ""}</div>`
  : `<div class="r${m.tr ? " tr" : ""}"><span class="h">${esc(nm(m.h))}</span><span class="tm">${esc(m.t)}</span><span class="a">${esc(nm(m.a))}</span></div>`;
const note = [more ? `+${more} maç daha` : "", D.lo ? `Alt liglerde ${R ? "" : "bugün "}${D.lo} maç${R ? " oynandı" : " var"}` : ""].filter(Boolean).join(" · ");
const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;font-family:"Inter Display","Inter",sans-serif;overflow:hidden;color:#fff;position:relative;background:#062615}
.bg{position:absolute;inset:0;background:radial-gradient(900px 600px at 100% 0%,rgba(74,222,128,.25),transparent 70%),linear-gradient(170deg,#0f4d2a,#062615 70%)}
.top{position:absolute;left:56px;right:56px;top:46px;display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:22px;border-bottom:3px solid #4ade80}
.brand{display:flex;align-items:center;gap:12px}.m{width:62px;height:62px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:30px;color:#15803d;letter-spacing:-2px;box-shadow:inset 0 -5px 0 #f5c518}.bn{font-weight:800;font-size:36px}
.tt{text-align:right}.tt b{display:block;color:#4ade80;font-weight:900;font-size:40px;letter-spacing:.02em}.tt span{color:#cfe9d8;font-weight:600;font-size:22px}
.list{position:absolute;top:190px;left:64px;right:64px;display:flex;flex-direction:column;gap:${LO ? 12 : 16}px}
.lg{border-radius:20px;overflow:hidden;background:#fff;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.lh{background:#15803d;color:#fff;font-weight:800;font-size:${LO ? 22 : 25}px;height:${HH}px;display:flex;align-items:center;padding:0 24px}
.r{display:grid;grid-template-columns:1fr ${R ? 150 : 96}px 1fr;align-items:center;gap:14px;height:${RH}px;padding:0 22px;color:#0b2e1a;border-top:1.5px solid #e3efe7;position:relative}
.lg .r:nth-child(2){border-top:0}.r span{font-size:${FS}px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.r .h{text-align:right}.r .w{font-weight:900}
.r .tm{justify-self:center;color:#15803d;font-weight:800;font-variant-numeric:tabular-nums}
.r .s{justify-self:center;background:#16a34a;color:#fff;font-weight:900;padding:4px 0;width:150px;text-align:center;border-radius:12px;font-variant-numeric:tabular-nums}.r .s i{font-style:normal;margin:0 8px;opacity:.8}
.r small{position:absolute;right:16px;bottom:4px;font-size:14px;color:#6f8a79;font-weight:700}
.r.tr{background:#fef9c3}.r.tr span{font-weight:800}
.nt{text-align:center;color:#cfe9d8;font-size:23px;font-weight:700;padding-top:6px}
.ft{position:absolute;bottom:40px;left:56px;right:56px;display:flex;justify-content:space-between;align-items:center;color:#cfe9d8;font-weight:700;font-size:23px}.ft .u{background:#fff;color:#0b2e1a;border-radius:999px;padding:14px 30px;font-weight:900;font-size:30px}
</style></head><body><div class="bg"></div>
<div class="top"><div class="brand"><div class="m">SA</div><div class="bn">ScoreAtlas</div></div><div class="tt"><b>${D.t === "r0" ? "SÜPER LİG SONUÇLARI" : D.t === "r1" ? "1. LİG SONUÇLARI" : D.t === "r2" ? "2. LİG SONUÇLARI" : D.t === "r3" ? "3. LİG SONUÇLARI" : R ? "GÜNÜN SONUÇLARI" : D.t === "e" ? "🇹🇷 AVRUPA GECESİ" : D.t === "l" ? "1. VE 2. LİG BUGÜN" : D.t === "k" ? "3. LİG BUGÜN" : D.t === "r1" ? "1. LİG SONUÇLARI" : D.t === "r2" ? "2. LİG SONUÇLARI" : D.t === "r3" ? "3. LİG SONUÇLARI" : "BUGÜNÜN MAÇLARI"}</b><span>${esc(dlab)}${R ? " · Maç sonu" : " · Saatler TSİ"}</span></div></div>
<div class="list">${G.map(g => `<div class="lg"><div class="lh">${esc(g.n)}</div>${g.m.map(row).join("")}</div>`).join("")}${note ? `<div class="nt">${esc(note)}</div>` : ""}</div>
<div class="ft"><span>${R ? "Goller, istatistikler ve özetler" : "Canlı skor · anlık goller · maç özetleri"}</span><span class="u">${D.t === "r0" ? "scoreatlas.org/tr-super-lig" : D.t === "l" || D.t === "r1" ? "scoreatlas.org/tr-1-lig" : D.t === "r2" ? "scoreatlas.org/tr-2-lig" : D.t === "k" || D.t === "r3" ? "scoreatlas.org/tr-3-lig" : "scoreatlas.org"}</span></div></body></html>`;
(async () => {
  if (!G.length) { console.log("geen wedstrijden, geen görsel"); process.exit(3); }
  const b = await pw.chromium.launch(fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {});
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } }); await p.setContent(html); await p.waitForTimeout(300);
  const bottom = await p.evaluate(() => document.querySelector(".list").getBoundingClientRect().bottom);
  await p.screenshot({ path: out, type: "jpeg", quality: 88 }); await b.close(); console.log("ok", out, "rijen", rows, "rh", RH, "bottom", Math.round(bottom));
})();
