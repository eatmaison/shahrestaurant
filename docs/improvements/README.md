# Shah Restaurant · 2026. gada 12. decembris

## No zāles apskates līdz rezervācijai

Sākumlapā pēc pilnekrāna video var apskatīt zāli, izvēlēties 1–8 viesus un pagriezt 3D galdu ar pirkstu, peli vai tastatūru. Nākamajā solī rezervācijas forma pārņem viesu skaitu. Lielākām grupām ir atsevišķa saite. Galda modelis ir ilustratīvs. Tas nepiešķir vietu un neapliecina pieejamību.

[3D galds datorā](previews/table-desktop.jpg) · [3D galds telefonā](previews/table-mobile.jpg) · [Rezervācijas forma](previews/booking-mobile.jpg) · [Atbildes pirms apmeklējuma](previews/faq-mobile.jpg) · [Pasākumi](previews/events-desktop.jpg) · [11 apstiprināto svētku attēlu izvietojums](../christmas-2026-preview/README.md#photo-locations)

![Izvēle astoņiem viesiem vietnes angļu versijā](previews/table-desktop.jpg)

## Darbs zālē un administrācijā

Admina pārskata attēlos un diagrammās izmantoti **izdomāti pārbaudes dati**. Zāles pārskats rāda Shah rezervācijas un atsevišķi uzskaita gaidāmos, ieradušos un apstiprinājumu gaidošos viesus. Izvēloties dienu, var sagatavot maiņas CSV failu bez viesu kontaktinformācijas un piezīmju satura.

Pasūtījumu statistika aptver visas kopīgās sistēmas vietas. Produktu sadaļā var atlasīt Shah pozīcijas arī jauktos grozos. Pasūtījumu kopsummas, rezervāciju skaits un Taurus kases ieņēmumi ir atsevišķi rādītāji. Salīdzinājumam izmanto Amsterdamas laiku un pēdējās datu ielādes brīdi.

[Dienas pārskats datorā](previews/overview-demo.png) · [Pārskats telefonā](previews/overview-mobile-demo.png) · [Pasūtījumu diagramma](previews/trend-demo.jpg)

![Shah dienas pārskats ar izmēģinājuma datiem](previews/overview-demo.png)

## Izmaiņu uzskaite

Katrs punkts saistītajās sadaļās apraksta konkrētu izmaiņu un veidu, kā to pārbaudīt. Valodu varianti, ekrāna platumi, testi, dokumentācija un servera norādes skaitu nepalielina.

| Sadaļa | Izmaiņas | Galvenais ieguvums |
| --- | ---: | --- |
| [Sākumlapa](home.md) | 37 | Ritināšana, galda modelis, galerija, adrese un jautājumi |
| [Rezervācijas](booking.md) | 28 | Tuvākie laiki, labojams kopsavilkums un svētku maksājuma sadalījums |
| [Ēdienkarte](menu.md) | 28 | Meklēšana, kārtošana, piedāvājumi un alergēni |
| [Pasākumi un galerija](events.md) | 28 | Grupas lielums, pasākuma izvēle un pilna kadra foto |
| [Meklētāji un attēli](search.md) | 22 | Attēlu apraksti, lapu priekšskatījumi, vietnes karte un ēdienu strukturētie dati |
| [Dienas pārskats](overview.md) | 35 | Septiņu dienu plāns, ierašanās un pārbaudāmie darbi |
| [Statistika](statistics.md) | 33 | Periodu salīdzinājums, produktu analīze, grafiki un datu kvalitāte |
| **Kopā** | **211** | |

## Pārbaudes pirms izvietošanas

- Lokālais produkcijas būvējums un TypeScript pārbaude izdevās. ESLint mainītajos failos neatrada kļūdas. 23 testa failos izturētas visas 143 pārbaudes.
- Chrome pārbaudītas 12 galda un rezervācijas kombinācijas nīderlandiešu, angļu un krievu valodā pie 320, 390, 820 un 1366 px platuma. Pārbaudīta arī skārienvadība, samazināta kustība un pamatinformācija bez JavaScript.
- Papildus pārbaudītas 14 pasākumu lapu un ekrāna kombinācijas abās pasākumu valodās, četri ēdienkartes scenāriji un 39 svētku fotogrāfiju lapu un ekrāna kombinācijas. Pārbaudītas arī fotogrāfiju rezerves versijas WebP un JPEG formātā.
- Atverot rezervācijas lapu tieši 390 px skatā ar pikseļu attiecību 2, pārlūks ielādēja divus svētku attēlus, aptuveni 98 KiB. 1440 px skatā ar pikseļu attiecību 1 tie bija 75 KiB. Mērījums attiecas tikai uz abiem attēliem.
- Dienas pārskats un statistika pārbaudīti atsevišķos Chrome priekšskatījumos ar testa datiem angļu un nīderlandiešu valodā. Pārbaudes nenotika ar produkcijas datubāzi vai reālo kasi. Tās neradīja īstas rezervācijas, maksājumus vai e-pastus.

## Pirms publicēšanas

Restorāna komandai jāprecizē biroja pusdienu piedāvājuma ēdienu skaits. Iepriekš par €48 bija norādīti gan divi, gan trīs ēdieni. Cena saglabāta, viesi aicināti pajautāt komandai.

Izvietošanai izmanto [viena esošā PM2 procesa norādes](../PM2-DROPLET-LV.md). Pēc publicēšanas Google Search Console var salīdzināt meklēšanas frāzes un klikšķus uz Amsterdamas, grupu un svētku lapām. Rezervāciju izmaiņas vērtē atsevišķi pēc apstiprinātajiem viesiem, ņemot vērā nedēļas dienas un svētku laikus.
