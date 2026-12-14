// "Haftanın en iyileri": zodra een Süper Lig-ronde klaar is -> grafiek met de 10 best beoordeelde spelers + tekst in img/auto/wk.json (de bot tweet het)
// Gebruik: node tools/gfx/best.js [ronde]   (in de gfx-workflow, na week.js)
const fs = require("fs"), path = require("path");
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const API = "https://api.scoreatlas.org", H = { Origin: "https://scoreatlas.org", "User-Agent": "ScoreAtlas-gfx/1.0" }, LID = 203;
const now = new Date(), Y = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const get = async p => { for (let i = 0; i < 3; i++) { try { const r = await fetch(API + p, { headers: H }); if (r.ok) { const j = await r.json(); return j.response ?? j; } } catch (e) {} await new Promise(r => setTimeout(r, 3000)); } return null; };
const POS = { G: "Kaleci", D: "Defans", M: "Orta saha", F: "Forvet" };
(async () => {
  const MF = path.join("img", "auto", "wk.json"); let man = []; try { man = JSON.parse(fs.readFileSync(MF, "utf8")); } catch (e) {}
  let rs, rn = +(process.argv[2] || 0);
  if (rn) rs = "Regular Season - " + rn; else { const R = await get(`/fixtures/rounds?league=${LID}&season=${Y}&current=true`); rs = (R || [])[0]; rn = +((String(rs || "").match(/(\d+)\s*$/) || [])[1] || 0); }
  if (!rn) return console.log("ronde onbekend");
  const id = LID + "-" + rn + "-best"; if (man.some(x => x.id === id)) return console.log("al gedaan", id);
  const wk = (await get(`/fixtures?league=${LID}&season=${Y}&round=${encodeURIComponent(rs)}`)) || [];
  if (!wk.length || wk.some(f => !/^(FT|AET|PEN|PST|CANC|ABD|AWD|WO)$/.test(f.fixture.status.short))) return console.log("ronde nog niet klaar", rn);
  const P = [];
  for (const f of wk) { if (!/^(FT|AET|PEN)$/.test(f.fixture.status.short)) continue; const r = (await get(`/fixtures/players?fixture=${f.fixture.id}`)) || [];
    const opp = t => (t === f.teams.home.id ? f.teams.away.name : f.teams.home.name), sc = f.goals.home + "-" + f.goals.away;
    r.forEach(T => (T.players || []).forEach(x => { const s = (x.statistics || [])[0] || {}, g = s.games || {}, rt = +g.rating || 0; if (rt && (g.minutes || 0) >= 45) P.push({ n: x.player.name, t: T.team.name, o: opp(T.team.id), sc, rt, pos: g.position, gl: (s.goals || {}).total || 0, as: (s.goals || {}).assists || 0 }); })); }
  if (P.length < 10) return console.log("te weinig beoordelingen", P.length);
  const B = P.sort((a, b) => b.rt - a.rt || b.gl - a.gl).slice(0, 10);
  const row = (x, i) => `<div class="r"><div class="k">${i + 1}</div><div class="n"><b>${esc(x.n)}</b><span>${esc(x.t)} · ${esc(POS[x.pos] || "")}${x.gl ? " · " + x.gl + " gol" : ""}${x.as ? " · " + x.as + " asist" : ""}</span></div><div class="v">${x.rt.toFixed(1)}<small>puan</small></div></div>`;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;font-family:"Inter Display","Inter",sans-serif;overflow:hidden;color:#fff;position:relative;background:#062615}
.bg{position:absolute;inset:0;background:radial-gradient(900px 600px at 100% 0%,rgba(74,222,128,.28),transparent 70%),linear-gradient(170deg,#0f4d2a,#062615 70%)}
.top{position:absolute;left:56px;right:56px;top:46px;display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:22px;border-bottom:3px solid #4ade80}
.brand{display:flex;align-items:center;gap:12px}.m{width:62px;height:62px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:30px;color:#15803d;letter-spacing:-2px}.bn{font-weight:800;font-size:34px}
.tt{text-align:right}.tt b{display:block;color:#4ade80;font-weight:900;font-size:40px}.tt span{color:#cfe9d8;font-weight:600;font-size:22px}
.list{position:absolute;top:190px;left:48px;right:48px;bottom:130px;background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.25);display:flex;flex-direction:column}
.r{flex:1;display:flex;align-items:center;gap:18px;padding:0 26px;border-top:1px solid #e3efe7;color:#0b2e1a}.r:first-child{border-top:0}
.k{width:46px;font-weight:900;font-size:30px;color:#15803d;text-align:center}.r:nth-child(1) .k{color:#fff;background:#16a24a;border-radius:12px;height:46px;display:flex;align-items:center;justify-content:center}
.n{flex:1;min-width:0}.n b{display:block;font-size:31px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.n span{font-size:21px;color:#5f7a6a;font-weight:600}
.v{min-width:96px;text-align:center;font-weight:900;font-size:40px;background:#e7f6ec;color:#0f7a37;border-radius:16px;padding:8px 14px}.v small{display:block;font-size:15px;font-weight:700;color:#5f7a6a;margin-top:-2px}
.ft{position:absolute;bottom:40px;left:56px;right:56px;display:flex;justify-content:space-between;align-items:center;color:#cfe9d8;font-weight:700;font-size:23px}.ft .u{background:#fff;color:#0b2e1a;border-radius:999px;padding:14px 30px;font-weight:900;font-size:26px}
</style></head><body><div class="bg"></div><div class="top"><div class="brand"><div class="m">SA</div><div class="bn">ScoreAtlas</div></div><div class="tt"><b>HAFTANIN EN İYİLERİ</b><span>Trendyol Süper Lig · ${rn}. hafta</span></div></div><div class="list">${B.map(row).join("")}</div><div class="ft"><span>En az 45 dakika oynayanlar · maç puanı</span><span class="u">scoreatlas.org</span></div></body></html>`;
  const f = path.join("img", "auto", "w" + id + ".jpg");
  const b = await pw.chromium.launch(fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {}), p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: f, type: "jpeg", quality: 90 }); await b.close();
  const t1 = B[0], top = B.slice(0, 5).map((x, i) => (i + 1) + ". " + x.n + " (" + x.t + ") " + x.rt.toFixed(1)).join("\n");
  const txt = `⭐ Süper Lig'de ${rn}. haftanın en iyileri\n\n${top}\n\nHaftanın en yüksek puanı: ${t1.n}, ${t1.rt.toFixed(1)} (${t1.o} maçı)\n\nTüm oyuncu istatistikleri 👇\nscoreatlas.org/tr-super-lig.html\n\n#SüperLig`;
  man.push({ id, txt: txt.length > 280 ? txt.replace(/\n\nHaftanın en yüksek[^\n]*/, "") : txt, imgs: ["w" + id] }); fs.writeFileSync(MF, JSON.stringify(man.slice(-12), null, 1)); console.log("klaar", id, txt);
})();
