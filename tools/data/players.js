// Wekelijks: spelersdata voor het spel (oyun.json) en de Nederlanders-/Turks-Nederlandse pagina's (spelers.json) verversen.
// Spelerspools van het spel blijven gelijk (anders verandert de speler van de dag); alleen gegevens (club, goals, leeftijd) en nieuwe spelers worden bijgewerkt.
// Gebruik: node tools/data/players.js
const fs = require("fs"), API = "https://api.scoreatlas.org", S = (d => d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1)(new Date());
const ISO = {"Albania": "AL", "Algeria": "DZ", "Angola": "AO", "Argentina": "AR", "Armenia": "AM", "Australia": "AU", "Austria": "AT", "Azerbaijan": "AZ", "Belgium": "BE", "Benin": "BJ", "Bolivia": "BO", "Bosnia and Herzegovina": "BA", "Brazil": "BR", "Bulgaria": "BG", "Burkina Faso": "BF", "Burundi": "BI", "Cameroon": "CM", "Canada": "CA", "Cape Verde": "CV", "Central African Republic": "CF", "Chad": "TD", "Chile": "CL", "China PR": "CN", "Colombia": "CO", "Comoros": "KM", "Congo": "CG", "Congo DR": "CD", "Costa Rica": "CR", "Croatia": "HR", "Curaçao": "CW", "Czechia": "CZ", "Côte d'Ivoire": "CI", "Ivory Coast": "CI", "Denmark": "DK", "Dominican Republic": "DO", "Ecuador": "EC", "Egypt": "EG", "England": "ENG", "Equatorial Guinea": "GQ", "Estonia": "EE", "Finland": "FI", "France": "FR", "Gabon": "GA", "Gambia": "GM", "Georgia": "GE", "Germany": "DE", "Ghana": "GH", "Greece": "GR", "Guadeloupe": "GP", "Guinea": "GN", "Guinea-Bissau": "GW", "Haiti": "HT", "Honduras": "HN", "Hungary": "HU", "Iceland": "IS", "Iraq": "IQ", "Israel": "IL", "Italy": "IT", "Jamaica": "JM", "Japan": "JP", "Jordan": "JO", "Kenya": "KE", "Korea Republic": "KR", "Kosovo": "XK", "Libya": "LY", "Lithuania": "LT", "Luxembourg": "LU", "Madagascar": "MG", "Mali": "ML", "Mexico": "MX", "Montenegro": "ME", "Morocco": "MA", "Mozambique": "MZ", "Netherlands": "NL", "New Zealand": "NZ", "Niger": "NE", "Nigeria": "NG", "North Macedonia": "MK", "Northern Ireland": "NIR", "Norway": "NO", "Panama": "PA", "Paraguay": "PY", "Poland": "PL", "Portugal": "PT", "Republic of Ireland": "IE", "Romania": "RO", "Russia": "RU", "Saudi Arabia": "SA", "Scotland": "SCO", "Senegal": "SN", "Serbia": "RS", "Sierra Leone": "SL", "Slovakia": "SK", "Slovenia": "SI", "Spain": "ES", "Suriname": "SR", "Sweden": "SE", "Switzerland": "CH", "Tanzania": "TZ", "Thailand": "TH", "Togo": "TG", "Tunisia": "TN", "Turkey": "TR", "Türkiye": "TR", "USA": "US", "Ukraine": "UA", "Uruguay": "UY", "Uzbekistan": "UZ", "Venezuela": "VE", "Wales": "WLS", "Zambia": "ZM", "Czech Republic": "CZ", "Cyprus": "CY", "Iran": "IR", "Latvia": "LV", "Liechtenstein": "LI"};
const POS = { Goalkeeper: "G", Defender: "D", Midfielder: "M", Attacker: "F" };
const GAME = [203, 39, 135, 78, 61, 140, 88], EXTRA = [144, 94, 40, 307];
const LGN = { 39: "Premier League", 135: "Serie A", 78: "Bundesliga", 61: "Ligue 1", 140: "LaLiga", 144: "Jupiler Pro League", 94: "Primeira Liga", 40: "Championship", 307: "Saudi Pro League", 203: "Süper Lig", 88: "Eredivisie" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(p) { for (let i = 0; i < 4; i++) { try { const r = await fetch(API + p, { headers: { origin: "https://scoreatlas.org", "user-agent": "ScoreAtlas-data/1.0" } }); const j = await r.json(); if (j && Array.isArray(j.response)) return j; } catch (e) {} await sleep(3000 * (i + 1)); } return null; }
(async () => {
  const P = {};
  for (const lg of [...GAME, ...EXTRA]) {
    let page = 1, tot = 1, n = 0;
    do { const j = await get(`/players?league=${lg}&season=${S}&page=${page}`); if (!j) { console.log("mislukt", lg, page); break; } tot = (j.paging && j.paging.total) || 1;
      for (const r of j.response) { const pl = r.player, st = (r.statistics || []).filter(s => s.league && s.league.id === lg); if (!st.length) continue;
        const s = st.slice().sort((a, b) => (b.games.minutes || 0) - (a.games.minutes || 0))[0]; if (!s.games.position) continue;
        const sum = f => st.reduce((a, x) => a + (f(x) || 0), 0), ap = sum(x => x.games.appearences), mi = sum(x => x.games.minutes);
        if (!ap && lg !== 203) continue;
        const o = { i: pl.id, n: pl.name, f: [pl.firstname, pl.lastname].filter(Boolean).join(" ").replace(/\s+/g, " "), t: s.team.name, ti: s.team.id, p: POS[s.games.position], c: ISO[pl.nationality] || null, nat: pl.nationality, b: (pl.birth || {}).country, a: pl.age, no: s.games.number, g: sum(x => x.goals.total), as: sum(x => x.goals.assists), ap, mi, l: lg };
        if (P[o.i] && P[o.i].mi >= o.mi) continue; P[o.i] = o; n++; }
      page++; await sleep(350); } while (page <= tot);
    console.log("liga", lg, n);
  }
  const all = Object.values(P); if (all.length < 1500) { console.log("te weinig spelers, niets gewijzigd"); return; }
  // oyun.json
  const O = JSON.parse(fs.readFileSync("oyun.json", "utf8")), old = new Map(O.pl.map(a => [a[0], a]));
  const inPool = new Set(Object.values(O.pools || {}).flat());
  const rows = new Map();
  for (const p of all) if (p.c && GAME.includes(p.l)) rows.set(p.i, [p.i, p.n, p.f, p.t, p.ti, p.p, p.c, p.a, p.no, p.g, p.ap, p.l]);
  for (const id of inPool) if (!rows.has(id) && old.has(id)) rows.set(id, old.get(id)); // speler weg uit de data: oude gegevens houden
  O.pl = [...rows.values()].sort((a, b) => a[0] - b[0]); O.upd = new Date().toISOString().slice(0, 10);
  fs.writeFileSync("oyun.json", JSON.stringify(O));
  // spelers.json
  const row = p => [p.i, p.n, p.t, p.ti, p.l, p.ap, p.g, p.as, p.p, p.a], TR = n => n === "Turkey" || n === "Türkiye";
  const SP = { upd: O.upd, lg: LGN, nlb: all.filter(p => p.nat === "Netherlands" && p.l !== 88 && p.ap > 0).sort((a, b) => b.mi - a.mi).map(row),
    trnl: { born: all.filter(p => TR(p.nat) && p.b === "Netherlands" && p.ap > 0).map(row), ered: all.filter(p => TR(p.nat) && p.l === 88 && p.b !== "Netherlands" && p.ap > 0).map(row), sl: all.filter(p => p.nat === "Netherlands" && p.l === 203 && p.ap > 0).map(row) } };
  fs.writeFileSync("spelers.json", JSON.stringify(SP));
  console.log("oyun:", O.pl.length, "nlb:", SP.nlb.length, "trnl:", SP.trnl.born.length, SP.trnl.ered.length, SP.trnl.sl.length);
})();
