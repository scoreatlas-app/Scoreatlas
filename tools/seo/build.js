// Statik SEO: kulüp sayfalarına gerçek veri yazar + 1./2./3. Lig kulüp ve lig sayfalarını üretir + sitemap'i günceller.
// Kullanım: node tools/seo/build.js   (SEO_SRC=https://api.scoreatlas.org/pub/seo  veya yerel klasör)
const fs = require("fs"), path = require("path");
const SRC = process.env.SEO_SRC || "https://api.scoreatlas.org/pub/seo", ROOT = process.cwd(), TODAY = new Date().toISOString().slice(0, 10);
const nz = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ı/g, "i").replace(/[^a-z0-9]/g, "");
const slug = s => String(s).replace(/İ/g, "I").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const _Y = +TODAY.slice(0, 4), _M = +TODAY.slice(5, 7), SZN = _M >= 7 ? `${_Y}/${String(_Y + 1).slice(2)}` : `${_Y - 1}/${String(_Y).slice(2)}`;
const TTL = { tr: n => `${n} Puan Durumu, Fikstür ve Canlı Skor ${SZN} | ScoreAtlas`, en: n => `${n} Table, Fixtures & Live Scores ${SZN} | ScoreAtlas`, nl: n => `${n} Stand, Programma & Live Uitslagen ${SZN} | ScoreAtlas` };
const ord = n => n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
const DSC = { tr: (n, L, r, nx) => [`${n}, ${L}${r.grp ? " (" + r.grp + ")" : ""} puan durumunda ${r.rank}. sırada (${r.pts} puan, ${r.pl} maç).`, nx ? `Sıradaki maç: ${nx.h} - ${nx.a}, ${nx.dt}.` : "", "Canlı skor, fikstür ve sonuçlar ScoreAtlas'ta."],
  en: (n, L, r, nx) => [`${n}: ${ord(r.rank)} in the ${L}${r.grp ? " (" + r.grp + ")" : ""} (${r.pts} pts, ${r.pl} games).`, nx ? `Next: ${nx.h} vs ${nx.a}, ${nx.dt}.` : "", "Live scores, fixtures and results on ScoreAtlas."],
  nl: (n, L, r, nx) => [`${n} staat ${r.rank}e in de ${L}${r.grp ? " (" + r.grp + ")" : ""} (${r.pts} punten, ${r.pl} duels).`, nx ? `Volgende: ${nx.h} - ${nx.a}, ${nx.dt}.` : "", "Live uitslagen, programma en stand op ScoreAtlas."] };
const fitD = a => { a = a.filter(Boolean); let o = a.join(" "); while (o.length > 160 && a.length > 1) { a.pop(); o = a.join(" "); } return o.length > 160 ? o.slice(0, 157).replace(/\s+\S*$/, "") + "…" : o; };
const setT = (h, t) => h.replace(/<title>[^<]*<\/title>/, `<title>${esc(t)}</title>`).replace(/(<meta property="og:title" content=")[^"]*(")/, (m, a, b) => a + esc(t) + b);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getL(lid) {
  if (!/^https?:/.test(SRC)) { const f = path.join(SRC, lid + ".json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null; }
  for (let i = 0; i < 3; i++) { try { const r = await fetch(SRC + "/" + lid + ".json", { headers: { "user-agent": "ScoreAtlas-seo/1.0" } }); if (r.ok) { const j = await r.json(); if (j && j.rows) return j; } } catch (e) {} await sleep(4000 * (i + 1)); }
  return null;
}
const TZ = { tr: "Europe/Istanbul", nl: "Europe/Amsterdam", en: "Europe/London" };
const T = {
  tr: { pos: "Sıra", pts: "Puan", pl: "Maç", w: "G", d: "B", l: "M", gf: "A", ga: "Y", gd: "Av", form: "Son 5", nonx: "Planlanmış maç bulunamadı.", nolt: "Sonuç bulunamadı.", upd: "Güncelleme",
    sent: (n, L, r) => `${n}, ${L} ${r.grp ? "(" + r.grp + ") " : ""}puan durumunda ${r.pl} maçta ${r.pts} puanla ${r.rank}. sırada. ${r.w} galibiyet, ${r.d} beraberlik, ${r.l} mağlubiyet; attığı gol ${r.gf}, yediği gol ${r.ga}.`,
    nxt: (n, f) => `Sıradaki maç: ${f.h} - ${f.a} (${f.dt}).`, fm: { W: "G", D: "B", L: "M" } },
  en: { pos: "Pos", pts: "Pts", pl: "P", w: "W", d: "D", l: "L", gf: "GF", ga: "GA", gd: "GD", form: "Last 5", nonx: "No scheduled matches found.", nolt: "No results found.", upd: "Updated",
    sent: (n, L, r) => `${n} are ${r.rank}${["th", "st", "nd", "rd"][(r.rank % 100 > 10 && r.rank % 100 < 14) ? 0 : (r.rank % 10 < 4 ? r.rank % 10 : 0)]} in the ${L}${r.grp ? " (" + r.grp + ")" : ""} with ${r.pts} points from ${r.pl} matches: ${r.w} wins, ${r.d} draws, ${r.l} defeats, ${r.gf} goals scored and ${r.ga} conceded.`,
    nxt: (n, f) => `Next match: ${f.h} vs ${f.a} (${f.dt}).`, fm: { W: "W", D: "D", L: "L" } },
  nl: { pos: "#", pts: "Pnt", pl: "Gs", w: "W", d: "G", l: "V", gf: "DV", ga: "DT", gd: "DS", form: "Laatste 5", nonx: "Geen geplande wedstrijden gevonden.", nolt: "Geen uitslagen gevonden.", upd: "Bijgewerkt",
    sent: (n, L, r) => `${n} staat ${r.rank}e in de ${L}${r.grp ? " (" + r.grp + ")" : ""} met ${r.pts} punten uit ${r.pl} wedstrijden: ${r.w} gewonnen, ${r.d} gelijk, ${r.l} verloren, ${r.gf} doelpunten voor en ${r.ga} tegen.`,
    nxt: (n, f) => `Volgende wedstrijd: ${f.h} - ${f.a} (${f.dt}).`, fm: { W: "W", D: "G", L: "V" } } };
const fdt = (t, hl) => { try { return new Intl.DateTimeFormat(hl === "en" ? "en-GB" : hl, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ[hl] }).format(new Date(t * 1000)); } catch (e) { return new Date(t * 1000).toISOString().slice(0, 16).replace("T", " "); } };
const fdd = (t, hl) => { try { return new Intl.DateTimeFormat(hl === "en" ? "en-GB" : hl, { day: "numeric", month: "short", year: "numeric", timeZone: TZ[hl] }).format(new Date(t * 1000)); } catch (e) { return ""; } };
const lst = (a, res, hl) => !a || !a.length ? `<p class=mut>${esc(res ? T[hl].nolt : T[hl].nonx)}</p>` : "<ul class=fx>" + a.map(f => `<li><span class=mut>${esc(res ? fdd(f.t, hl) : fdt(f.t, hl))}</span><b>${esc(f.h)}</b><i>${res && f.gh != null ? esc(f.gh + " - " + f.ga) : "vs"}</i><b>${esc(f.a)}</b></li>`).join("") + "</ul>";
const kp = (r, hl) => { const L = T[hl]; const fm = (r.form || "").slice(-5).split("").map(c => `<span class=f${c}>${esc(L.fm[c] || c)}</span>`).join(""); return `<div class=kp><div><small>${L.pos}</small><b>${r.rank}</b></div><div><small>${L.pts}</small><b>${r.pts}</b></div><div><small>${L.pl}</small><b>${r.pl}</b></div><div><small>${L.w}-${L.d}-${L.l}</small><b>${r.w}-${r.d}-${r.l}</b></div><div><small>${L.gf}:${L.ga}</small><b>${r.gf}:${r.ga}</b></div></div>` + (fm ? `<p class=mut>${L.form}: <span class=fm>${fm}</span></p>` : ""); };
const put = (html, id, inner) => { const re = new RegExp(`(<(?:div|p)[^>]*id="${id}"[^>]*>)(?:<!--s-->[\\s\\S]*?<!--/s-->|…|)(</(?:div|p)>)`); return re.test(html) ? html.replace(re, (m, a, b) => a + "<!--s-->" + inner + "<!--/s-->" + b) : html; };
const meta = (html, name, val) => html.replace(new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*(")`), (m, a, b) => a + esc(val) + b);
// ---- 1) Mevcut kulüp sayfaları ----
const LNM = { 204: "TFF 1. Lig", 205: "TFF 2. Lig", 552: "TFF 3. Lig", 553: "TFF 3. Lig", 554: "TFF 3. Lig", 555: "TFF 3. Lig" };
const GR0 = L => { const o = {}; for (const r of L.rows) o[r.grp || ""] = 1; return o; };
const NLOW = [[89, "Keuken Kampioen Divisie", "keuken-kampioen-divisie"], [492, "Tweede Divisie", "tweede-divisie"], [92, "Derde Divisie", "derde-divisie"]];
const LOW = [[204, "1. Lig", "1-lig", "TFF 1. Lig"], [205, "2. Lig", "2-lig", "TFF 2. Lig"], [552, "3. Lig", "3-lig", "TFF 3. Lig"], [553, "3. Lig", "3-lig", "TFF 3. Lig"], [554, "3. Lig", "3-lig", "TFF 3. Lig"], [555, "3. Lig", "3-lig", "TFF 3. Lig"]];
(async () => {
  const files = fs.readdirSync(ROOT).filter(f => /^(tr|en|nl)-club-.+\.html$/.test(f)), pages = [], need = new Set();
  for (const f of files) { const h = fs.readFileSync(f, "utf8"), m = /window\.__K=(\{.*?\});<\/script>/.exec(h); if (!m) continue; let K; try { K = JSON.parse(m[1]); } catch (e) { continue; } pages.push({ f, h, K }); need.add(K.id); }
  LOW.forEach(x => need.add(x[0])); NLOW.forEach(x => need.add(x[0]));
  const D = {}; for (const lid of need) { D[lid] = await getL(lid); await sleep(800); console.log("lig", lid, D[lid] ? D[lid].rows.length + " takım" : "YOK"); }
  let upd = 0;
  const keep = h => h.replace(/\{Q\.textContent=C\.nf;return\}/g, '{if(Q.innerHTML.indexOf("<!--s-->")<0)Q.textContent=C.nf;return}').replace(/if\(!row\)\{Q\.textContent=C\.nf;return\}/g, 'if(!row){if(Q.innerHTML.indexOf("<!--s-->")<0)Q.textContent=C.nf;return}');
  const fill = (h, K, L, r, name) => { const hl = K.hl in T ? K.hl : "en", X = T[hl], fx = (L.fx && L.fx[r.id]) || { last: [], next: [] };
    let s = X.sent(name, K.ln || LNM[K.id] || L.name, r); if (fx.next[0]) s += " " + X.nxt(name, { ...fx.next[0], dt: fdt(fx.next[0].t, hl) });
    h = put(h, "kq", esc(s)); h = put(h, "ks", kp(r, hl)); h = put(h, "kn", lst(fx.next, false, hl)); h = put(h, "kl", lst(fx.last, true, hl));
    const nx0 = fx.next[0] ? { ...fx.next[0], dt: fdt(fx.next[0].t, hl) } : null, d = fitD(DSC[hl](name, K.ln || LNM[K.id] || L.name, r, nx0));
    h = meta(h, "description", d); h = meta(h, "og:description", d); h = setT(h, TTL[hl](name));
    h = keep(h);
    return h.replace(/<p class="mut upd">[^<]*<\/p>/, "").replace("</main>", `<p class="mut upd">${X.upd}: ${TODAY}</p></main>`); };
  for (const p of pages) { const L = D[p.K.id]; if (!L) continue; const r = L.rows.find(x => p.K.al.includes(nz(x.name))); if (!r) continue;
    const name = (/<h1>([^<·]+)/.exec(p.h) || [, r.name])[1].trim(); const h2 = fill(p.h, p.K, L, r, name); if (h2 !== p.h) { fs.writeFileSync(p.f, h2); upd++; } }
  console.log("güncellenen kulüp sayfası:", upd);
  // ---- 2) Alt lig kulüp sayfaları (TR) + lig sayfaları ----
  const tpl = fs.readFileSync("tr-club-besiktas.html", "utf8"), have = new Set(pages.filter(p => p.K.hl === "tr").flatMap(p => p.K.al)), made = [], lgPages = {};
  for (const [lid, ln, ls, lfull] of LOW) { const L = D[lid]; if (!L) continue; (lgPages[ls] = lgPages[ls] || { ln, lfull, lids: [], rows: [] }).lids.push(lid); lgPages[ls].rows.push(...L.rows.map(r => ({ ...r, lid, grp: r.grp || (/Group|Grup/i.test(L.name || "") ? L.name : "") })));
    for (const r of L.rows) { if (have.has(nz(r.name))) continue; const sl = slug(r.name), fn = "tr-club-" + sl + ".html", name = r.name;
      let h = tpl.replace(/Beşiktaş/g, name).replace(/besiktas/g, sl).replace(/Süper Lig \(Türkiye\)/g, lfull + " (Türkiye)").replace(/Süper Lig, Türkiye/g, lfull + ", Türkiye").replace(/Süper Lig/g, ln)
        .replace(/\/\?lg=203&n=[^"&]*&hl=tr/, "/?lg=" + lid + "&n=" + encodeURIComponent(ln) + "&hl=tr").replace(/\/tr-super-lig\.html/g, "/tr-" + ls + ".html");
      h = h.replace(/<link rel="alternate" hreflang="(nl|en|x-default)"[^>]*>/g, "").replace(/<a href="\/(nl|en)-club-[^"]*"[^>]*>[^<]*<\/a>/g, "");
      const K = { id: lid, cal: 0, hl: "tr", api: "https://api.scoreatlas.org", al: [nz(r.name)], nf: "Bu takımın verileri şu an kullanılamıyor. Güncel durum için ScoreAtlas'ı açın.", nonx: "Planlanmış maç bulunamadı.", nolt: "Sonuç bulunamadı.", t: { pos: "Sıra", pts: "Puan", pl: "Maç", gd: "Averaj", form: "Form", src: "Kaynak: API-Football" } };
      h = h.replace(/window\.__K=\{.*?\};<\/script>/, "window.__K=" + JSON.stringify(K) + ";</script>");
      h = fill(h, { ...K, ln: lfull }, L, r, name); fs.writeFileSync(fn, h); made.push(fn); have.add(nz(r.name)); } }
  // lig sayfaları
  const gTR = (gn, ln) => { const m = /Group\s*(\d)/i.exec(gn); if (m) return m[1] + ". Grup"; if (/White|Beyaz/i.test(gn)) return "Beyaz Grup"; if (/Red|K[ıi]rm[ıi]z[ıi]/i.test(gn)) return "Kırmızı Grup"; return String(gn).replace(new RegExp("^" + ln.replace(/\./g, "\\.") + "\\s*[-:]?\\s*"), "") || gn; };
  for (const [ls, g] of Object.entries(lgPages)) { const fn = "tr-" + ls + ".html"; const grp = {}; g.rows.forEach(r => { const k = r.grp ? gTR(r.grp, g.ln) : g.ln; (grp[k] = grp[k] || []).push(r); });
    const multi = Object.keys(grp).length > 1, gfn = gn => "tr-" + ls + "-" + slug(gn) + ".html", tbl = Object.entries(grp).map(([gn, rs]) => `<h2>${multi ? `<a href="/${gfn(gn)}">${esc(g.ln + " " + gn)}</a>` : esc(gn)}</h2><div class="card"><table><tr><th>#</th><th>Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>A:Y</th><th>P</th></tr>${rs.sort((a, b) => a.rank - b.rank).map(r => `<tr><td>${r.rank}</td><td><a href="/tr-club-${slug(r.name)}.html">${esc(r.name)}</a></td><td>${r.pl}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}:${r.ga}</td><td>${r.pts}</td></tr>`).join("")}</table></div>`).join("");
    const lead = g.rows.slice().sort((a, b) => a.rank - b.rank || b.pts - a.pts)[0], desc = `${g.lfull} puan durumu, fikstür ve sonuçlar. ${Object.keys(grp).length > 1 ? Object.keys(grp).length + " grup, " : ""}${g.rows.length} takım. Canlı skor ve goller ScoreAtlas'ta.`;
    let h = tpl.replace(/<title>[^<]*<\/title>/, `<title>${esc(g.lfull)} Puan Durumu ${SZN}: Gruplar, Fikstür ve Canlı Skor | ScoreAtlas</title>`).replace(/https:\/\/scoreatlas\.org\/tr-club-besiktas\.html/g, "https://scoreatlas.org/" + fn)
      .replace(/<link rel="alternate" hreflang="(nl|en|x-default)"[^>]*>/g, "").replace(/<a href="\/(nl|en)-club-[^"]*"[^>]*>[^<]*<\/a>/g, "").replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(g.lfull)} Puan Durumu ${SZN} | ScoreAtlas">`);
    h = meta(meta(h, "description", desc), "og:description", desc).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
    h = h.replace(/<main>[\s\S]*<\/main>/, `<main><h1>${esc(g.lfull)} · puan durumu</h1><p>${esc(desc)}</p><a class="btn" href="/?lg=${g.lids[0]}&n=${encodeURIComponent(g.ln)}&hl=tr">${esc(g.ln)} canlı skorlar →</a>${tbl}<p class="mut upd">Güncelleme: ${TODAY}</p></main>`).replace(/<script>window\.__K=[\s\S]*$/, "</html>").replace(/<\/html><\/html>$/, "</html>");
    fs.writeFileSync(fn, h); made.push(fn);
    // grup sayfaları: "3. Lig 2. Grup puan durumu" aramaları için
    if (multi) for (const [gn, rs] of Object.entries(grp)) { const gf = gfn(gn), full = g.lfull + " " + gn, srt = rs.slice().sort((a, b) => a.rank - b.rank), ld = srt[0];
      const gd = `${full} puan durumu ${SZN}: ${rs.length} takım. Lider ${ld.name} (${ld.pts} puan, ${ld.pl} maç). Fikstür, sonuçlar ve canlı skor ScoreAtlas'ta.`;
      const others = Object.keys(grp).filter(x => x !== gn).map(x => `<a href="/${gfn(x)}">${esc(g.ln + " " + x)}</a>`).join(" · ");
      let gh = h.replace(/<title>[^<]*<\/title>/, `<title>${esc(full)} Puan Durumu ${SZN} – Fikstür ve Sonuçlar | ScoreAtlas</title>`).replace(new RegExp("https://scoreatlas\\.org/" + fn.replace(/\./g, "\\."), "g"), "https://scoreatlas.org/" + gf)
        .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(full)} Puan Durumu ${SZN} | ScoreAtlas">`);
      gh = meta(meta(gh, "description", gd), "og:description", gd);
      gh = gh.replace(/<main>[\s\S]*<\/main>/, `<main><h1>${esc(full)} puan durumu</h1><p>${esc(gd)}</p><a class="btn" href="/?lg=${(rs[0] && rs[0].lid) || g.lids[0]}&n=${encodeURIComponent(g.ln)}&hl=tr">${esc(g.ln)} canlı skorlar →</a><div class="card"><table><tr><th>#</th><th>Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>A:Y</th><th>P</th></tr>${srt.map(r => `<tr><td>${r.rank}</td><td><a href="/tr-club-${slug(r.name)}.html">${esc(r.name)}</a></td><td>${r.pl}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}:${r.ga}</td><td><b>${r.pts}</b></td></tr>`).join("")}</table></div><p>Diğer gruplar: ${others} · <a href="/${fn}">${esc(g.lfull)} tüm gruplar</a> · <a href="/tr-mac-sonuclari.html">Maç sonuçları</a></p><p class="mut upd">Güncelleme: ${TODAY}</p></main>`);
      fs.writeFileSync(gf, gh); made.push(gf); } }
  // ---- 2c) Nederland: Keuken Kampioen Divisie, Tweede en Derde Divisie (club- en competitiepagina's) ----
  const tplN = fs.readFileSync("nl-club-feyenoord.html", "utf8"), haveN = new Set(pages.filter(p => p.K.hl === "nl").flatMap(p => p.K.al));
  for (const [lid, ln, ls] of NLOW) { const L = D[lid]; if (!L || !L.rows || !L.rows.length) continue;
    if (L.rows.some(r => /Regular season/i.test(r.grp || ""))) L.rows = L.rows.filter(r => /Regular season/i.test(r.grp || ""));
    { let g = 1, prev = 0; for (const r of L.rows) { if (r.rank <= prev) g++; prev = r.rank; r.grp = /Regular season/i.test(r.grp || "") ? "" : (g > 1 || L.rows.some(x => x !== r && x.rank === r.rank) ? "Groep " + g : ""); } }
    for (const r of L.rows) { if (haveN.has(nz(r.name))) continue; const sl = slug(r.name), fn = "nl-club-" + sl + ".html", name = r.name;
      let h = tplN.replace(/Feyenoord/g, name).replace(/feyenoord/g, sl).replace(/\/nl-eredivisie\.html/g, "/nl-" + ls + ".html").replace(/Eredivisie/g, ln)
        .replace(/\/\?lg=88&n=[^"&]*&hl=nl/g, "/?lg=" + lid + "&n=" + encodeURIComponent(ln) + "&hl=nl");
      h = h.replace(/<link rel="alternate" hreflang="(tr|en|x-default)"[^>]*>/g, "").replace(/<a href="\/(tr|en)-club-[^"]*"[^>]*>[^<]*<\/a>/g, "");
      const K = { id: lid, cal: 0, hl: "nl", api: "https://api.scoreatlas.org", al: [nz(r.name)], nf: "De gegevens van deze club zijn nu niet beschikbaar. Open ScoreAtlas voor de laatste stand.", nonx: "Geen geplande wedstrijden gevonden.", nolt: "Geen uitslagen gevonden.", t: { pos: "Positie", pts: "Punten", pl: "Gespeeld", gd: "Doelsaldo", form: "Vorm", src: "Bron: API-Football" } };
      h = h.replace(/window\.__K=\{.*?\};<\/script>/, "window.__K=" + JSON.stringify(K) + ";</script>");
      h = fill(h, { ...K, ln }, L, r, name); fs.writeFileSync(fn, h); made.push(fn); haveN.add(nz(r.name)); }
    const fn = "nl-" + ls + ".html", srt = L.rows.slice().sort((a, b) => a.rank - b.rank), ld = srt[0];
    const desc = `${ln} stand ${SZN}: ${L.rows.length} clubs${Object.keys(GR0(L)).length > 1 ? " in " + Object.keys(GR0(L)).length + " groepen" : ""}. ${Object.keys(GR0(L)).length > 1 ? "" : "Koploper " + ld.name + " (" + ld.pts + " punten uit " + ld.pl + " duels)."} Programma, uitslagen en live scores op ScoreAtlas.`;
    const clubA = n => { const f = "nl-club-" + slug(n) + ".html"; return fs.existsSync(f) ? `<a href="/${f}">${esc(n)}</a>` : esc(n); };
    const GR = {}; for (const r of L.rows) (GR[r.grp || ""] = GR[r.grp || ""] || []).push(r);
    const tbl = Object.entries(GR).map(([gn, rs]) => (gn ? `<h2>${esc(ln + " " + gn.toLowerCase())}</h2>` : "") + `<div class="card"><table><tr><th>#</th><th>Club</th><th>Gs</th><th>W</th><th>G</th><th>V</th><th>DV:DT</th><th>Pnt</th></tr>${rs.slice().sort((a, b) => a.rank - b.rank).map(r => `<tr><td>${r.rank}</td><td>${clubA(r.name)}</td><td>${r.pl}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}:${r.ga}</td><td><b>${r.pts}</b></td></tr>`).join("")}</table></div>`).join("");
    let h = tplN.replace(/<title>[^<]*<\/title>/, `<title>${esc(ln)} Stand ${SZN}, Uitslagen & Live Scores | ScoreAtlas</title>`).replace(/https:\/\/scoreatlas\.org\/nl-club-feyenoord\.html/g, "https://scoreatlas.org/" + fn)
      .replace(/<link rel="alternate" hreflang="(tr|en|x-default)"[^>]*>/g, "").replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(ln)} Stand ${SZN} | ScoreAtlas">`);
    h = meta(meta(h, "description", desc), "og:description", desc).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
    h = h.replace(/<main>[\s\S]*<\/main>/, `<main><h1>${esc(ln)} · stand ${SZN}</h1><p>${esc(desc)}</p><a class="btn" href="/?lg=${lid}&n=${encodeURIComponent(ln)}&hl=nl">${esc(ln)} live volgen →</a>${Object.keys(GR).length > 1 ? "" : "<h2>Stand</h2>"}${tbl}<p class="mut upd">Bijgewerkt: ${TODAY}</p></main>`).replace(/<script>window\.__K=[\s\S]*$/, "</html>").replace(/<\/html><\/html>$/, "</html>");
    fs.writeFileSync(fn, h); made.push(fn); }
  console.log("yeni/yenilenen alt lig sayfası:", made.length);
  // ---- 2b) Lig sayfası başlıkları (sezon + canlı skor) ----
  const LT = [[/^tr-/, /^(.+?) (?:puan durumu, maç sonuçları ve canlı skorlar|Puan Durumu \d{4}\/\d\d, Maç Sonuçları ve Canlı Skor) \| ScoreAtlas$/, n => `${n} Puan Durumu ${SZN}, Maç Sonuçları ve Canlı Skor | ScoreAtlas`],
    [/^en-/, /^(.+?) (?:table, results and live scores|Table \d{4}\/\d\d, Results & Live Scores) \| ScoreAtlas$/, n => `${n} Table ${SZN}, Results & Live Scores | ScoreAtlas`],
    [/^nl-/, /^(.+?) (?:stand, uitslagen en live scores|Stand \d{4}\/\d\d, Uitslagen & Live Scores) \| ScoreAtlas$/, n => `${n} Stand ${SZN}, Uitslagen & Live Scores | ScoreAtlas`]];
  let lt = 0; for (const f of fs.readdirSync(ROOT).filter(f => /^(tr|en|nl)-.+\.html$/.test(f) && !/-club-/.test(f))) { const h = fs.readFileSync(f, "utf8"), m = /<title>([^<]*)<\/title>/.exec(h); if (!m) continue;
    const t = m[1].replace(/&amp;/g, "&"); for (const [fr, re, mk] of LT) { if (!fr.test(f)) continue; const mm = re.exec(t); if (!mm) continue; const h2 = setT(h, mk(mm[1])); if (h2 !== h) { fs.writeFileSync(f, h2); lt++; } } }
  console.log("lig başlığı:", lt);
  // ---- 2d) Statische inhoud voor Google: trainers-ranglijsten en Nederlanders in het buitenland (JS vervangt het bij bezoekers) ----
  try { const TR = await (await fetch("https://api.scoreatlas.org/trainers", { headers: { origin: "https://scoreatlas.org", "user-agent": "ScoreAtlas-seo/1.0" } })).json();
    const PG = [["nl-trainers.html", 203, "nl"], ["tr-trainers.html", 203, "tr"], ["en-trainers.html", 203, "en"], ["nl-eredivisie-trainers.html", 88, "nl"], ["en-premier-league-managers.html", 39, "en"], ["nl-premier-league-trainers.html", 39, "nl"], ["tr-eredivisie-teknik-direktorler.html", 88, "tr"], ["tr-premier-lig-teknik-direktorler.html", 39, "tr"], ["en-eredivisie-managers.html", 88, "en"]];
    const W = { nl: ["punten per wedstrijd", "duels", "sinds"], tr: ["maç başı puan", "maç", "göreve başlama"], en: ["points per game", "games", "since"] };
    for (const [fn, L, hl] of PG) { if (!fs.existsSync(fn)) continue; const o = (Array.isArray(TR) ? TR : []).find(x => x.id === L); if (!o || !o.teams) continue;
      const R = o.teams.map(t => ({ t, r: o.rows && o.rows[t.id] })).filter(z => z.r && z.r.c && z.r.p50 != null && (z.r.n50 || 0) >= 15).sort((a, b) => b.r.p50 - a.r.p50); if (R.length < 3) continue;
      const f2 = v => (+v).toFixed(2).replace(".", hl === "en" ? "." : ",");
      const st = '<ol class="seo-l">' + R.map(z => `<li><b>${esc(z.r.c)}</b> · ${esc(z.t.n)} · ${f2(z.r.p50)} ${W[hl][0]} (${z.r.n50} ${W[hl][1]}, ${z.r.w}-${z.r.d}-${z.r.l})${z.r.st && !/^9999/.test(z.r.st) ? " · " + W[hl][2] + " " + esc(z.r.st) : ""}</li>`).join("") + "</ol>";
      const h = fs.readFileSync(fn, "utf8"), h2 = h.replace(/(<div class="ls" id="ls">)[\s\S]*?(<\/div><p class="src">)/, (m, a2, b2) => a2 + st + b2);
      if (h2 !== h) { fs.writeFileSync(fn, h2); console.log("trainers statisch:", fn, R.length); } } } catch (e) { console.log("trainers statisch mislukt", e.message); }
  try { const SP = JSON.parse(fs.readFileSync("spelers.json", "utf8")), fn = "nl-nederlanders-in-het-buitenland.html";
    if (fs.existsSync(fn)) { const by = {}; for (const r of SP.nlb) (by[r[4]] = by[r[4]] || []).push(r);
      const st = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([l, rs]) => `<div class="lgh">${esc(SP.lg[l] || l)} · ${rs.length}</div><div class="card" style="padding:8px 12px"><table class="tb"><tr><th></th><th>Duels</th><th>Goals</th><th>Assists</th></tr>` + rs.sort((a, b) => b[6] - a[6] || b[7] - a[7]).map(r => `<tr><td><b>${esc(r[1])}</b><small>${esc(r[2])}</small></td><td>${r[5]}</td><td><b>${r[6]}</b></td><td>${r[7]}</td></tr>`).join("") + "</table></div>").join("");
      const h = fs.readFileSync(fn, "utf8"), h2 = h.replace(/<div id="all">[\s\S]*?<\/div>\s*<footer>/, () => `<div id="all">${st}</div>\n<footer>`); if (h2 !== h) { fs.writeFileSync(fn, h2); console.log("nlb statisch:", SP.nlb.length); } } } catch (e) { console.log("nlb statisch mislukt", e.message); }
  // ---- 3) sitemap ----
  let sm = fs.readFileSync("sitemap.xml", "utf8"); const add = made.filter(f => !sm.includes("/" + f + "<"));
  if (add.length) sm = sm.replace("</urlset>", add.map(f => `<url><loc>https://scoreatlas.org/${f}</loc><lastmod>${TODAY}</lastmod><priority>${/club/.test(f) ? "0.6" : "0.7"}</priority></url>`).join("\n") + "\n</urlset>");
  sm = sm.replace(/(<loc>https:\/\/scoreatlas\.org\/(?:tr|en|nl)-club-[^<]+<\/loc><lastmod>)\d{4}-\d{2}-\d{2}/g, "$1" + TODAY);
  for (const f of made) sm = sm.replace(new RegExp("(<loc>https://scoreatlas\\.org/" + f.replace(/\./g, "\\.") + "</loc><lastmod>)\\d{4}-\\d{2}-\\d{2}"), "$1" + TODAY);
  fs.writeFileSync("sitemap.xml", sm); console.log("sitemap +", add.length);
})();
