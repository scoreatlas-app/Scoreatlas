// Avrupa gecesi görseli: node tools/gfx/euro.js in.txt out.jpg  (in.txt = /pub/gfx/e/TARİH.txt). Exit 3 = maç yok.
const fs = require("fs");
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const [, , IN, OUT] = process.argv, RAW = fs.readFileSync(IN, "utf8");
const M = []; let g = ""; RAW.split(/\r?\n/).forEach(l => { l = l.trim(); if (l.startsWith("G|")) g = l.slice(2); else if (l.startsWith("M|")) { const p = l.split("|"); M.push({ t: p[1], h: p[2], a: p[3], c: /Şampiyonlar/.test(g) ? "UEFA ŞAMPİYONLAR LİGİ" : /Konferans/.test(g) ? "UEFA KONFERANS LİGİ" : "UEFA AVRUPA LİGİ" }); } });
const dm = /D=(\d{4})-(\d{2})-(\d{2})/.exec(RAW); if (!M.length || !dm) process.exit(3);
const AY = ["OCAK", "ŞUBAT", "MART", "NİSAN", "MAYIS", "HAZİRAN", "TEMMUZ", "AĞUSTOS", "EYLÜL", "EKİM", "KASIM", "ARALIK"], GN = ["PAZAR", "PAZARTESİ", "SALI", "ÇARŞAMBA", "PERŞEMBE", "CUMA", "CUMARTESİ"];
const dt = new Date(Date.UTC(+dm[1], +dm[2] - 1, +dm[3])), dl = (+dm[3]) + " " + AY[+dm[2] - 1] + " " + GN[dt.getUTCDay()];
const TR = /^(Fenerbah[çc]e|Galatasaray|Be[şs]ikta[şs]|Trabzonspor|Ba[şs]ak[şs]ehir|Samsunspor|G[öo]ztepe|Kas[ıi]mpa[şs]a|Konyaspor|Alanyaspor|Antalyaspor|Rizespor|Kayserispor|Sivasspor)/i;
const COL = n => /Fenerbah/i.test(n) ? ["#16226b", "#f5d10a"] : /Galatasaray/i.test(n) ? ["#a8162b", "#f2a900"] : /Be[şs]ikta/i.test(n) ? ["#111", "#d9d9d9"] : /Trabzon/i.test(n) ? ["#7a1f3d", "#5aa9e6"] : ["#15803d", "#4ade80"];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const n = M.length, ch = n <= 2 ? 290 : n === 3 ? 230 : 180, gap = n <= 2 ? 40 : 26, top0 = 470, fs1 = n <= 2 ? 62 : n === 3 ? 52 : 44;
const cards = M.slice(0, 4).map((m, i) => { const home = TR.test(m.h), us = home ? m.h : TR.test(m.a) ? m.a : m.h, them = us === m.h ? m.a : m.h, c = COL(us);
  return `<div class="c" style="top:${top0 + i * (ch + gap)}px;height:${ch}px"><div class="bar" style="background:linear-gradient(${c[0]} 50%,${c[1]} 50%)"></div><div class="cp">${m.c}</div><div class="tm" style="font-size:${fs1}px">${esc(us)}<small>${us === m.h ? "– " : "@ "}${esc(them)}</small></div><div class="t"><b>${esc(m.t)}</b><i>TSİ</i></div></div>`; }).join("");
const head = n === 1 ? "Temsilcimiz<br><span>sahada.</span>" : n === 2 ? "İki temsilci,<br><span>tek gece.</span>" : n + " temsilci,<br><span>tek gece.</span>";
const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;font-family:"Inter Display","Inter",sans-serif;color:#fff;overflow:hidden;position:relative;background:#062615}
.bg{position:absolute;inset:0;background:radial-gradient(900px 650px at 100% 0%,rgba(74,222,128,.28),transparent 70%),linear-gradient(170deg,#0f4d2a,#062615 72%)}
.top{position:absolute;left:56px;right:56px;top:46px;display:flex;justify-content:space-between;align-items:center;padding-bottom:22px;border-bottom:3px solid #4ade80}
.brand{display:flex;align-items:center;gap:12px}.m{width:62px;height:62px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:30px;color:#15803d;letter-spacing:-2px;box-shadow:inset 0 -5px 0 #f5c518}.bn{font-weight:800;font-size:36px}
.tag{background:#f5c518;color:#0b2e1a;font-weight:900;font-size:24px;padding:10px 20px;border-radius:999px;letter-spacing:.04em}
.kick{position:absolute;left:64px;top:186px;color:#4ade80;font-weight:800;font-size:28px;letter-spacing:.08em}
h1{position:absolute;left:64px;right:64px;top:232px;font-size:96px;line-height:1;font-weight:900;letter-spacing:-3px}h1 span{color:#4ade80}
.c{position:absolute;left:64px;right:64px;border-radius:30px;overflow:hidden;background:#fff;color:#0b2e1a;box-shadow:0 18px 40px rgba(0,0,0,.3)}
.c .bar{position:absolute;left:0;top:0;bottom:0;width:22px}
.c .cp{position:absolute;left:62px;top:24%;transform:translateY(-50%);font-size:22px;font-weight:900;letter-spacing:.08em;color:#15803d}
.c .tm{position:absolute;left:62px;top:58%;transform:translateY(-50%);font-weight:900;letter-spacing:-1.5px;line-height:1.05;right:300px}
.c .tm small{display:block;font-size:28px;color:#5b7a68;font-weight:700;letter-spacing:0;margin-top:4px}
.c .t{position:absolute;right:40px;top:50%;transform:translateY(-50%);text-align:center;background:#0b2e1a;color:#fff;border-radius:24px;padding:18px 28px}
.c .t b{display:block;font-size:56px;font-weight:900;line-height:1}.c .t i{font-style:normal;font-size:22px;color:#4ade80;font-weight:800;letter-spacing:.1em}
.ft{position:absolute;bottom:40px;left:56px;right:56px;display:flex;justify-content:space-between;align-items:center;color:#cfe9d8;font-weight:700;font-size:25px}.ft .u{background:#fff;color:#0b2e1a;border-radius:999px;padding:14px 30px;font-weight:900;font-size:30px}
</style></head><body><div class="bg"></div>
<div class="top"><div class="brand"><div class="m">SA</div><div class="bn">ScoreAtlas</div></div><div class="tag">${dl}</div></div>
<div class="kick">🇹🇷 AVRUPA GECESİ</div><h1>${head}</h1>${cards}
<div class="ft"><span>Canlı skor · Kadrolar · Baskı grafiği</span><span class="u">scoreatlas.org</span></div></body></html>`;
(async () => { const b = await pw.chromium.launch(fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {}); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } }); await p.setContent(html); await p.waitForTimeout(400); await p.screenshot({ path: OUT, type: "jpeg", quality: 90 }); await b.close(); console.log("ok", OUT, n); })();
