// Süper Lig weekoverzicht: zodra een speelronde helemaal klaar is -> 4 grafieken + tekst in img/auto/wk.json (de bot tweet ze)
// Gebruik: node tools/gfx/week.js   (in de gfx-workflow)
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const API = "https://api.scoreatlas.org", H = { Origin: "https://scoreatlas.org", "User-Agent": "ScoreAtlas-gfx/1.0" }, LID = 203;
const now = new Date(), Y = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const get = async p => { for (let i = 0; i < 3; i++) { try { const r = await fetch(API + p, { headers: H }); if (r.ok) { const j = await r.json(); return j.response ?? j; } } catch (e) {} await new Promise(r => setTimeout(r, 3000)); } return null; };
const CODE = [[/^Fenerbah/i, "FB"], [/^Galatasaray/i, "GS"], [/^Be[sş]ikta[sş]/i, "BJK"], [/^Trabzon/i, "TS"], [/Ba[sş]ak[sş]ehir/i, "IBFK"], [/^Ey[uü]p/i, "EYP"], [/^Gaziantep/i, "GFK"], [/^Samsun/i, "SAM"], [/^G[oö]ztepe/i, "GOZ"], [/^Kas[iı]mpa[sş]a/i, "KAS"], [/^Konya/i, "KON"], [/Rize/i, "RIZ"], [/^Alanya/i, "ALA"], [/^Kocaeli/i, "KOC"], [/^Gen[cç]lerbirli/i, "GB"], [/^Amed/i, "AMED"], [/^[CÇ]orum/i, "COR"], [/^Erzurum/i, "ERZ"], [/^Antalya/i, "ANT"], [/^Kayseri/i, "KAY"]];
const code = n => (CODE.find(z => z[0].test(n)) || [])[1];
const GN=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
const shell=(title,sub,body,foot)=>`<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;font-family:"Inter Display","Inter",sans-serif;overflow:hidden;color:#fff;position:relative;background:#062615}
.bg{position:absolute;inset:0;background:radial-gradient(900px 600px at 100% 0%,rgba(74,222,128,.28),transparent 70%),linear-gradient(170deg,#0f4d2a,#062615 70%)}
.top{position:absolute;left:56px;right:56px;top:46px;display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:22px;border-bottom:3px solid #4ade80}
.brand{display:flex;align-items:center;gap:12px}.m{width:62px;height:62px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:30px;color:#15803d;letter-spacing:-2px}.bn{font-weight:800;font-size:36px}
.tt{text-align:right}.tt b{display:block;color:#4ade80;font-weight:900;font-size:40px}.tt span{color:#cfe9d8;font-weight:600;font-size:22px}
.list{position:absolute;top:190px;left:48px;right:48px;bottom:130px;background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.25);display:flex;flex-direction:column}
.r{flex:1;display:flex;align-items:center;gap:18px;padding:0 26px;border-top:1px solid #e3efe7;color:#0b2e1a}.r:first-child{border-top:0}
.k{width:46px;font-weight:900;font-size:30px;color:#15803d;text-align:center}.r:nth-child(1) .k{color:#fff;background:#16a24a;border-radius:12px;height:46px;display:flex;align-items:center;justify-content:center}
.n{flex:1;min-width:0}.n b{display:block;font-size:31px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.n span{font-size:21px;color:#5f7a6a;font-weight:600}
.v{min-width:96px;text-align:center;font-weight:900;font-size:40px;background:#e7f6ec;color:#0f7a37;border-radius:16px;padding:8px 14px}.v small{display:block;font-size:15px;font-weight:700;color:#5f7a6a;margin-top:-2px}
.mr{flex:1;display:grid;grid-template-columns:1fr 130px 1fr;align-items:center;padding:0 22px;border-top:1px solid #e3efe7;color:#0b2e1a;font-size:28px}.mr:first-child{border-top:0}.mr .h{text-align:right;font-weight:700}.mr .a{font-weight:700}.mr .s{margin:0 auto;background:#16a24a;color:#fff;border-radius:12px;font-weight:900;padding:6px 18px;font-size:30px}.mr .s.ns{background:#e3efe7;color:#5f7a6a;font-size:20px}.mr .w{font-weight:900}
.ft{position:absolute;bottom:40px;left:56px;right:56px;display:flex;justify-content:space-between;align-items:center;color:#cfe9d8;font-weight:700;font-size:23px}.ft .u{background:#fff;color:#0b2e1a;border-radius:999px;padding:14px 30px;font-weight:900;font-size:28px}
</style></head><body><div class="bg"></div><div class="top"><div class="brand"><div class="m">SA</div><div class="bn">ScoreAtlas</div></div><div class="tt"><b>${title}</b><span>${sub}</span></div></div><div class="list">${body}</div><div class="ft"><span>${foot}</span><span class="u">scoreatlas.org</span></div></body></html>`;
const pl=(L,f,lab)=>{let prev=null,rk=0;return L.map((x,i)=>{const s=x.statistics[0],v=f(s);if(v!==prev){rk=i+1;prev=v}return `<div class="r"><div class="k">${rk}</div><div class="n"><b>${esc(x.player.name)}</b><span>${esc(s.team.name)} · ${s.games.appearences} maç</span></div><div class="v">${v}<small>${lab}</small></div></div>`}).join("")};
const mtf=wk=>wk.map(x=>{const d=new Date((x.fixture.timestamp+3*3600)*1000),dn=GN[d.getUTCDay()];const ns=x.goals.home==null;const hw=!ns&&x.goals.home>x.goals.away,aw=!ns&&x.goals.away>x.goals.home;return `<div class="mr"><div class="h ${hw?"w":""}">${esc(x.teams.home.name.replace(/ FK$| S\.K\.$/,""))}</div><div class="s ${ns?"ns":""}">${ns?dn+" "+String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0"):x.goals.home+" - "+x.goals.away}</div><div class="a ${aw?"w":""}">${esc(x.teams.away.name.replace(/ FK$| S\.K\.$/,""))}</div></div>`}).join("");

(async () => {
  const MF = path.join("img", "auto", "wk.json"); let man = []; try { man = JSON.parse(fs.readFileSync(MF, "utf8")); } catch (e) {}
  const R = await get(`/fixtures/rounds?league=${LID}&season=${Y}&current=true`); const rs = (R || [])[0]; if (!rs) return console.log("geen ronde");
  const rn = +((String(rs).match(/(\d+)\s*$/) || [])[1] || 0); if (!rn) return console.log("ronde onbekend");
  const id = LID + "-" + rn; if (man.some(x => x.id === id)) return console.log("al gedaan", id);
  const wk = ((await get(`/fixtures?league=${LID}&season=${Y}&round=${encodeURIComponent(rs)}`)) || []).sort((a, b) => a.fixture.timestamp - b.fixture.timestamp);
  if (!wk.length || wk.some(f => !/^(FT|AET|PEN|PST|CANC|ABD|AWD|WO)$/.test(f.fixture.status.short))) return console.log("ronde nog niet klaar", rn);
  // topscorers/assists: API-lijst, gecorrigeerd met de wedstrijddata (/pagg) voor de beste 15
  const ts = (await get(`/players/topscorers?league=${LID}&season=${Y}`)) || [], ta = (await get(`/players/topassists?league=${LID}&season=${Y}`)) || [], C = {};
  for (const x of [...ts.slice(0, 15), ...ta.slice(0, 15)]) { if (C[x.player.id]) continue; const s = x.statistics[0]; let d = {};
    for (let i = 0; i < 8; i++) { try { const r = await fetch(`${API}/pagg?p=${x.player.id}&s=${Y}`); d = await r.json(); } catch (e) { break; } if (d.done) break; }
    const sl = (d.R || []).find(o => o.l === "Süper Lig") || {}; C[x.player.id] = { name: x.player.name, team: s.team.name, g: Math.max(s.goals.total || 0, sl.g || 0), a: Math.max(s.goals.assists || 0, sl.as || 0), ap: Math.max(s.games.appearences || 0, sl.a || 0) }; }
  const FR = Object.values(C), mk = k => FR.slice().sort((a, b) => b[k] - a[k] || a.ap - b.ap).slice(0, 10).map(r => ({ player: { name: r.name }, statistics: [{ team: { name: r.team }, games: { appearences: r.ap }, goals: { total: r.g, assists: r.a } }] }));
  const G = mk("g"), A = mk("a"), sub = `Trendyol Süper Lig · ${rn}. hafta`, base = path.join("img", "auto", "w" + id);
  const pages = [[base + "-res.jpg", shell(`${rn}. HAFTA SONUÇLARI`, "Trendyol Süper Lig", mtf(wk), "Goller, kadrolar ve maç akışı")], [base + "-gol.jpg", shell("GOL KRALLIĞI", sub, pl(G, s => s.goals.total, "gol"), "Gol ve asist krallığı canlı güncellenir")], [base + "-ast.jpg", shell("ASİST KRALLIĞI", sub, pl(A, s => s.goals.assists, "asist"), "Gol ve asist krallığı canlı güncellenir")]];
  const b = await pw.chromium.launch(fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {}), p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const [f, h] of pages) { await p.setContent(h); await p.waitForTimeout(300); await p.screenshot({ path: f, type: "jpeg", quality: 90 }); } await b.close();
  try { const sj = "/tmp/s203w.json"; fs.writeFileSync(sj, JSON.stringify(await (await fetch(`${API}/pub/seo/${LID}.json?fresh=1`, { headers: H })).json())); execFileSync("node", ["tools/gfx/standings.js", base + "-st.jpg", "TRENDYOL SÜPER LİG", "Süper Lig=" + sj], { stdio: "inherit" }); } catch (e) { console.log("stand mislukt", e.message); }
  const top = (L, k) => L.slice(0, 4).map(x => x.player.name + " " + x.statistics[0].goals[k]).join(", ");
  const tags = ["#SüperLig", ...wk.map(f => { const h = code(f.teams.home.name), a = code(f.teams.away.name); return h || a ? "#" + (h || f.teams.home.name.slice(0, 3).toUpperCase()) + "v" + (a || f.teams.away.name.slice(0, 3).toUpperCase()) : ""; }).filter(Boolean)].join(" ");
  const txt = `📊 Trendyol Süper Lig'de ${rn}. haftanın özeti\n\n🏁 Haftanın sonuçları\n🏆 Güncel puan durumu\n⚽ Gol krallığı: ${top(G, "total")}\n🅰️ Asist krallığı: ${top(A, "assists")}\n\nTüm istatistikler 👇\nscoreatlas.org/tr-super-lig.html\n\n${tags}`;
  const imgs = ["res", "st", "gol", "ast"].map(k => "w" + id + "-" + k).filter(n => fs.existsSync(path.join("img", "auto", n + ".jpg")));
  man.push({ id, txt, imgs }); fs.writeFileSync(MF, JSON.stringify(man.slice(-10), null, 1)); console.log("klaar", id, imgs);
})();
