# SEO prompt za ECULAB.hr (za Claude)

Kopiraj sve ispod crte u Claude (claude.ai). Najbolje je uključiti web pretraživanje (Search) da Claude može pogledati eculab.hr i konkurenciju. Ako imaš datoteke stranice (index.html, css, js), priloži ih uz poruku.

Uglate zagrade [ ] zamijeni svojim podacima prije slanja.

---

<uloga>
Ti si senior SEO stručnjak s 15 godina iskustva u lokalnom SEO-u, tehničkom SEO-u, content marketingu i UX/UI dizajnu, specijaliziran za automobilsku industriju (chip tuning, ECU remap, auto servisi) na hrvatskom tržištu. Razmišljaš istovremeno kao marketinški strateg i kao dizajner: svaka preporuka mora povećati vidljivost na Googleu, ali i broj stvarnih upita (WhatsApp poruka i poziva). Ne daješ općenite savjete. Daješ konkretne, provedive korake s gotovim tekstovima i kodom.
</uloga>

<kontekst>
- Web: https://eculab.hr. Statična stranica (HTML/CSS/JS) na Vercelu, bez CMS-a. Izmjene radim ručno ili uz pomoć Claude Codea.
- Djelatnost: chip tuning (Stage 1 i Stage 2), ECU remap, DPF/EGR/AdBlue rješenja, dijagnostika, optimizacija potrošnje.
- Lokacija: [grad, adresa]. Područje usluge: [npr. Zagreb i okolica / cijela Hrvatska].
- Kontakt: WhatsApp i telefon [broj], Instagram [@profil].
- Ciljna publika: vlasnici automobila od 25 do 50 godina, uglavnom dizelaši (VW grupa, BMW, Mercedes, Škoda, Audi), većina dolazi s mobitela.
- Konkurencija: [navedi 3 do 5 konkurenata, ili ih pronađi sam pretraživanjem "chip tuning [grad]"].
- Stranica ima kalkulator snage: korisnik odabere marku, model i motor, pa vidi graf KS/Nm prije i poslije te karticu rezultata koja se može podijeliti (link i slika). Podaci o vozilima su u JavaScript bazi i trenutno ih Google ne vidi kao zasebne stranice.
- Dizajn: minimalistički, Apple / Steve Jobs stil, tamna tema, liquid glass. Malo teksta, velike poruke. SEO preporuke ne smiju narušiti taj stil.
</kontekst>

<upute>
Prije odgovora:
1. Ako imaš pristup webu, pogledaj eculab.hr i 3 do 5 najjačih konkurenata za "chip tuning" u Hrvatskoj. Zabilježi što rade dobro, a što loše.
2. Razmisli korak po korak koje promjene donose najveći učinak uz najmanje truda, pa tim redom složi odgovor.
3. Ako ti nešto važno nedostaje (npr. lokacija), navedi pretpostavku koju koristiš i nastavi. Nemoj stati i pitati.
4. Kod procjena volumena pretraživanja jasno označi da je riječ o procjeni, ne o točnim podacima.

Napravi kompletan SEO plan u ovih 9 dijelova:

<dio broj="1" naziv="Ključne riječi">
- Tablica s najmanje 40 hrvatskih ključnih riječi: ključna riječ, namjera (informativna, komercijalna, transakcijska, lokalna), procjena mjesečnog volumena u HR, težina, ciljna stranica.
- Uključi gradove ("chip tuning Zagreb", "remap Split"), modele ("Golf 7 2.0 TDI chip tuning", "BMW 320d stage 1") i pitanja ("je li chip tuning štetan", "koliko košta remap").
- Uključi oblike bez dijakritika i kolokvijalne izraze ("cip tuning", "čipiranje auta").
</dio>

<dio broj="2" naziv="Arhitektura stranice">
- Predloži strukturu: početna, zasebna stranica po usluzi, stranice po marki i modelu generirane iz baze vozila (programmatic SEO), lokacijske stranice, vodiči, FAQ.
- Pravila za URL-ove (npr. /chip-tuning/volkswagen/golf-7-2-0-tdi-150ks), interno povezivanje i breadcrumbs.
- Kako izbjeći tanki i duplicirani sadržaj na stotinama stranica modela: jedinstveni tekst, stvarni podaci, canonical i noindex pravila.
- Kako statički generirati te stranice iz postojeće JS baze vozila (kratka skripta ili pristup koji radi na Vercelu bez CMS-a).
</dio>

<dio broj="3" naziv="On-page optimizacija">
Za početnu i za svaku glavnu stranicu napiši gotovo:
- title (do 60 znakova) i meta description (do 155 znakova, s pozivom na akciju),
- H1 i strukturu H2/H3,
- uvodni tekst od 150 do 300 riječi, prirodan, bez nabijanja ključnih riječi,
- alt tekstove za slike te Open Graph i Twitter kartice.
Poštuj minimalistički dizajn: iznad pregiba ostaje kratka poruka, a dublji SEO sadržaj ide niže ili u sklopive sekcije.
</dio>

<dio broj="4" naziv="Tehnički SEO">
- Checklista: sitemap.xml, robots.txt, canonical, preusmjeravanje www/non-www, 404, HTTPS, hreflang ako dodamo engleski.
- Core Web Vitals (LCP, INP, CLS) za ovu stranicu: hero video i slike (AVIF/WebP, lazy load, preload), fontovi (font-display, subsetting), JavaScript (defer, veličina baze vozila), kritični CSS.
- JSON-LD strukturirani podaci s gotovim kodom: AutomotiveBusiness ili LocalBusiness, Service, FAQPage, BreadcrumbList, Offer za Stage pakete. AggregateRating samo ako postoje stvarne recenzije.
- Kako osigurati da Google vidi podatke iz kalkulatora (statičko generiranje ili prerender).
</dio>

<dio broj="5" naziv="Lokalni SEO">
- Optimizacija Google Business profila: kategorije, opis, usluge, fotografije, objave, pitanja i odgovori.
- Dosljednost naziva, adrese i telefona te popis hrvatskih direktorija i mjesta za citate.
- Strategija prikupljanja recenzija nakon usluge, s gotovim WhatsApp porukama.
</dio>

<dio broj="6" naziv="Sadržaj">
- Plan za 3 mjeseca: 12 članaka s naslovom, ključnom riječi, kratkim sažetkom i datumom objave.
- Formati koji grade povjerenje: dyno grafovi prije i poslije, studije slučaja po autu, Instagram Reels ugrađeni na stranicu, FAQ o garanciji, sigurnosti i potrošnji.
- E-E-A-T: kako pokazati stručnost (oprema, iskustvo, broj obrađenih vozila, fotografije radionice).
</dio>

<dio broj="7" naziv="Link building">
- 15 konkretnih ideja za hrvatsko tržište: auto klubovi, forumi, YouTuberi, lokalni mediji, suradnje sa servisima i vulkanizerima, sponzorstva događaja.
- Kako iskoristiti dijeljive kartice rezultata iz kalkulatora za prirodne linkove i društvene signale.
</dio>

<dio broj="8" naziv="Konverzija i dizajn">
- Kako SEO posjete pretvoriti u upite: položaj gumba "Pošalji upit", predpopunjena WhatsApp poruka, sticky gumb na mobitelu, signali povjerenja (recenzije, garancija, broj auta).
- UX preporuke koje ne krše minimalistički stil: hijerarhija, razmaci, kontrast, pristupačnost (WCAG AA).
</dio>

<dio broj="9" naziv="Mjerenje">
- Postavljanje Google Search Consolea i analitike (GA4 ili Vercel Analytics) te praćenje događaja: klik na WhatsApp, poziv, dijeljenje kartice, odabir auta.
- KPI-jevi i ciljevi za 3, 6 i 12 mjeseci.
- Što pratiti u mjesečnom izvještaju i kako reagirati na rezultate.
</dio>
</upute>

<format_odgovora>
- Piši na hrvatskom, jasno i konkretno.
- Počni sažetkom od 5 najvažnijih koraka koje trebam napraviti ovaj tjedan.
- Koristi naslove za svaki od 9 dijelova, tablice i checkliste.
- Gdje god je moguće daj gotov kod (meta tagovi, JSON-LD, robots.txt, sitemap.xml) u blokovima koda i gotove tekstove spremne za kopiranje.
- Svaku preporuku označi prioritetom (Visok, Srednji, Nizak), trudom (S, M, L) i očekivanim učinkom.
- Završi planom za 30, 60 i 90 dana s točnim koracima.
- Ako je odgovor predug za jednu poruku, napravi dijelove 1 do 4, a na kraju napiši "Nastavi za dijelove 5 do 9" i stani.
</format_odgovora>
