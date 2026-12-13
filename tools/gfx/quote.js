// ScoreAtlas citaatkaart: node quote.js item.json out.jpg
// item = één element uit https://api.scoreatlas.org/pub/q (club, who, role, q, match)
const fs = require("fs");
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const [, , inp, out] = process.argv;
const I = JSON.parse(fs.readFileSync(inp, "utf8")).img || {};
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const q = String(I.q || "").trim(), L = q.length, FS = L < 90 ? 62 : L < 150 ? 54 : L < 220 ? 46 : L < 300 ? 40 : 34;
const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;font-family:"Inter Display","Inter",sans-serif;overflow:hidden;color:#fff;position:relative;background:#062615}
.bg{position:absolute;inset:0;background:radial-gradient(900px 640px at 100% 0%,rgba(74,222,128,.28),transparent 70%),radial-gradient(700px 500px at 0% 100%,rgba(22,162,74,.25),transparent 70%),linear-gradient(170deg,#0f4d2a,#062615 70%)}
.top{position:absolute;left:64px;right:64px;top:52px;display:flex;justify-content:space-between;align-items:center;padding-bottom:24px;border-bottom:3px solid #4ade80}
.brand{display:flex;align-items:center;gap:12px}.m{width:62px;height:62px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:30px;color:#15803d;letter-spacing:-2px;box-shadow:inset 0 -5px 0 #f5c518}.bn{font-weight:800;font-size:36px}
.tag{background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.25);border-radius:999px;padding:10px 22px;font-weight:800;font-size:24px;color:#d9f7e4}
.mt{position:absolute;left:64px;right:64px;top:190px;font-weight:800;font-size:30px;color:#4ade80}
.qm{position:absolute;left:52px;top:236px;font-size:260px;line-height:1;font-weight:900;color:rgba(74,222,128,.35);font-family:Georgia,serif}
.q{position:absolute;left:64px;right:64px;top:400px;bottom:330px;display:flex;align-items:center;font-weight:800;font-size:${FS}px;line-height:1.28;letter-spacing:-.5px}
.who{position:absolute;left:64px;right:64px;bottom:170px;border-left:8px solid #4ade80;padding-left:24px}.who b{display:block;font-size:44px;font-weight:900}.who span{font-size:28px;color:#cfe9d8;font-weight:600}
.ft{position:absolute;bottom:52px;left:64px;right:64px;display:flex;justify-content:space-between;align-items:center;color:#cfe9d8;font-weight:700;font-size:24px}.ft .u{background:#fff;color:#0b2e1a;border-radius:999px;padding:14px 30px;font-weight:900;font-size:28px}
</style></head><body><div class="bg"></div>
<div class="top"><div class="brand"><div class="m">SA</div><div class="bn">ScoreAtlas</div></div><div class="tag">🎙️ Maç sonu</div></div>
<div class="mt">${esc(I.match || "")}</div><div class="qm">“</div>
<div class="q"><div>${esc(q)}</div></div>
<div class="who"><b>${esc(I.who || "")}</b><span>${esc([I.club, I.role].filter(Boolean).join(" · "))}</span></div>
<div class="ft"><span>Canlı skor · maç akışı · istatistik</span><span class="u">scoreatlas.org</span></div></body></html>`;
(async () => {
  const b = await pw.chromium.launch(fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {});
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } }); await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: out, type: "jpeg", quality: 90 }); await b.close(); console.log("ok", out);
})();
