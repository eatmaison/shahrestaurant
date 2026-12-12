# Shah Restaurant · 248 jauni uzlabojumi

2026. gada 12. decembris. Salīdzinājumam izmantota versija `b95cbe0`. Šajā sarakstā ir viesiem un darbiniekiem redzamas izmaiņas, piekļūstamības uzlabojumi un kļūdu labojumi. Katrai izmaiņai ir aprakstīts veids, kā to pārbaudīt. Tulkojumi, ekrānu izmēri un testi nav pieskaitīti kā atsevišķi uzlabojumi.

| Sadaļa | Skaits | Ko var izdarīt |
| --- | ---: | --- |
| [Apmeklējuma plānošana](visit.md) | 37 | Pie 3D galda izvēlēties dienu, salikt vakariņu ideju sarakstu un izplānot ceļu līdz restorānam |
| [Ziemassvētku vakariņas](christmas.md) | 33 | Aprēķināt summu 1–20 viesiem, salīdzināt apmaksas iespējas un apskatīt zāli |
| [Navigācija un kontakti](navigation.md) | 35 | Ērtāk pārvietoties ar telefonu vai tastatūru, pārbaudīt darba laiku un saglabāt kontaktus |
| [Viesa konts](account.md) | 36 | Pārskatīt rezervācijas, pievienot vizīti kalendāram un atrast iepriekšējo pasūtījumu |
| [Grozs, norēķini un apstiprinājums](cart.md) | 36 | Izvēlēties saņemšanu restorānā, pārbaudīt piegādes adresi un izlabot pasūtījumu |
| [Rezervāciju pārvaldība](service.md) | 36 | Apskatīt mēnesi, atrast rezervāciju un sagatavot izdruku bez viesu kontaktinformācijas |
| [Apmeklētāju avotu analīze](acquisition.md) | 35 | Atlasīt avotus, meklētājus un valodas, salīdzināt pēdējās skatītās lapas |
| **Kopā** | **248** | [Iepriekšējie 211 uzlabojumi](../improvements/README.md) uzskaitīti atsevišķi |

## Priekšskatījumi

| Skats | Dators | Telefons |
| --- | --- | --- |
| Ziemassvētki | [Vakariņu plāns un zāle](previews/christmas-desktop.jpg) | [Sešu viesu piemērs](previews/christmas-mobile.jpg) |
| 3D galds | [Diena un viesu skaits](previews/table-desktop.jpg) | [Datuma izvēle](previews/table-mobile.jpg) |
| Palīdzība | | [Maršruts](previews/directions-mobile.jpg) · [Novecojusi saite](previews/recovery-mobile.jpg) |

**Administratora skatos izmantoti izdomāti dati.** [Rezervāciju kalendārs](previews/demo-reservations.png) aptver visas atlasītās atrašanās vietas. Ziemassvētku bloks attiecas uz Shah. [Avotu pārskatā](previews/demo-sources.jpg) un [kanālu salīdzinājumā](previews/demo-channels.jpg) redzami dažādu filtru piemēri.

## Kā lasīt datus

3D galds ilustrē galda klājumu. Laiki balstās uz Amsterdamas darba grafiku. Viesis brīvās vietas pārbauda rezervācijas solī. Vakariņu aprēķins vietu neaiztur. Ēdienu idejas paliek šajā lapā līdz aiziešanai vai pārlādei un nemaina grozu.

Apmeklējumu avoti atspoguļo pieejamos ierakstus ar piekrišanu. Anonīmu ierakstu glabāšanas laiks ir īss, tāpēc agrāku dienu dati var būt nepilnīgi. Meklētāja nosūtījums vien neļauj nodalīt maksas reklāmu no organiskās meklēšanas. Rezervācijas lapas skatījums neapliecina pabeigtu rezervāciju.

## Pārbaudes

Produkcijas būvējums un TypeScript pārbaude izdevās. ESLint pārbaudīja mainītos koda failus. 29 lokālajos testu failos izdevās visi 183 testi. Tie aptver arī iepriekšējo funkciju pārbaudes.

Vietējā Chrome priekšskatījumā pārbaudījām sākumlapu, 3D galda pāreju uz rezervāciju, ēdienkarti, svētku plānotāju, galeriju, kontu, grozu, pasākumus un administratora skatus. Sākumlapas pārbaudēs kombinējām trīs valodas ar četriem platumiem. Vietnes trīs valodās pārbaudījām arī 404 statusu, novecojušu datumu un maršruta saiti bez JavaScript. Pēc Thali apraksta precizēšanas atkārtojām būvējumu, koda un 183 testu pārbaudes, kā arī svētku, 3D galda un kļūdu lapas scenārijus.

Priekšskatījumos lietoti testa dati, imitēti API un atsevišķiem scenārijiem mainīts pārlūka pulkstenis. Pārbaudēs neveicām reālu maksājumu vai rezervāciju, nepieslēdzāmies produkcijas datubāzei un nesūtījām ziņas viesiem. Nav mērīta ietekme uz Google pozīcijām vai rezervāciju skaitu.

[Servera atjaunināšanas instrukcija vienam esošajam PM2 procesam](../PM2-DROPLET-LV.md)
