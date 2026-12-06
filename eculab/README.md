# ECULAB.hr – web stranica

Statična web stranica (HTML, CSS, JS), bez servera i bez baze na poslužitelju. Radi na bilo kojem hostingu.

## Sadržaj

| Datoteka | Što je |
|---|---|
| `index.html` | Glavna stranica: hero video, konfigurator snage, usluge (turbo kartice), proces, pitanja, kontakt |
| `css/style.css` | Cijeli dizajn (liquid glass, animacije, mobilna verzija) |
| `css/fonts.css`, `fonts/` | Fontovi (Unbounded, Space Grotesk, JetBrains Mono), lokalno, bez Googlea |
| `js/app.js` | Sva funkcionalnost: pretraga, izbornici, graf, upit, WhatsApp, animacije |
| `js/cars.js` | Baza vozila: 69 marki, 27 864 motora (serijski KS/kW/Nm, Stage 1, Stage 2, ECU) |
| `media/` | Hero video i slika, ikona |
| `privatnost.html`, `404.html` | Stranica privatnosti i stranica "nije pronađeno" |
| `robots.txt`, `sitemap.xml` | Za tražilice |
| `netlify.toml`, `.htaccess` | Postavke za Netlify ili Apache (cPanel) hosting |

## Kontakt podaci

Na vrhu `js/app.js`:

```js
const CONTACT={phone:'385919445089',email:''};
```

- `phone`: broj bez `+` i razmaka, koristi se za WhatsApp i "Nazovi".
- `email`: upiši e-mail adresu pa će gumb "E-mail" otvarati poruku s upitom.

U `index.html` su još oznake `[VAŠ E-MAIL]` i `[POTVRDITI]` (trajanje, cijena, rok odgovora) koje treba zamijeniti pravim tekstom.

## Objava

- **Netlify:** povuci cijelu mapu `eculab` na app.netlify.com/drop, zatim spoji domenu eculab.hr.
- **cPanel / klasični hosting:** prenesi sadržaj mape `eculab` u `public_html`.
- **GitHub Pages / Vercel / Cloudflare Pages:** objavi mapu `eculab` kao statičnu stranicu (bez build koraka).

Lokalno pregledavanje: pokreni bilo koji statični server u mapi (npr. `python3 -m http.server`) i otvori http://localhost:8000. Otvaranje `index.html` dvoklikom također radi, ali neki preglednici tada blokiraju predučitavanje fonta.

## Baza vozila

Vrijednosti su okvirne. Redovi kod kojih Stage 1 nije bio vjerodostojan prikazuju procjenu po pravilima i oznaku "nemamo pouzdan podatak". Format retka u `js/cars.js`:

```
[motor, gorivo (d/t/n/h/e/g), KS, Nm, godišta, S1 KS, S1 Nm, S2 KS, S2 Nm, ECU, procjena (1/0), kW]
```
