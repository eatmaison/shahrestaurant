# Shah Restaurant laidieni esošajā PM2 procesā

Mērķis ir viens `shahrestaurant.nl` tīmekļa process un viens tā žurnāla skats. Katram laidienam veido atsevišķu būvējuma mapi. Saglabā tā paša PM2 ieraksta nosaukumu, ID, portu un žurnālu ceļus. Zemāk ir Bash komandas administratoram DigitalOcean serverī. Viena procesa pārstartēšana var īslaicīgi pārtraukt apkalpošanu.

## 1. Atrodi un pārbaudi vienu procesu

Izmanto tā lietotāja sesiju, kuram jau pieder PM2 process. Vēsturiskajā instalācijā tas bija `root`. Pārbaudi pašreizējo konfigurāciju lokāli serverī. Nginx konfigurācijā un žurnālos var būt sensitīvi dati.

```bash
pm2 list
nginx -T
ss -ltnp
```

Atrodi aktīvo `server_name shahrestaurant.nl` HTTPS konfigurāciju un izseko `proxy_pass` līdz faktiskajai adresei un portam, arī tad, ja izmantota `upstream` grupa. Ievadi tieši viena kandidāta skaitlisko PM2 ID no saraksta. Operētājsistēmas PID ir cits numurs.

```bash
unset SHAH_ID SHAH_READY SHAH_BUILD
read -r -p 'Shah tīmekļa procesa PM2 ID: ' SHAH_ID
[[ "$SHAH_ID" =~ ^[0-9]+$ ]] && pm2 show "$SHAH_ID"
```

Salīdzini `exec cwd`, palaižamo failu, argumentus, porta klausītāju un Nginx mērķi. Ja PM2 palaiž `npm`, porta klausītājs var būt tā bērnprocess. Pārbaudi saikni ar `pstree -p`, izmantojot pārbaudītā procesa PID. Pieraksti sākotnējo laidiena ceļu, Git revīziju un PM2 norādītos žurnālu ceļus.

Ja kandidātu nav, to ir vairāki, redzami veci dublikāti vai nevar droši sasaistīt mapi un portu, **apstājies**. Noskaidro faktisko konfigurāciju pirms jebkādas pārstartēšanas. Šī ir esoša viena procesa atjaunināšanas procedūra. Dublikātu sakārtošana ir atsevišķs administratora darbs.

## 2. Sagatavo jauno laidienu atsevišķi

Tajā pašā Bash sesijā pārej uz atsevišķas Shah laidiena kopijas sakni. Ar `pwd -P` un `git remote get-url origin` pārbaudi faktisko ceļu un repozitoriju `eatmaison/shahrestaurant`. Pārliecinies, ka kopija nav aktīvajā lietotnes mapē un tai ir savi `node_modules` un `.next`. Saglabā iepriekšējo laidienu atkāpšanās gadījumam. Izmanto servera esošos aizsargātos vides iestatījumus. Pārbaudi, ka `SHAH_REVIEW_DIST_DIR` nav iestatīts.

```bash
unset SHAH_READY SHAH_BUILD
[[ -z "${SHAH_REVIEW_DIST_DIR:-}" ]] &&
  [[ "$(git branch --show-current)" == main ]] &&
  SHAH_CHANGES=$(git status --porcelain) &&
  [[ -z "$SHAH_CHANGES" ]] &&
  git pull --ff-only origin main &&
  SHAH_REV=$(git rev-parse HEAD) &&
  [[ "$SHAH_REV" == "$(git rev-parse FETCH_HEAD)" ]] &&
  npm run build:server &&
  test -s .next/BUILD_ID &&
  SHAH_BUILD=$(cat .next/BUILD_ID) &&
  SHAH_READY=$(pwd -P) &&
  printf 'Sagatavots %s, Git %s, būvējums %s\n' "$SHAH_READY" "$SHAH_REV" "$SHAH_BUILD"
```

`build:server` instalē `package-lock.json` versijas ar būvēšanas rīkiem un izveido Next.js būvējumu. Tas nepārstartē PM2 un neizpilda migrācijas. Ja kāds solis neizdodas vai nav redzams paziņojums “Sagatavots”, nepārslēdz aktīvo laidienu. Pārbaudi revīziju pret publicēšanai paredzēto Git versiju un izpildi laidiena pārbaudes.

## 3. Pārslēdz laidienu un pārstartē vienreiz

Izmanto tikai serverī jau pārbaudīto atomisko laidiena pārslēgšanas kārtību, kas saglabā esošā procesa stabilo darba ceļu un pati neveic pārstartēšanu. Ja PM2 ir piesaistīts konkrētai vecai datētai mapei vai palaižamais fails joprojām norāda uz veco versiju, apstājies. Viena pārstartēšana šādu piesaisti nemaina. Ja pārslēgšanas rīks jau pārstartēja procesu, pārej uz rezultāta pārbaudi.

Atkārtoti pārbaudi `pm2 show "$SHAH_ID"`, žurnālu ceļus un Nginx piesaisti. Ievadi pārbaudīto stabilo darba mapi tieši tā, kā to lieto PM2. Komanda salīdzina tās faktisko mērķi un būvējuma ID ar šajā sesijā sagatavoto laidienu.

```bash
read -r -p 'Pārbaudītais PM2 darba mapes absolūtais ceļš: ' SHAH_CWD
[[ "${SHAH_ID:-}" =~ ^[0-9]+$ && "$SHAH_CWD" == /* ]] &&
  [[ -n "${SHAH_READY:-}" && -n "${SHAH_BUILD:-}" ]] &&
  [[ "$(realpath -e -- "$SHAH_CWD")" == "$SHAH_READY" ]] &&
  [[ "$(cat "$SHAH_CWD/.next/BUILD_ID")" == "$SHAH_BUILD" ]] &&
  pm2 restart "$SHAH_ID"
```

## 4. Pārbaudi rezultātu

```bash
[[ "${SHAH_ID:-}" =~ ^[0-9]+$ ]] &&
  pm2 show "$SHAH_ID" &&
  pm2 logs "$SHAH_ID" --lines 50 --nostream
```

Šis ir viena procesa kopīgs standarta izvades un kļūdu skats. PM2 var tās glabāt divos failos. Pārbaudi, ka tas pats ieraksts paliek `online`, portu apkalpo jaunais laidiena process un caur Nginx atveras sākumlapa, rezervāciju forma un admina piekļuves pārbaude. Neiesniedz testa rezervācijas vai maksājumus. Kļūmes gadījumā pārtrauc laidienu un izmanto pārbaudīto atkāpšanās kārtību ar saglabāto iepriekšējo versiju.

## Vēsturiskas piezīmes par serveri

2026. gada 14. novembra pārbaudē Shah lietoja portu `4305` un laidienu zem `/root/restaurant-transitions/20261114/`. Repozitorija `deploy/nginx-shahrestaurant.conf` piemērā ir `3005`. Neviens no šiem skaitļiem neapstiprina pašreizējo portu.

Toreiz `eattogo.nl` izmantoja `4320`, `themaison.nl` izmantoja `4301` ar paredzētu pāreju uz Shah, `thetandoorcompany.nl` izmantoja `4302`, bet atsevišķais `shah-phone-agent` izmantoja `3010`. Shah To Go bija apturēts bez konstatētas Nginx piesaistes. Nginx noklusējuma vietne veda uz La Brasa, bet `clientshows.com` uz Roti Queen. Šos pakalpojumus un kopīgo PM2 sarakstu Shah laidiena laikā nemaina.
