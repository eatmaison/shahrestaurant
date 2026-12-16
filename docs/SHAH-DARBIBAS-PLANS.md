# Shah Restaurant un Shah To Go darbības plāns

**2026. gada 16. decembra versija** · Laika josla `Europe/Amsterdam` · Valūta EUR

## Kuru ekrānu atvērt

Amsterdamas virtuves kopējais darba ekrāns ir **Shah Restaurant**. To Go filiāles vadītājs strādā savā Shah To Go skatā. Utrehtas pasūtījumi paliek Utrehtā. Zemāk minētās adreses apraksta šo koda versiju pēc izvietošanas.

| Darbs | Shah Restaurant · Amsterdam-Noord | Shah To Go · Amsterdam-Noord | Shah To Go · Utrecht, The Wall |
| --- | --- | --- | --- |
| Vietne | `shahrestaurant.nl` | `shahtogo.nl` | `shahtogo.nl` |
| Pasūtījumi | `/admin` | `/admin?location=amsterdam` | `/admin?location=utrecht` |
| Virtuve | `/terminal` | `/terminal?location=amsterdam` | `/terminal?location=utrecht` |
| Statistika | `/admin/stats` | `/admin/stats?location=amsterdam` | `/admin/stats?location=utrecht` |
| Klienti | `/admin/customers` | `/admin/customers?location=amsterdam` | `/admin/customers?location=utrecht` |
| Krājumi administratoram | `/admin/stock` | `/admin/stock?scope=shared&location=amsterdam` | `/admin/stock?scope=shared&location=utrecht` |

### Kurš redz konkrēto čeku

| Pasūtījuma avots | Restaurant | To Go Amsterdam | To Go Utrecht |
| --- | :---: | :---: | :---: |
| Shah Restaurant vietnē noformēts pasūtījums | Jā | — | — |
| To Go Amsterdam, arī tikai ar restorāna ēdieniem | Jā | Jā | — |
| To Go Amsterdam, abu virtuvju ēdieni vienā grozā | Jā | Jā | — |
| To Go Utrecht | — | — | Jā |
| Nederīga filiāles atzīme vai pretrunīgas produktu rindas | — | — | — |

Koplietotam Amsterdamas čekam abos paneļos ir viens pasūtījuma ID un viens statuss. Ja vienu ēdienu gatavo restorāns un otru To Go, personāls koordinē abus pēc viena čeka numura. Kopējā atskaitē Amsterdamas To Go summu otrreiz nepieskaita. Visa zīmola interneta pasūtījumu salīdzinājumam izmanto Restaurant kopējo Amsterdamu un tikai To Go Utrehtu par vienu periodu.

**Avots** apzīmē vietni, kurā pasūtījums noformēts. **Virtuve** norāda, kas gatavo konkrēto pozīciju. **Filiāle** nosaka, kur drīkst atvērt un mainīt pasūtījumu. Klienta adrese, ierīces valoda vai iepriekšējais grozs šīs tiesības nemaina.

## Piekļuve

- Shah Restaurant administrācijas rīki paredzēti administratoram. Restorāna rezervācijas, pasākumi, viesu plāns, Taurus kases dati un restorāna krājumi paliek tā darba vidē.
- Shah To Go administrators sāk ar `/admin` un izvēlas filiāli. Bez derīgas izvēles filiāļu pasūtījumi paliek paslēpti. Saite `/admin?scope=shared` atver centrālo pārvaldību. Tajā konti un kopīgais katalogs ir koplietoti. Tā nav apvienota abu pilsētu pasūtījumu rinda.
- Filiāles vadītājam vajadzīgs verificēts standarta lietotāja konts. Serverī tā ID jābūt tieši vienā no sarakstiem `SHAH_MANAGER_AMSTERDAM_IDS` vai `SHAH_MANAGER_UTRECHT_IDS`. Ja atbilstība ir neskaidra, lokālā piekļuve ir slēgta. ID un atslēgas dokumentācijā vai repozitorijā neliek.
- Vadītājs var skatīt savus pasūtījumus, virtuvi, filiāles statistiku un lokālos klientu rādītājus, kā arī pāriet uz nākamo gatavošanas statusu. Apmaksas, rēķina atzīmes, dzēšana, pasūtījumu saraksta CSV un centrālie iestatījumi ir administratora uzdevumi. Pasūtījuma maiņas tiesības pārbauda arī serverī.
- Konta skatā lietotājs redz savus apmaksātos pasūtījumus attiecīgajā skatā. E-pasts vai adrese vieni paši nav pietiekami, lai cita klienta čeku piesaistītu profilam. CSV var saturēt personas datus. Saglabā tikai nepieciešamo atlasi un glabā to ierobežotas piekļuves vietā.

## Maiņa no atvēršanas līdz slēgšanai

1. **Sākumā** pārbaudi filiāles nosaukumu, pēdējās sekmīgās atjaunošanas laiku, savienojumu un plānotos pasūtījumus. Ieslēgta automātiskā atjaunošana redzamā panelī parasti pārbauda datus ik pēc 30 sekundēm, virtuvē ik pēc 15 sekundēm. Pēc savienojuma kļūdas vispirms atjauno datus.
2. **Izvēlies vienu automātiskās drukas ierīci katrai virtuvei.** Amsterdamā kopējo rindu visērtāk drukāt no Restaurant termināļa. To Go Amsterdam otrajā ekrānā automātisko druku atstāj izslēgtu. Abu domēnu pārlūki savā starpā nesaskaņo jau izdrukātos čekus. Utrehtā izmanto tikai Utrehtas termināli.
3. **Saņemot pasūtījumu**, pārbaudi čeka numuru, izsniegšanas veidu, laiku, piezīmes, virtuves un piedevas. Plānotie jaunie pasūtījumi atsevišķi parāda paredzēto laiku. Sagatavošanu sāc pēc virtuves darba plāna. Neatšifrējama laika gadījumā vispirms precizē to.
4. **Virzi statusu secīgi** no jauna uz gatavošanu, tad uz gatavību saņemšanai vai nodošanu kurjeram, visbeidzot uz izsniegšanu vai piegādi. Ja divi ekrāni vienlaikus maina to pašu statusu, serveris pieņem tikai derīgo pāreju. Ja izmaiņa nav apstiprināta, atjauno datus un salīdzini čeku.
5. **Apmaksa** ir atsevišķa. Neapmaksāts pasūtījums ar samaksu saņemot vai uzņēmuma rēķinu var būt darba rindā. Iesākta privāta tiešsaistes apmaksa pati par sevi neuzsāk gatavošanu. Administratoram pirms manuāla apstiprinājuma jāsalīdzina čeks, summa un reāli saņemtais maksājums. Rēķina nosūtīšanas atzīme atspoguļo jau veiktu darbību.
6. **Ja redzi “Controleer de betaling”**, pārbaudi norādīto čeka numuru pret pēdējo darījumu maksājumu sistēmā. Konfliktējošs čeks ir izņemts no gatavošanas rindas, automātiskās drukas un apmaksātās kopsummas. Nepieprasi otru maksājumu pēc ekrāna vien. Nodod neatrisināto gadījumu administratoram, kurš pārbauda darījumu un maksājuma apstrādes rezultātu.
7. **Maiņas beigās** pārbaudi neizsniegtos un nākamās dienas pasūtījumus, atvērtos rēķinus un maksājumus saņemot. Salīdzini vietņu, kases un maksājumu pārskatus pēc čeka numura un laika. Nodod nākamajai maiņai neatrisināto čeku numurus bez klientu datiem.

## Pārskati, kase un preces

- Augšējās kartītes rāda visu pieejamo filiāles darba rindu. “Šodien” skaita šodien pēc Nīderlandes laika izveidotos un pašlaik apmaksātos tīmekļa pasūtījumus. Vakardienas čeks, ko apmaksā šodien, paliek vakardienas pasūtījumu periodā. Bankas naudas plūsmai pārbaudi faktisko norēķinu datumu.
- Izvēloties statusa kartīti, sākas jauna atlase. Precizē ar numuru, vārdu, produktu vai pasta indeksu un periodu, izsniegšanas veidu, klienta tipu vai Amsterdamas avotu. Sākumā redzami seši čeki. CSV aptver visu filtrēto atlasi. Izveides laiks CSV ir UTC, plānotais laiks ir vietējais.
- Restaurant statistikā pārslēdz abas vietnes kopā, tikai Restaurant vai tikai To Go Amsterdam. To Go vispirms izvēlas filiāli un tad saņemšanas veidu. Pārbaudi perioda robežas un iepriekšējā perioda datu pilnīgumu. Pasūtījumu vērtība var ietvert vēl neapmaksātos uzņēmumu rēķinus. Iekasēto summu parāda atsevišķi.
- Restaurant **Taurus** kases imports un krājumi ir atsevišķi no vietņu ieņēmumiem. Pirms summēšanas pārbaudi, kuri tiešsaistes čeki jau reģistrēti kasē. Kases atskaitē pārbaudi aptverto periodu un pēdējo importu. Ja importa vēl nav, datus nevar interpretēt kā nulles apgrozījumu.
- To Go uzskaita pilnās kastes un atsevišķas vienības katras pilsētas manuālajā noliktavā. Skaita vienā laikā un pēc saņemšanas pārbauda atlikumu. Pārbauda, ka pieejama iepriekš paredzētā tabula `shah_togo_stock.items`. Ja tās trūkst, atbildīgais datubāzes operators izmanto To Go repozitorija `docs/SHAH-TO-GO-MANUAL-STOCK.md`. Šis atjauninājums neveic migrācijas, importu vai automātisku atlikumu pārrēķinu.
- Kopīgajā To Go katalogā ir 82 pamata pozīcijas no apstiprinātās ēdienkartes pirmajām sešām lapām. Abās pilsētās izmanto vienu cenu un produktu avotu `shah_togo.products`. Foto pievieno esošajam produktam To Go sadaļā `/admin/products?scope=shared`. Restaurant sadaļā `/admin/products` izmanto Shah To Go filtru. Kopijas vecajā publiskajā tabulā neveido. Apskati izmaiņu nīderlandiešu, angļu un krievu valodā, abās filiālēs un telefonā.
- **Make Your Own Bowl** saglabājas bez pirkšanas iespējas, kamēr nav apstiprināta cena un pārbaudīta pasūtījuma aprēķina loģika. To Go neizmanto septītās lapas papildkomplektu.

## Datu robežas un pārbaudes

Abām lietotnēm vajadzīga viena paredzētā pasūtījumu datubāze. To Go ieraksts vienmēr satur `orders.shop_location` ar `amsterdam` vai `utrecht`. Restaurant lasa pašas vietnes ierakstus un To Go Amsterdam. To Go vadītāja atļauju un pasūtījuma filiāli serveris pārbauda katrā maiņā. Jaukta pasūtījuma rindas pārbauda kopā. Viena neatbilstoša pozīcija bloķē visu čeku.

**Vēsturisko datu pieņēmums.** Restaurant raksta čekus bez To Go filiāles atzīmes. Ieraksti ar tukšu SQL vērtību `NULL` ir pieļaujami Restaurant, ja ir pozīcijas, visas ir saderīgas ar Shah un nav citas filiāles produkta marķiera. Vēsturisku čeku tikai ar nemarķētām `eattogo` rindām šādi nevar pilnīgi droši atšķirt no citas agrākas sistēmas čeka. Pirms vēsturisku summu izmantošanas grāmatvedībā salīdzini tos ar sākotnējiem čekiem. Automātiskas pārrakstīšanas nav. To Go administrators var redzēt nederīgu filiāļu ierakstu skaita brīdinājumu. Noskaidro izcelsmi pēc čeka un izpildes vietas, neizdari secinājumus no klienta pasta indeksa.

Pirms izvietošanas atkārto pārbaudes ar testa datiem. Pēc projekta atkarību uzstādīšanas katrā repozitorijā palaižama lokāla pārbaude ar atmiņā izveidotu PostgreSQL testa vidi.

```sh
node --test scripts/test-order-desk.cjs scripts/test-order-routing.cjs
```

| Scenārijs | Sagaidāmais rezultāts |
| --- | --- |
| Vienā Amsterdamas To Go grozā ir abu virtuvju ēdieni | Viens čeks, abas rindas, viena summa, redzams abās Amsterdamas darba vidēs |
| Saglabāta Amsterdama, atver Utrehtas tiešo saiti un pēc tam atgriežas | Aktīva norādītā pilsēta, katras pilsētas grozs atjaunojas atsevišķi |
| Utrehtas vadītājs pieprasa Amsterdamas ierakstu vai otrādi | Pieprasījums noraidīts, čeks nav mainīts |
| Vienu statusu vienlaikus pārslēdz abi Amsterdamas ekrāni | Viena sekmīga pāreja |
| Darījuma statuss un pasūtījuma apmaksa ir pretrunā | Darba ekrānam nosūta tikai čeka numuru, gatavošana un automātiskā druka apturētas |
| Butter Chicken Naan Wrap ar kombinēto siera un ķiploka piedevu un divām €0,35 piedevām | €12,14 |
| Iced Latte ar auzu pienu un vaniļu | €6,79, abi produkti kopā €18,93 pirms citām maksām |
| Iced Vanilla Latte bez papildizvēlēm un Plain Naan ar sieru un ķiploku | Attiecīgi €5,79 un €3,49 |

**Utrehtas palaišanas priekšnosacījumi.** Kamēr nav atsevišķi pārbaudīts pasūtījuma un maksājuma galamērķis, atbildes apstrāde, apstiprinājums un virtuves saņēmējs, Utrehtā pieejams ēdienkartes un groza skats. Pasūtījumu noformēšana ir bloķēta. Amsterdamas iestatījumus Utrehtai neizmanto. Pirms publicēt saņemšanas instrukciju, tālruni vai darba laiku, apstiprini precīzu atrašanās vietu, ieeju un kontaktus. The Wall centra adrese viena pati to nepierāda.

## Kā abas vietnes palīdz klientiem atrast Shah

1. **Amsterdamas restorāns** ir zīmola galvenā lapa [shahrestaurant.nl](https://shahrestaurant.nl/). Tās uzdevums ir palīdzēt atrast restorānu, ēdienkarti un rezervāciju Amsterdam-Noord. Saite uz katru To Go filiāli ved uz atbilstošo pilsētu izvēlētajā valodā.
2. **Līdzņemšana** ved tieši uz pilsētu. Izmanto [Amsterdam-Noord](https://shahtogo.nl/?location=amsterdam) un tās [ēdienkarti](https://shahtogo.nl/menukaart?location=amsterdam) vai [Utrecht · The Wall](https://shahtogo.nl/?location=utrecht) un tās [ēdienkarti](https://shahtogo.nl/menukaart?location=utrecht). Utrehtas vietnē restorāna foto un saite skaidri attiecas uz Amsterdamu.
3. **Meklētājiem** lapas piedāvā kanoniskās adreses, savstarpējas valodu atsauces NL, EN un RU, kopīgo Shah zīmola identifikatoru un atšķirīgus filiāļu aprakstus. Tās darbojas arī bez ritināšanas animācijas. Datorā sadaļa kustas abos virzienos atbilstoši ritinājumam. Mazā ekrānā vai ar samazinātas kustības iestatījumu tā ir statiska.
4. **Pēc atsevišķas izvietošanas** katra domēna Google Search Console pārbaudi `/sitemap.xml`, kanoniskās adreses un abas filiāles ar URL pārbaudes rīku. Salīdzini redzamo adresi, darba laiku, ēdienkarti un strukturētos datus. Google Business Profile saiti virzi uz atbilstošās vietas lapu tikai pēc adreses un profila atbilstības apstiprināšanas. Vienai un tai pašai vietai neveido dublējošus profilus.
5. **Pirmās 28 dienas** katrai vietai atsevišķi salīdzini vietējo vaicājumu seansus, klikšķus, klikšķu īpatsvaru, ēdienkartes apmeklējumus un apstiprinātos pasūtījumus vai rezervācijas. Utrehtā pirms pasūtījumu ieslēgšanas vērtē ēdienkartes un filiāles sasniedzamību. Bez atbilstošas analītikas piekrišanas neseko individuālam apmeklētājam starp domēniem.
6. **Katru mēnesi** pārbaudi meklējumus pa pilsētām un valodām, neatbildētos praktiskos jautājumus, kļūdainās saites un cenu atbilstību. Pēc reālo lietotāju datiem mērķē uz 75. procentiles LCP līdz 2,5 s, INP līdz 200 ms un CLS līdz 0,1. Lokāla pārbaude viena pati nevar apstiprināt šos rādītājus vai garantēt Google pozīciju.

Koda nosūtīšana uz GitHub un vietņu izvietošana ir divi atsevišķi soļi. Šis plāns neapliecina produkcijas datubāzes, termināļu, printeru vai Google kontu konfigurāciju.
