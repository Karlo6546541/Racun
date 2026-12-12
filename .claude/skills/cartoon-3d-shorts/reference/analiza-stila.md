# Analiza stila: 6 referentnih shortsova (@ricksclips3000)

Izmjereno iz 6 dostavljenih videa (ffprobe, detekcija scena, kadrovi po 1 s i 6 po s, spektrogram, EBU R128).

## Tehnički format
| Parametar | Vrijednost |
|---|---|
| Rezolucija | 720×1280 (9:16), H.264 |
| FPS | 30 |
| Trajanje | 59–67 s (cilj ≈ 60 s) |
| Zvuk | AAC 44,1 kHz stereo |
| Glasnoća | −14,0 LUFS (jedan −15,5), raspon glasnoće (LRA) 1,5–2,5 LU, jako komprimirano |
| Tišina | nema nijedne pauze ispod −35 dB duže od 0,25 s: glazba ispod naracije nikad ne staje |

## Vizualni stil
- **Svijet je 3D** (izgleda kao Three.js / game engine): stilizirani "dioramski" svijet, čunjaste i oble forme, PBR materijali, meke sjene, magla u daljini, bloom na svjetlima i suncu, blaga dubinska oštrina (pozadina mutna u krupnim planovima), zasićene boje, topla vinjeta.
- **Likovi su 2D** ravni crteži u 3D prostoru (uvijek okrenuti kameri): ogromna bijela okrugla glava s debelim crnim obrubom, mali obojeni torzo u obliku zrna graha, crne štapićaste ruke i noge, minimalistično lice (točke za oči, crtica za obrve, jedna linija za usta). Kapa ili kosa određuje ulogu (vojnik, policajac, šerif, astronaut...). Bacaju sjenu na tlo.
- **Izrazi lica** se mijenjaju na udarnim riječima: zadovoljan, šokiran (okrugle oči + "O" usta), ljut (crvenilo + nakošene obrve), kapljica znoja, podsmijeh.
- **Svjetlo**: najčešće zlatni sat (nisko toplo sunce, plavo nebo s velikim bijelim oblacima), uz to sunčan dan, noć s mjesečinom (plavo), svemir (crno + zvijezde) i unutarnji prostori s toplim svjetiljkama.
- **Tekst u svijetu**: natpisi, ploče i ekrani unutar 3D scene ("DAYS SINCE LAST CRASH", "NO FLUSHING TONIGHT", "OFF COURSE"), podebljani sans-serif.

## Kamera (najvažnije)
- **Gotovo jedan neprekinuti kadar**: detektor scena našao je samo 1–7 tvrdih rezova u 60 s. Prijelazi između "scena" su **preleti kamere** kroz isti svijet.
- **Kamera nikad ne miruje**: između brzih pokreta stalno lagano klizi naprijed ili postrance (drift).
- Tipični pokreti:
  1. **Brzi push-in / fly-in** iz zraka prema liku ili objektu (ease-out, 0,8–1,5 s).
  2. **Whip/fly-through prijelaz** (0,3–0,6 s, ease inOutQuint/Expo) uz motion blur i zvuk "whoosh".
  3. **Follow-cam**: kamera prati objekt u letu (metak, auto, raketa) tik uz njega.
  4. **Orbit / crane up** oko glavnog objekta (stablo, toranj) za otkrivanje.
  5. **Ekstremni krupni plan** detalja (kora, volan, oko snajperista), pa naglo izvlačenje u širi plan.
  6. **Presjek / cutaway**: kamera prolazi kroz tlo ili zid i otkriva unutrašnjost (bunker, oklopljeno stablo).
  7. **Potresanje** na udarcima (0,3–0,6 s, opada).
  8. Rijetki **dissolve** (≈0,4 s) između dva udaljena mjesta.
- Prosječno nova "slika" (pokret ili kut) svakih **1,5–3 s**, sinkronizirano s rečenicama naracije.

## Titlovi
- **1–2 riječi** odjednom (kratke riječi se spajaju: "a tree", "the city"), bez animacije ulaska.
- Bijeli, vrlo podebljani sans-serif (Montserrat Black / Arial Black), tanki crni obrub + mekana sjena.
- Mala veličina: visina ≈ 5,5 % širine kadra, **centrirano na ≈ 70 % visine**.
- Mala slova kakva su u tekstu, interpunkcija ostaje ("trench.", "sunrise,").

## Naracija i tempo
- Jedan muški pripovjedač, ozbiljan dokumentarni ton, sadašnje vrijeme.
- **≈ 190–200 riječi u minuti** (izmjereno: 13 riječi u 4 s), dakle oko 180–200 riječi po shortu.
- Struktura: **udica u prvoj rečenici** (apsurdna tvrdnja), zatim zaplet ("So...", "Then one night..."), eskalacija s 3–4 preokreta i završni obrat ili pointa. Svaka rečenica = jedna nova slika.

## Zvuk
- **Glazbena podloga** cijelo vrijeme (tonalne linije 1,7–3,5 kHz na spektrogramu: lagana, znatiželjna, pizzicato/plucks), utišana ispod glasa.
- **Gusti SFX sloj**: whoosh na gotovo svakom pokretu kamere, udarci (dubok udar + krhotine), pucnji, eksplozije, pop i boing za pojavljivanje, ding i blagajna za gegove, škripa guma.
- Završni master: kompresija + limiter, −14 LUFS, true peak oko −1 dB.
