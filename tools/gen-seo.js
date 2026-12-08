// Generira statične SEO stranice /chip-tuning/... iz baze vozila (eculab/js/cars.js) i sitemap.xml.
// Pokretanje: node tools/gen-seo.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'eculab');
const OUT = path.join(ROOT, 'chip-tuning');
const SITE = 'https://eculab.hr';
const PHONE = '385919445089';
const TODAY = new Date().toISOString().slice(0, 10);

global.window = {};
require(path.join(ROOT, 'js', 'cars.js'));
const DB = window.CARDB;

const FUEL = { d: 'dizel', t: 'benzin turbo', n: 'benzin', h: 'hibrid', e: 'električni', g: 'plin' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase()
  .replace(/\+/g, '-plus').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'model';
const pct = (a, b) => Math.round((b - a) / a * 100);
const kw = e => e[11] || Math.round(e[2] * 0.7355);
const wa = t => `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`;
const cut = (s, n) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';

const POPULAR = ['Volkswagen', 'Audi', 'BMW', 'Mercedes-Benz', 'Škoda', 'Seat', 'Cupra', 'Opel', 'Ford', 'Renault', 'Peugeot', 'Citroën', 'Toyota', 'Hyundai', 'Kia', 'Volvo', 'Fiat', 'Mazda', 'Land Rover', 'Porsche'];

// slugovi bez sudara
const brands = Object.keys(DB).sort((a, b) => a.localeCompare(b, 'hr'));
const bSlug = {}, mSlug = {};
for (const b of brands) {
  bSlug[b] = slug(b); mSlug[b] = {}; const used = new Set();
  for (const m of Object.keys(DB[b])) { let s = slug(m), k = s, i = 2; while (used.has(k)) k = `${s}-${i++}`; used.add(k); mSlug[b][m] = k; }
}
const urlB = b => `/chip-tuning/${bSlug[b]}/`;
const urlM = (b, m) => `/chip-tuning/${bSlug[b]}/${mSlug[b][m]}/`;

const best = rows => rows.filter(e => e[5]).reduce((a, e) => (!a || e[5] - e[2] > a[5] - a[2]) ? e : a, null);

function page({ title, desc, canon, crumbs, body, ld = [], noindex = false }) {
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) };
  return `<!DOCTYPE html>
<html lang="hr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex,follow">\n' : ''}<link rel="canonical" href="${SITE + canon}">
<meta name="theme-color" content="#05070a">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE + canon}">
<meta property="og:image" content="${SITE}/media/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="hr_HR">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/media/icon-180.png">
<link rel="stylesheet" href="/css/seo.css">
<script type="application/ld+json">${JSON.stringify([bc, ...ld])}</script>
</head>
<body>
<nav><div class="w"><a class="logo" href="/"><img src="/logo/logo-mark.svg" alt="" width="26" height="26">ECULAB<small>.hr</small></a><a class="btn pri" href="/#kontakt">Pošalji upit</a></div></nav>
<main class="w">
<ol class="bc">${crumbs.map(([n, u], i) => i < crumbs.length - 1 ? `<li><a href="${u}">${esc(n)}</a></li>` : `<li aria-current="page">${esc(n)}</li>`).join('')}</ol>
${body}
</main>
<footer><div class="w"><a class="logo" href="/"><img src="/logo/logo-mark.svg" alt="" width="22" height="22">ECULAB<small>.hr</small></a><p>Chip tuning, Stage 1 i Stage 2, car coding. <a href="tel:+${PHONE}">+385 91 944 5089</a> · <a href="/chip-tuning/">Sve marke</a> · <a href="/vodic/">Vodiči</a> · <a href="/privatnost.html">Privatnost</a></p><p class="fine">Prikazane vrijednosti su okvirne i ovise o stanju vozila. Točan rezultat i cijenu dobivaš prije rada.</p></div></footer>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href*=\\"wa.me\\"],#goWa,a[href^=\\"tel:\\"]");if(a)va("event",{name:(a.getAttribute("href")||"").indexOf("tel:")===0?"poziv":"whatsapp_upit"})},true)</script>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>
`;
}

const service = (name, url) => ({ '@context': 'https://schema.org', '@type': 'Service', name, serviceType: 'Chip tuning', url: SITE + url, areaServed: { '@type': 'Country', name: 'Hrvatska' }, provider: { '@type': 'AutomotiveBusiness', name: 'ECULAB', url: SITE + '/', telephone: '+' + PHONE } });

function engCard(b, m, e, i) {
  const s1 = e[5] ? `<div class="st"><span>Stage 1</span><b>${e[5]} KS</b><em>+${e[5] - e[2]} KS · +${pct(e[2], e[5])}%</em>${e[6] ? `<b class="nm">${e[6]} Nm</b><em>+${e[6] - e[3]} Nm</em>` : ''}</div>` : '';
  const s2 = e[7] ? `<div class="st s2"><span>Stage 2</span><b>${e[7]} KS</b><em>+${e[7] - e[2]} KS</em>${e[8] ? `<b class="nm">${e[8]} Nm</b>` : ''}</div>` : '';
  const meta = [e[4], FUEL[e[1]], kw(e) + ' kW', e[9]].filter(Boolean).join(' · ');
  const auto = encodeURIComponent([b, m, i].join('~'));
  return `<li class="eng"><div class="eh"><h3>${esc(e[0].trim()||"Motor")} <small>${e[2]} KS</small></h3><p>${esc(meta)}${e[10] ? ' · procjena' : ''}</p></div>
<div class="sts"><div class="st s0"><span>Serijski</span><b>${e[2]} KS</b><b class="nm">${e[3]} Nm</b></div>${s1}${s2}</div>
<div class="ea"><a href="/?auto=${auto}&amp;s=1#konfigurator">Vidi graf</a><a href="${wa(`Pozdrav, zanima me chip tuning za ${[b, m, e[0].trim(), e[2] + " KS"].filter(Boolean).join(" ")}.`)}" rel="nofollow">Upit na WhatsApp</a></div></li>`;
}

const sitemap = [['/', '1.0'], ['/chip-tuning/', '0.9']];
fs.rmSync(OUT, { recursive: true, force: true });

// stranice modela
let nModels = 0;
for (const b of brands) {
  const models = Object.keys(DB[b]);
  for (const m of models) {
    const rows = DB[b][m], bb = best(rows), name = `${b} ${m}`;
    const fuels = [...new Set(rows.map(e => FUEL[e[1]]))].join(', ');
    const allEst = rows.every(e => e[10]);
    const minKs = Math.min(...rows.map(e => e[2])), maxKs = Math.max(...rows.map(e => e[2]));
    const gain = bb ? `+${bb[5] - bb[2]} KS` : '';
    const title = cut(`${name} chip tuning: Stage 1 i Stage 2 snaga | ECULAB.hr`, 70);
    const desc = cut(`Chip tuning ${name}: ${bb ? `do ${gain}${bb[6] ? ` i +${bb[6] - bb[3]} Nm` : ''} uz Stage 1. ` : ''}Pogledaj snagu i moment za ${rows.length} ${rows.length === 1 ? 'motor' : 'motora'} i pošalji upit preko WhatsAppa.`, 158);
    const intro = `U našoj bazi ${name} ima ${rows.length} ${rows.length === 1 ? 'motor' : 'motora'} (${fuels}), od ${minKs} do ${maxKs} KS.` +
      (bb ? ` Najveći dobitak uz Stage 1 ima ${esc(bb[0])} ${bb[2]} KS: s ${bb[2]} na ${bb[5]} KS (+${pct(bb[2], bb[5])}%)${bb[6] ? ` i s ${bb[3]} na ${bb[6]} Nm` : ''}.` : '') +
      ` Prije rada radimo dijagnostiku i spremamo originalni softver, a cijenu dobivaš prije nego što krenemo.`;
    const sibs = models.filter(x => x !== m).slice(0, 18);
    const body = `<header class="hd"><h1>Chip tuning ${esc(name)}</h1><p class="lead">${bb ? `Stage 1 do <strong>${gain}</strong>.` : 'Odaberi motor.'} Odaberi motor i pošalji upit.</p>
<div class="cta"><a class="btn pri" href="${wa(`Pozdrav, zanima me chip tuning za ${name}.`)}" rel="nofollow">Pošalji upit</a><a class="btn" href="/#konfigurator">Provjeri snagu</a></div></header>
<p class="intro">${intro}</p>
<h2>Motori i snaga</h2>
<ul class="engs">${rows.map((e, i) => engCard(b, m, e, i)).join('\n')}</ul>
<section class="more"><h2>Ostali ${esc(b)} modeli</h2><ul class="pills">${sibs.map(x => `<li><a href="${urlM(b, x)}">${esc(x)}</a></li>`).join('')}<li><a href="${urlB(b)}">Svi ${esc(b)} modeli →</a></li></ul></section>`;
    const dir = path.join(OUT, bSlug[b], mSlug[b][m]); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page({ title, desc, canon: urlM(b, m), noindex: allEst, crumbs: [['Početna', '/'], ['Chip tuning', '/chip-tuning/'], [b, urlB(b)], [m, urlM(b, m)]], body, ld: [service(`Chip tuning ${name}`, urlM(b, m))] }));
    if (!allEst) sitemap.push([urlM(b, m), '0.6']);
    nModels++;
  }
  // stranica marke
  const items = models.map(m => ({ m, bb: best(DB[b][m]), n: DB[b][m].length }));
  const top = items.filter(x => x.bb).sort((x, y) => (y.bb[5] - y.bb[2]) - (x.bb[5] - x.bb[2]))[0];
  const nEng = items.reduce((s, x) => s + x.n, 0);
  const body = `<header class="hd"><h1>Chip tuning ${esc(b)}</h1><p class="lead">${models.length} ${models.length === 1 ? 'model' : 'modela'}. ${nEng} motora. Odaberi svoj.</p>
<div class="cta"><a class="btn pri" href="${wa(`Pozdrav, zanima me chip tuning za ${b}.`)}" rel="nofollow">Pošalji upit</a><a class="btn" href="/#konfigurator">Provjeri snagu</a></div></header>
<p class="intro">Stage 1 i Stage 2 za ${esc(b)} vozila: okvirna snaga i moment prije i poslije za svaki motor.${top ? ` Najveći dobitak u bazi ima ${esc(b)} ${esc(top.m)} ${esc(top.bb[0])}: +${top.bb[5] - top.bb[2]} KS.` : ''} Originalni softver uvijek spremamo, a cijenu znaš prije rada.</p>
<ul class="grid">${items.map(x => `<li><a href="${urlM(b, x.m)}"><b>${esc(x.m)}</b><span>${x.n} ${x.n === 1 ? 'motor' : 'motora'}${x.bb ? ` · do +${x.bb[5] - x.bb[2]} KS` : ''}</span></a></li>`).join('')}</ul>`;
  const dir = path.join(OUT, bSlug[b]); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page({
    title: cut(`${b} chip tuning: Stage 1 i Stage 2 za sve modele | ECULAB.hr`, 70),
    desc: cut(`Chip tuning ${b}: snaga i moment prije i poslije za ${models.length} ${models.length === 1 ? 'model' : 'modela'} i ${nEng} motora. Stage 1 i Stage 2, original uvijek spremljen. Pošalji upit.`, 158),
    canon: urlB(b), crumbs: [['Početna', '/'], ['Chip tuning', '/chip-tuning/'], [b, urlB(b)]], body, ld: [service(`Chip tuning ${b}`, urlB(b))]
  }));
  sitemap.push([urlB(b), '0.8']);
}

// indeks marki
const ord = [...POPULAR.filter(b => DB[b]), ...brands.filter(b => !POPULAR.includes(b))];
fs.writeFileSync(path.join(OUT, 'index.html'), page({
  title: 'Chip tuning po marki i modelu: Stage 1 i 2 | ECULAB.hr',
  desc: `Chip tuning za ${brands.length} marki i ${nModels} modela. Odaberi auto i pogledaj snagu i moment prije i poslije Stage 1 i Stage 2. Pošalji upit preko WhatsAppa.`,
  canon: '/chip-tuning/', crumbs: [['Početna', '/'], ['Chip tuning', '/chip-tuning/']],
  body: `<header class="hd"><h1>Chip tuning.</h1><p class="lead">Odaberi marku.</p></header>
<ul class="grid">${ord.map(b => `<li><a href="${urlB(b)}"><b>${esc(b)}</b><span>${Object.keys(DB[b]).length} modela</span></a></li>`).join('')}</ul>`,
  ld: [service('Chip tuning', '/chip-tuning/')]
}));

// vodiči
const VDIR = path.join(__dirname, 'vodic'), VOUT = path.join(ROOT, 'vodic');
fs.rmSync(VOUT, { recursive: true, force: true });
const arts = fs.readdirSync(VDIR).filter(f => f.endsWith('.html')).map(f => {
  const raw = fs.readFileSync(path.join(VDIR, f), 'utf8'); const m = raw.match(/^<!--([\s\S]*?)-->\s*/);
  return { ...JSON.parse(m[1]), html: raw.slice(m[0].length) };
});
const ORDER = ['stage-1-ili-stage-2', 'koliko-kosta-chip-tuning', 'je-li-chip-tuning-stetan', 'chip-tuning-tehnicki-pregled'];
arts.sort((a, b) => (ORDER.indexOf(a.slug) + 1 || 99) - (ORDER.indexOf(b.slug) + 1 || 99));
const fmtD = d => { const [y, mo, da] = d.split('-'); return `${+da}. ${+mo}. ${y}.` };
for (const a of arts) {
  const url = `/vodic/${a.slug}/`;
  const words = a.html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const rel = arts.filter(x => x !== a).map(x => `<li><a href="/vodic/${x.slug}/"><b>${esc(x.title)}</b><span>${esc(x.lead)}</span></a></li>`).join('');
  const body = `<article class="art"><header class="hd"><h1>${esc(a.title)}</h1><p class="lead">${esc(a.lead)}</p><p class="meta">ECULAB · ${fmtD(a.date)} · ${Math.max(1, Math.round(words / 200))} min čitanja</p></header>
<div class="prose">${a.html}</div>
<aside class="box"><h2>Vidi što tvoj auto može.</h2><p>Odaberi auto i pogledaj okvirni dobitak snage i momenta. Cijenu dobivaš prije rada.</p><div class="cta"><a class="btn pri" href="/#konfigurator">Provjeri snagu</a><a class="btn" href="${wa('Pozdrav, imam pitanje o chip tuningu.')}" rel="nofollow">Pitaj na WhatsApp</a></div></aside>
<section class="more"><h2>Još vodiča</h2><ul class="grid">${rel}</ul></section></article>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.desc, datePublished: a.date, dateModified: a.date, inLanguage: 'hr', mainEntityOfPage: SITE + url, image: SITE + '/media/og.jpg', author: { '@type': 'Organization', name: 'ECULAB', url: SITE + '/' }, publisher: { '@type': 'Organization', name: 'ECULAB', logo: { '@type': 'ImageObject', url: SITE + '/logo/logo-mark.png' } } };
  const dir = path.join(VOUT, a.slug); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page({ title: a.seo, desc: a.desc, canon: url, crumbs: [['Početna', '/'], ['Vodiči', '/vodic/'], [a.title, url]], body, ld: [ld] }));
  sitemap.push([url, '0.7']);
}
fs.writeFileSync(path.join(VOUT, 'index.html'), page({
  title: 'Vodiči o chip tuningu: Stage 1, cijena, tehnički | ECULAB.hr',
  desc: 'Jasni vodiči o chip tuningu: razlika Stage 1 i Stage 2, koliko košta, je li štetno za motor i kako proći tehnički pregled.',
  canon: '/vodic/', crumbs: [['Početna', '/'], ['Vodiči', '/vodic/']],
  body: `<header class="hd"><h1>Vodiči.</h1><p class="lead">Sve što trebaš znati prije chip tuninga.</p></header><ul class="grid big">${arts.map(x => `<li><a href="/vodic/${x.slug}/"><b>${esc(x.title)}</b><span>${esc(x.lead)}</span></a></li>`).join('')}</ul>`
}));
sitemap.splice(2, 0, ['/vodic/', '0.8']);

// sitemap
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...sitemap, ['/privatnost.html', '0.2']].map(([u, p]) => `  <url><loc>${SITE + u}</loc><lastmod>${TODAY}</lastmod><priority>${p}</priority></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);

// linkovi marki za početnu (umeće se između oznaka)
const idx = path.join(ROOT, 'index.html');
const h = fs.readFileSync(idx, 'utf8');
const links = POPULAR.filter(b => DB[b]).slice(0, 12).map(b => `<li><a href="${urlB(b)}">${esc(b)}</a></li>`).join('') + '<li><a href="/chip-tuning/">Sve marke →</a></li>';
if (h.includes('<!--brands-->')) fs.writeFileSync(idx, h.replace(/<!--brands-->[\s\S]*?<!--\/brands-->/, `<!--brands--><ul class="pills">${links}</ul><!--/brands-->`));

console.log(`marke: ${brands.length}, modeli: ${nModels}, sitemap: ${sitemap.length + 1}`);
