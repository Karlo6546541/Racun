# SEO plan za ECULAB.hr

Datum: 7. 12. 2026.

Volumeni pretraživanja u ovom dokumentu su procjene. Nisu točni podaci iz alata kao što su Google Keyword Planner ili Ahrefs, pa ih prije odluka provjeri u Keyword Planneru.

Pretpostavke (jer nedostaju podaci):
- Adresa radionice nije poznata, pa ciljamo cijelu Hrvatsku i najveće gradove.
- Kad upišeš stvarnu adresu, lokalne korake (Google Business profil, LocalBusiness podaci) treba dovršiti s njom.

## Već napravljeno na stranici (commit d6b38ec)

| Što | Detalj |
|---|---|
| 3.168 novih stranica | `/chip-tuning/` (sve marke), 69 stranica marki, 3.098 stranica modela. Svaka stranica modela ima sve motore sa serijskom snagom, Stage 1 i Stage 2, link "Vidi graf" koji otvara kalkulator s tim motorom i gumb za WhatsApp upit s nazivom auta. |
| Jedinstveni tekst po stranici | Uvod se generira iz stvarnih podataka: broj motora, vrste goriva, raspon snage i najveći dobitak. Svaka stranica ima svoj title, opis, canonical i H1. |
| Strukturirani podaci | Na svakoj novoj stranici BreadcrumbList i Service. Na početnoj FAQPage sa 6 pitanja, uz postojeći AutomotiveBusiness. |
| Sitemap | `sitemap.xml` sa 3.162 URL-a. Stranice modela koje imaju samo procijenjene podatke (8 modela) imaju `noindex` i nisu u sitemapu. |
| Početna | Kraći title (do 60 znakova). Nova sekcija "Chip tuning po marki." s 20 popularnih marki i linkom "Sve marke", što je interno povezivanje. Pitanja su sad vidljiva. Skripte se učitavaju s `defer`. |
| Brzina | `vercel.json` s cache zaglavljima za fontove, medije, CSS i JS. `netlify.toml` na Vercelu nije imao učinka. Nove stranice ne učitavaju bazu vozila od 1,8 MB ni JavaScript. |
| Brzina početne (drugi krug) | Baza vozila (1,8 MB) i aplikacija učitavaju se tek nakon prikaza stranice ili prvog dodira, a hero video tek nakon učitavanja (ne učitava se uz uštedu podataka ni uz smanjeno kretanje). Uklonjen je nepotreban preload fonta, a hero slika ima prioritet. |
| Ključna riječ uz H1 | Mali nadnaslov "Chip tuning · Stage 1 · Stage 2" iznad "Tvoj auto. Jači." |
| Slika za dijeljenje | `media/og.jpg` 1200×630 s logom i porukom, na svim stranicama. |
| Baza vozila | Ispravljeno 21 krivo gorivo (GTD je dizel, TSI benzin) i 30 naziva s decimalnim zarezom. |
| Adrese | www.eculab.hr → eculab.hr (308) je postavljeno. Adrese bez kose crte na kraju preusmjeravaju se na adresu s njom. |
| Generator | `tools/gen-seo.js`: nakon svake promjene baze vozila pokreni `node tools/gen-seo.js` i commitaj. |

## 5 koraka za ovaj tjedan

1. **Google Search Console** (Visok, S): dodaj eculab.hr kao Domain property. DNS TXT zapis upisuješ na Vercelu. Zatim pošalji `https://eculab.hr/sitemap.xml`.
2. **Google Business profil** (Visok, M): kategorija "Servis za podešavanje automobila" ili "Auto servis", područje usluge, broj i link na stranicu, te 10 ili više fotografija radionice, opreme i dyno grafova.
3. **Adresa i grad na stranici** (Visok, S): pošalji mi adresu pa je dodam u footer, kontakt i JSON-LD (`address`, `geo`, `openingHours`).
4. **Prvih 10 recenzija** (Visok, S): pošalji WhatsApp predložak iz dijela 5 svim dosadašnjim klijentima.
5. **Vercel Web Analytics** (Srednji, S): uključi ga u Vercel postavkama projekta (Analytics), za praćenje posjeta i klikova na WhatsApp.

## 1. Ključne riječi

Volumen je procjena mjesečnih pretraga u Hrvatskoj. Težina: N je niska, S srednja, V visoka.

| Ključna riječ | Namjera | Vol. (proc.) | Težina | Ciljna stranica |
|---|---|---|---|---|
| chip tuning | komercijalna | 1.000–2.000 | V | / |
| chiptuning | komercijalna | 300–600 | S | / |
| cip tuning / čip tuning | komercijalna | 200–500 | S | / |
| čipiranje auta | komercijalna | 100–300 | N | / |
| chip tuning cijena | transakcijska | 200–400 | S | / (FAQ) |
| stage 1 | komercijalna | 300–700 | S | / |
| stage 2 | komercijalna | 150–300 | S | / |
| remap / ecu remap | komercijalna | 100–250 | N | / |
| chip tuning zagreb | lokalna | 200–400 | V | / (lokacija) |
| chip tuning split | lokalna | 70–150 | S | lokacijska stranica |
| chip tuning rijeka | lokalna | 50–120 | S | lokacijska stranica |
| chip tuning osijek | lokalna | 50–100 | N | lokacijska stranica |
| chip tuning zadar | lokalna | 30–80 | N | lokacijska stranica |
| chip tuning varaždin | lokalna | 30–70 | N | lokacijska stranica |
| golf 7 chip tuning | komercijalna | 50–150 | N | /chip-tuning/volkswagen/golf-7/ |
| golf 7 2.0 tdi stage 1 | komercijalna | 30–80 | N | /chip-tuning/volkswagen/golf-7/ |
| golf 6 chip tuning | komercijalna | 30–80 | N | /chip-tuning/volkswagen/golf-6/ |
| passat b8 chip tuning | komercijalna | 20–60 | N | /chip-tuning/volkswagen/… |
| octavia 2.0 tdi chip tuning | komercijalna | 30–80 | N | /chip-tuning/skoda/… |
| superb chip tuning | komercijalna | 20–50 | N | /chip-tuning/skoda/… |
| bmw 320d stage 1 | komercijalna | 30–80 | N | /chip-tuning/bmw/… |
| bmw 520d chip tuning | komercijalna | 20–60 | N | /chip-tuning/bmw/… |
| audi a4 2.0 tdi chip tuning | komercijalna | 20–60 | N | /chip-tuning/audi/… |
| audi a6 3.0 tdi chip tuning | komercijalna | 20–50 | N | /chip-tuning/audi/… |
| mercedes c220 chip tuning | komercijalna | 20–50 | N | /chip-tuning/mercedes-benz/… |
| 1.6 tdi chip tuning | komercijalna | 30–80 | N | stranice modela |
| 1.9 tdi chip tuning | komercijalna | 50–120 | N | stranice modela |
| 2.0 tdi chip tuning | komercijalna | 50–150 | S | stranice modela |
| tcu tuning / dsg tuning | komercijalna | 30–80 | N | / (usluge) |
| car coding | komercijalna | 50–100 | N | / (usluge) |
| kafas aktivacija | komercijalna | 10–40 | N | / (usluge) |
| je li chip tuning štetan | informativna | 50–150 | N | vodič |
| koliko košta chip tuning | informativna | 100–200 | N | vodič + FAQ |
| chip tuning potrošnja | informativna | 50–100 | N | vodič |
| chip tuning jamstvo / garancija | informativna | 30–80 | N | vodič |
| chip tuning tehnički pregled | informativna | 30–80 | N | vodič |
| stage 1 vs stage 2 | informativna | 50–100 | N | vodič |
| što je stage 1 | informativna | 50–100 | N | vodič |
| chip tuning dizel | komercijalna | 50–150 | S | / |
| povećanje snage motora | informativna | 50–150 | S | vodič |
| chip tuning iskustva | informativna | 50–100 | N | recenzije / vodič |
| chip tuning forum | informativna | 30–60 | N | (link building) |

Najveći potencijal je "long tail": model + motor + chip tuning. Upravo to pokrivaju nove 3.098 stranice modela.

## 2. Arhitektura

```
/                                  početna (kalkulator, usluge, marke, FAQ, kontakt)
/chip-tuning/                      sve marke
/chip-tuning/{marka}/              modeli marke
/chip-tuning/{marka}/{model}/      motori, Stage 1 i 2, upit       (napravljeno)
/chip-tuning-{grad}/               lokacijske stranice              (kad znamo adresu)
/vodic/{tema}/                     članci                           (dio 6)
/privatnost.html
```

- Interno povezivanje: početna → marke → modeli, model → ostali modeli iste marke, a breadcrumbs na svakoj stranici. "Vidi graf" vodi natrag u kalkulator.
- Duplikati i tanki sadržaj:
  - Svaka stranica modela ima stvarne brojke i vlastiti uvod.
  - Nazivi modela iz baze ponekad se preklapaju (npr. "Golf" i "Golf 7"). Dugoročno je bolje spojiti duplikate u bazi i postaviti 301 preusmjeravanje.
  - Stranice samo s procjenama imaju `noindex`.
- Sljedeći korak (Srednji, M): ručno dopuniti 30 najtraženijih modela (Golf 6/7/8, Passat, Octavia, Superb, BMW 3/5, Audi A3/A4/A6, C-klasa) s 2–3 rečenice iskustva, fotografijom i dyno grafom. To jako diže E-E-A-T.

## 3. On-page

Početna (napravljeno, može se dodatno doraditi):
- Title: `Chip tuning Stage 1 i Stage 2 – provjeri snagu | ECULAB.hr`
- Description: postojeći (do 155 znakova, s pozivom na akciju).
- H1 "Tvoj auto. Jači." je dobar za brend, ali Google ne vidi ključnu riječ. Prijedlog bez narušavanja stila:
  ```html
  <h1 class="rise">Tvoj auto.<br><em>Jači.</em><span class="sr">Chip tuning Stage 1 i Stage 2</span></h1>
  ```
  `sr` je klasa za tekst vidljiv samo čitačima ekrana, a postoji već u CSS-u. Bolja opcija (Visok, S) je mali nadnaslov iznad H1: `Chip tuning · Stage 1 · Stage 2`, sitnim slovima.
- Alt tekst: `media/hero.jpg` je dekorativan (alt=""), što je u redu. Fotografije radionice, kad ih dodaš, trebaju opisni alt, npr. "Dyno mjerenje Golf 7 2.0 TDI nakon Stage 1".
- OG slika: napravi zasebnu sliku 1200×630 s logom i porukom "Tvoj auto. Jači." (Srednji, S).

Stranice modela (napravljeno, format):
- Title: `{Marka} {Model} chip tuning: Stage 1 i Stage 2 snaga | ECULAB.hr`
- Description: `Chip tuning {Marka} {Model}: do +X KS i +Y Nm uz Stage 1. Pogledaj snagu i moment za N motora i pošalji upit preko WhatsAppa.`
- H1 `Chip tuning {Marka} {Model}`, H2 "Motori i snaga", H3 po motoru, H2 "Ostali modeli".

## 4. Tehnički SEO

| Stavka | Stanje | Prioritet |
|---|---|---|
| sitemap.xml | napravljeno, 3.162 URL-a | nema |
| robots.txt | u redu, upućuje na sitemap | nema |
| canonical | na svim stranicama | nema |
| HTTPS | Vercel | nema |
| www → bez www | postavljeno (308) | nema |
| 404 | postoji `404.html` | nema |
| hreflang | nije potreban dok nema engleske verzije | Nizak |
| Baza vozila 1,8 MB na početnoj | riješeno: učitava se nakon prikaza stranice | nema |
| Hero video | riješeno: učitava se nakon stranice | nema |
| Fontovi | lokalni woff2 s preloadom | nema |

Konkretno za brzinu:
1. **Baza vozila:** učitavati je tek kad korisnik dođe do kalkulatora ili dotakne pretragu (dinamički `import`, ili `IntersectionObserver` nad `#konfigurator`). Druga opcija je podijeliti `cars.js` po markama (69 datoteka) i učitavati samo odabranu marku. To će najviše popraviti INP i vrijeme učitavanja na mobitelu.
2. **Video:** `preload="metadata"` i učitavanje videa tek nakon `load` eventa. Postojeća slika `hero.jpg` ostaje LCP element; pretvoriti je u AVIF ili WebP.
3. **CLS:** slike imaju širinu i visinu, što je u redu.

JSON-LD za početnu, kad dobijemo adresu:
```json
{
  "@context": "https://schema.org",
  "@type": "AutomotiveBusiness",
  "name": "ECULAB",
  "url": "https://eculab.hr/",
  "logo": "https://eculab.hr/logo/logo-mark.png",
  "image": "https://eculab.hr/media/hero.jpg",
  "telephone": "+385919445089",
  "address": { "@type": "PostalAddress", "streetAddress": "[ulica i broj]", "addressLocality": "[grad]", "postalCode": "[broj]", "addressCountry": "HR" },
  "geo": { "@type": "GeoCoordinates", "latitude": 0, "longitude": 0 },
  "openingHoursSpecification": [{ "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday"], "opens": "08:00", "closes": "17:00" }],
  "areaServed": { "@type": "Country", "name": "Hrvatska" },
  "sameAs": ["https://www.instagram.com/eculab.hr/"],
  "hasOfferCatalog": { "@type": "OfferCatalog", "name": "Usluge", "itemListElement": [
    { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Chip tuning Stage 1" } },
    { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Chip tuning Stage 2" } },
    { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "TCU / DSG tuning" } },
    { "@type": "Offer", "itemOffered": { "@type": "Service", "name": "Car coding" } }
  ]}
}
```
`AggregateRating` dodaj tek kad imaš stvarne recenzije na stranici.

## 5. Lokalni SEO

Google Business profil (Visok, M):
- Primarna kategorija: "Auto servis" ili "Servis za podešavanje automobila", ovisno što Google ponudi. Sekundarne: "Auto elektrika", "Dijagnostika vozila".
- Usluge, svaka s kratkim opisom: Stage 1, Stage 2, TCU/DSG, car coding, KAFAS, dijagnostika.
- Opis (750 znakova): tko ste, koje marke, original uvijek spremljen, cijena prije rada, link na kalkulator.
- Svaki tjedan jedna objava: auto prije i poslije, s brojkama i fotografijom.
- Pitanja i odgovori: sami postavite i odgovorite na 5 pitanja iz FAQ-a.

NAP (naziv, adresa, telefon) mora biti identičan svugdje, npr. `ECULAB · [adresa] · +385 91 944 5089`.

Gdje se još upisati:
- Njuškalo (oglas za uslugu), Index oglasi, Pauza.hr ili sličnim imenicima, Bing Places, Apple Business Connect.
- Facebook stranica, Instagram bio s linkom.
- Hrvatski auto forumi (potpis s linkom gdje je dopušteno).

WhatsApp poruka za recenziju (pošalji 1 do 3 dana nakon usluge):
> Bok [ime]! Hvala što si nam povjerio [auto]. Kako se vozi? 🙂 Ako si zadovoljan, puno bi nam značila kratka recenzija na Googleu, treba manje od minute: [link na recenziju]. Hvala! ECULAB

Podsjetnik nakon 7 dana, samo ako nema recenzije:
> Bok [ime], samo podsjetnik ako stigneš: [link]. Ako nešto nije kako treba, javi nam izravno pa ćemo riješiti.

## 6. Sadržaj (12 članaka u 3 mjeseca)

Datumi su prijedlog. Format svakog članka: 600–1.200 riječi, H2 po pitanju, na kraju link na kalkulator i WhatsApp. URL: `/vodic/{slug}/`.

| Datum | Naslov | Ključna riječ |
|---|---|---|
| 15. 12. | Što je chip tuning i kako radi | chip tuning |
| 22. 12. | Stage 1 ili Stage 2: koja je razlika | stage 1 vs stage 2 |
| 5. 1. | Koliko košta chip tuning u Hrvatskoj | koliko košta chip tuning |
| 12. 1. | Je li chip tuning štetan za motor | je li chip tuning štetan |
| 19. 1. | Chip tuning i potrošnja goriva: što kažu brojke | chip tuning potrošnja |
| 26. 1. | Chip tuning i tehnički pregled | chip tuning tehnički pregled |
| 2. 2. | Golf 7 2.0 TDI Stage 1: dyno prije i poslije | golf 7 2.0 tdi stage 1 |
| 9. 2. | BMW 320d: koliko se može dobiti | bmw 320d stage 1 |
| 16. 2. | DSG / TCU tuning: brže mijenjanje, manje kašnjenja | dsg tuning |
| 23. 2. | Car coding: 10 skrivenih funkcija na VW i Audiju | car coding |
| 2. 3. | Chip tuning i jamstvo: što trebaš znati | chip tuning jamstvo |
| 9. 3. | Octavia 2.0 TDI: Stage 1 iskustvo klijenta | octavia chip tuning |

Formati koji grade povjerenje:
- Stvarni dyno grafovi, a ne samo tablice.
- Kratki Reels s ugrađenim videom na stranicu.
- "Studija slučaja" po autu: problem, rješenje, brojke i citat klijenta.

E-E-A-T:
- Stranica ili sekcija "O nama": tko radi, koliko godina, koji alati (npr. Autotuner, KESS, dyno), broj obrađenih vozila i fotografije radionice.
- Ime autora na člancima.

## 7. Link building (15 ideja)

1. Profil na Google Business, Bing Places i Apple Business Connect.
2. Hrvatski auto forumi (npr. VW, BMW i Audi klubovi): korisni odgovori uz link u potpisu.
3. Auto klubovi i okupljanja: sponzorstvo ili besplatno dyno mjerenje u zamjenu za link.
4. Hrvatski auto YouTuberi i TikTokeri: besplatni Stage 1 za video recenziju.
5. Lokalni portali i mediji: priča "Mladi tuner iz [grad]".
6. Suradnja s autoservisima koji ne rade tuning: oni šalju klijente, a vi njima linkate kao partneri.
7. Vulkanizeri i autopraonice: partnerski popust i link.
8. Auto škole ili tečajevi sigurne vožnje: sadržaj o sigurnosti.
9. Kartice iz kalkulatora: već postoji dijeljenje s linkom. Dodaj na sliku `eculab.hr`, što je već u kartici, i potakni klijente da je objave.
10. Instagram: link na stranicu modela u svakoj objavi auta, npr. eculab.hr/chip-tuning/volkswagen/golf-7/.
11. Wikipedija ili Wikimedia: fotografije dyno grafova pod slobodnom licencom (s atribucijom).
12. Gostujući članak na hrvatskim auto blogovima.
13. Natjecanja ili utrke (drift, drag): sponzorstvo.
14. Imenici dobavljača alata (Autotuner ima popis ovlaštenih dilera, ako ste dio programa).
15. Recenzije i spominjanja na Facebook grupama za modele.

## 8. Konverzija i dizajn

| Prijedlog | Prioritet | Trud |
|---|---|---|
| Sticky gumb "Pošalji upit" na mobitelu već postoji. Pazi da ne prekriva sadržaj na stranicama modela (nove stranice ga nemaju, imaju gumb na vrhu i uz svaki motor). | nema | nema |
| Signali povjerenja ispod kalkulatora: "Original uvijek spremljen · Cijena prije rada · X auta obrađeno", u jednom retku. | Visok | S |
| Recenzije: 3 citata klijenata s autom i brojkama, nakon što ih skupiš. | Visok | S |
| Fotografija radionice ili vlasnika: ljudi vjeruju licu. | Srednji | S |
| WhatsApp poruka već je predpopunjena s autom. Tako ostaje. | nema | nema |
| Kontrast: siva boja `#9aa6b6` na `#05070a` je oko 7:1, što prolazi WCAG AA. | nema | nema |

## 9. Mjerenje

- **Google Search Console:** prikazi, klikovi, prosječna pozicija i indeksirane stranice. Prvi mjesec prati koliko je stranica modela indeksirano.
- **Vercel Web Analytics:** posjeti, izvori prometa i najposjećenije stranice. Za praćenje događaja može se dodati praćenje klika na WhatsApp, klika na poziv, dijeljenja kartice i odabira auta. Javi pa to dodam.
- **Ciljevi** (procjena):

| | 3 mjeseca | 6 mjeseci | 12 mjeseci |
|---|---|---|---|
| Indeksirane stranice | 1.000+ | 2.500+ | 3.000+ |
| Organski posjeti mjesečno | 300–800 | 1.000–2.500 | 3.000+ |
| WhatsApp i telefonski upiti mjesečno | 10–20 | 25–50 | 60+ |
| Google recenzije | 10 | 25 | 50 |

- **Mjesečni izvještaj:**
  - Top 20 upita i stranica.
  - Stranice s mnogo prikaza i niskim CTR-om: popravi im title i opis.
  - Novi modeli koji dobivaju promet: dopuni ih ručnim tekstom.

## Plan 30, 60 i 90 dana

**0–30 dana**
- Search Console, sitemap, Google Business profil, adresa na stranici i u JSON-LD-u.
- Prvih 10 recenzija.
- Lazy učitavanje baze vozila i optimizacija videa.
- Prva 4 članka.

**30–60 dana**
- Ručno dopuniti 30 najtraženijih modela (tekst, fotografija, dyno).
- Lokacijske stranice za 4 do 6 gradova, ali samo ako stvarno pokrivate te gradove.
- 4 članka, 5 linkova (forumi, partneri, imenici).
- Praćenje događaja.

**60–90 dana**
- 4 članka.
- Suradnja s 1 do 2 YouTubera.
- Analiza Search Consolea: doraditi title i opis stranicama s niskim CTR-om.
- Spojiti duplicirane modele u bazi i postaviti 301 preusmjeravanja.
- Cilj: 25 recenzija.
