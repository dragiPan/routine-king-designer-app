# Routine King · Android aplikacija

Oba dizajnera (trening i ishrana) na telefonu - isti kod kao na računaru,
samo spakovan u aplikaciju.

**Skidanje:** `ANDROID/RoutineKing.apk` u ovom repou
(https://github.com/dragiPan/routine-king-designer-app/raw/master/ANDROID/RoutineKing.apk -
repo je privatan, pa na telefonu moraš biti ulogovan na GitHub).
Otvori skinut fajl i dozvoli „Instaliraj iz nepoznatih izvora" kad pita.

## Šta radi isto kao na računaru
- Uvoz (JSON ili tekst od bota), uređivanje, Provera, Undo, Šabloni,
  Biblioteke, Klijenti - sve se čuva na telefonu (kao u pregledaču).
- **Sačuvaj kao PDF** i PDF po delovima → Android prozor za štampu →
  izaberi *Sačuvaj kao PDF*, A4.
- **Izvoz JSON** → biraš: sačuvaj fajl / podeli (Viber, mejl, bot) / kopiraj.
- **Tabela za klijenta** → Google skripta se otvara u prozoru u aplikaciji,
  „Otvori tabelu" otvara Google Sheets.
- ⌂ dugme levo u traci = povratak na izbor trening / ishrana.
  Back dugme telefona prvo zatvara otvoren prozor.

Podaci sa telefona i sa računara se NE sinhronizuju sami - prenos je preko
Izvoz JSON → Uvoz.

## Nova verzija
Dizajneri se u aplikaciju kopiraju pri svakom buildu iz `DIETS/` i `WORKOUTS/`,
pa posle izmene dizajnera samo:

```
cd ANDROID
gradlew assembleRelease
copy app\build\outputs\apk\release\app-release.apk RoutineKing.apk
```

Povećaj `versionCode` u `app/build.gradle`. Ključ za potpis je u
`keystore/` - uvek isti, pa se nova verzija instalira preko stare i
NE briše sačuvane planove. Ne deinstaliraj aplikaciju: brisanje briše i podatke.
