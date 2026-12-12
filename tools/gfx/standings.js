// ScoreAtlas puan durumu görsel: node standings.js out.jpg "TITEL" "Label=pad/naar/seo.json" ["Label2=pad2.json"]
// seo.json = antwoord van https://api.scoreatlas.org/pub/seo/{lid}.json (rows: rank, name, pl, w, d, l, gd, pts, grp)
const fs = require("fs");
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const [, , out, title, ...src] = process.argv;
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const G = [];
for (const a of src) {
  const i = a.indexOf("="), lab = a.slice(0, i), p = a.slice(i + 1);
  let J; try { J = JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { continue; }
  const rows = (J.rows || J.standings || []).filter(r => r && r.name);
  const by = {}; for (const r of rows) { const k = r.grp || ""; (by[k] = by[k] || []).push(r); }
  const ks = Object.keys(by);
  for (const k of ks) G.push({ n: ks.length > 1 && k ? lab + " · " + k.replace(/^.*?(Group|Grup)\s*/i, "") + (/(Group|Grup)/i.test(k) ? ". Grup" : "") : lab, r: by[k].sort((x, y) => x.rank - y.rank) });
}
if (!G.length) { console.log("geen stand"); process.exit(3); }
const two = G.length > 1, maxR = Math.max(...G.map(g => g.r.length));
const RH = Math.max(34, Math.min(52, Math.floor((1010 - 50) / maxR))), FS = Math.round(RH * (two ? 0.42 : 0.5));
const SH = n => String(n).replace(/ Belediyespor$/, " Bld.").replace(/ Spor Kulübü$/, "").replace(/ Futbol Kulübü$/, "").replace(/ FK$/, "");
const card = g => `<div class="c"><div class="h">${esc(g.n)}</div><div class="t th"><span>#</span><span class="nm">Takım</span><span>O</span><span>AV</span><span class="p">P</span></div>${g.r.map(r => `<div class="t"><span class="rk">${r.rank}</span><span class="nm">${esc(SH(r.name))}</span><span>${r.pl ?? ""}</span><span>${r.gd > 0 ? "+" + r.gd : r.gd ?? ""}</span><span class="p">${r.pts ?? ""}</span></div>`).join("")}</div>`;
const d = new Date(Date.now() + 3 * 36e5), AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;font-family:"Inter Display","Inter",sans-serif;overflow:hidden;color:#fff;position:relative;background:#062615}
.bg{position:absolute;inset:0;background:radial-gradient(900px 600px at 100% 0%,rgba(74,222,128,.25),transparent 70%),linear-gradient(170deg,#0f4d2a,#062615 70%)}
.top{position:absolute;left:56px;right:56px;top:46px;display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:22px;border-bottom:3px solid #4ade80}
.brand{display:flex;align-items:center;gap:12px}.m{width:62px;height:62px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:30px;color:#15803d;letter-spacing:-2px;box-shadow:inset 0 -5px 0 #f5c518}.bn{font-weight:800;font-size:36px}
.tt{text-align:right}.tt b{display:block;color:#4ade80;font-weight:900;font-size:38px}.tt span{color:#cfe9d8;font-weight:600;font-size:22px}
.list{position:absolute;top:186px;left:48px;right:48px;bottom:120px;display:grid;grid-template-columns:${two ? "1fr 1fr" : "1fr"};gap:18px;align-items:start}
.c{background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.h{background:#15803d;font-weight:800;font-size:${two ? 20 : 24}px;height:44px;display:flex;align-items:center;padding:0 16px}
.t{display:grid;grid-template-columns:${two ? "42px 1fr 34px 48px 40px" : "50px 1fr 60px 70px 70px"};align-items:center;height:${RH}px;padding:0 12px;color:#0b2e1a;border-top:1px solid #e3efe7;font-size:${FS}px;font-variant-numeric:tabular-nums}
.t span{text-align:center}.t .nm{text-align:left;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:6px}.t .rk{font-weight:800;color:#15803d}.t .p{font-weight:900}
.th{height:30px;font-size:${two ? 13 : 16}px;color:#6f8a79;font-weight:800;border-top:0;background:#f3f8f5}
.ft{position:absolute;bottom:40px;left:56px;right:56px;display:flex;justify-content:space-between;align-items:center;color:#cfe9d8;font-weight:700;font-size:23px}.ft .u{background:#fff;color:#0b2e1a;border-radius:999px;padding:14px 30px;font-weight:900;font-size:28px}
</style></head><body><div class="bg"></div>
<div class="top"><div class="brand"><div class="m">SA</div><div class="bn">ScoreAtlas</div></div><div class="tt"><b>${esc(title)}</b><span>Puan durumu · ${d.getUTCDate()} ${AY[d.getUTCMonth()]}</span></div></div>
<div class="list">${G.map(card).join("")}</div>
<div class="ft"><span>O: oynanan · AV: averaj · P: puan</span><span class="u">scoreatlas.org</span></div></body></html>`;
(async () => {
  const b = await pw.chromium.launch(fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {});
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } }); await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: out, type: "jpeg", quality: 88 }); await b.close(); console.log("ok", out, "groepen", G.length, "rh", RH);
})();
