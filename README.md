# Hoppa hage

Den svenska leken hoppa hage för barn 4–7 år: Kotten säger ett tal (”hoppa till trean”), barnet
trycker på rutan och Kotten hoppar dit med en båge. Sex rundor — de två sista med två tal i samma
mening — sedan fest där hela hagen får hoppas fritt.

Live: https://hoppahage.shipholm.dev/

## Filer

- `index.html` — canvas, manifest, Lgr22-märke
- `app.js` — hela spelet (layout, hage, ritning, ljud, testkrok)
- `kotten.js` — maskoten (från `verktyg/kotten/`)
- `sma-ljud.js` — tyst pet när ett tryck annars är stumt
- `ljud/` — röst från Shipholm (`roster.txt` → `rost.py`), `lines.js`, `rosten.js`
- `larare.html` — målgrupp, lärandemål, Lgr22, spelguide

## Så fungerar det

- Hagen ritas som den klassiska svenska ”stegen med måne”: 1, 2, 3 på rad, 4 och 5 bredvid
  varandra, 6, 7 och 8, 9 och en cirkel som nummer 10.
- Varje runda har en mening: ”Hoppa till trean”. Barnet trycker rutan med siffran och Kotten
  hoppar dit. Rätt svar ger pling, ett vänligt ”Precis!” och en stjärna när rundan är klar.
- Fel ruta vickar, säger ”Inte den. Leta vidare.” och meningen sägs om; efter två försök lyser rätt
  ruta med en gul puls. Ingen förlust, inga poäng som dras.
- Högtalarknappen uppe till vänster upprepar meningen hur ofta som helst.
- Runda 5 och 6 har två tal i samma mening (arbetsminne). Väntar barnet länge säger Kotten
  ”Och sedan?” och till slut talet igen.
- Sex stjärnor → fest med konfetti och fri lek: tryck vilken ruta som helst och Kotten hoppar dit
  och säger talets namn.

## Testkrok

`window.__hh` med `state()`, `start()`, `tap(n)`, `tick(n)`, `fest()`, `layout()`, `rects()`.
`tick(n)` stegar simuleringen deterministiskt (0,033 s per steg), vilket behövs eftersom
`requestAnimationFrame` stryps i en bakgrundsflik.

## AI

Texten, röstens meningar och spelets uppbyggnad skrevs med AI när spelet byggdes och ligger
färdiga i appen. Inget skickas till någon AI när barnet spelar, inget barns data lämnar enheten
och barnet kan inte få ett oväntat svar.

## Källa

Hoppa hage som fysisk lek: Vallby friluftsmuseum, *Lekar från förr* (”stege med måne”); Wikipedia
”Hoppa hage”; speletsregler.com. Lärandet: DREME Network (Stanford), ”Grow Math Skills While
Playing Hopscotch” — talens ordning i rummet, siffers igenkänning och rumsord (nära, långt,
bredvid); embodied number-line-forskning om att gå en tallinje på golvet kopplar rörelse, talord
och siffra. Den fysiska regeln att förlora sin tur är utbytt mot att rätt ruta lyser efter två
försök.
