# AGENTS.md

Uputstvo za AI agente koji rade u ovom repou. Šta aplikacija radi, oblik
podataka i dev seed su u [README.md](README.md).

## Šta je ovo

Potok aplikacija „Projekti“, napravljena po šablonu `potok-vite`. `npm run build`
pravi jedan fajl, `dist/potok-build.html`, koji potok-ide uzima kao vrstu grupe
„Projekti“ (`mix potok.sync_apps` → `priv/apps/projekti.html`, skill `app-build`
u potok-ide-u). Potok ga pokreće u sandboxed iframe-u, bez `allow-same-origin`.

## Komande

```sh
npm install
npm run dev      # lokalno, na portu 5185, uz dev mock API-ja (src/potok-dev.ts)
npm test         # vitest: model i reči
npm run build    # tsc + vite build → dist/potok-build.html
```

## Šta se menja

- `src/model/`: čiste funkcije, sa testovima pored sebe. Ovde ide sve što se računa.
- `src/store/`: stanje, čitanje i upisi preko `window.potok`, i adresa ekrana.
- `src/views/`: lit-html prikaz. Klase su `pj-*` iz `src/style.css`, u izgledu Potoka (boje teme stranice).
- `src/i18n.ts`: svaka reč na srpskom (referenca) i engleskom; ćirilica se računa. Test proverava da svaki `t('…')` iz `views/` i `store/` ima reč.

`src/potok.ts`, `src/potok-dev.ts` i `vite.config.ts` su iz šablona i prate API
potok-ide-a. Ne menjaj ih, osim ako zadatak to izričito traži; kad se šablon
promeni, kopiraj ih ponovo.

## Pravila

Pravila šablona važe i ovde (vidi `../potok-vite/AGENTS.md`): bez top-level
`await` van DEV bloka u `src/main.ts`, ceo JS u jednom fajlu, `potok` se ne
uvozi (samo tipovi), `data` je uvek JSON objekat. Uz njih:

- **Stanje je najnovija vrednost po `key`.** Potok vrednosti uglavnom samo dodaje, pa svaka izmena upisuje novu vrednost sa istim `key` i `rev` većim za jedan (`src/store/actions.ts`). Ništa se ne menja u mestu.
- **Brisanje je tombstone** (`deleted: true`), jer `deleteValue` smeju samo urednici. Tako i običan član briše svoje, a istorija ostaje.
- **Pravila kolekcija dolaze iz configa.** `rulesFor` u `src/model/config.ts` pravi `write`/`read` iz uloga koje urednik izabere; bez configa nema upisa (`no_config`), pa se prvi urednik vodi kroz `setup`.
- **Kolone su podaci.** Imena i boje kolona upisuje urednik i posle se ne prevode; `done` kolona je ona u koju task vredi kao završen.
- **`read` po ulogama** znači da neko vidi samo svoje vrednosti; tada `limitedRead` stoji na tabli.
- **Rok je `YYYY-MM-DD`** i računa se u UTC ponoć (`src/model/format.ts`); nikad `Date` u podacima.
- **Kalendar traži trenutak sa zonom**: `saveEvent` prima ISO 8601 sa offsetom (`dueMoment` → `toISOString()`); `YYYY-MM-DDTHH:MM:SS` bez zone prolazi dev mock, ali ga Potok odbija (`missing_offset`).
- **Istorija je besplatna**: sve revizije ostaju kao vrednosti, a `src/model/history.ts` samo poredi dve susedne.
- **Bez `confirm()`** u iframe-u: brisanje traži dva pritiska (`confirmDelete` u stanju).
- **Adresa u iframe-u** je neprozirnog porekla (`about:srcdoc`), pa `history` ne prima URL; u Potoku adresu drži stranica kroz `linkPage` sa ekranom kao putanjom (`/list?p=…`), a aplikacija `history` piše samo kad stranica nema `linkPage` (`src/store/route.ts`).
- **`?seed=` i `?viewer=`** su samo za dev (`src/dev-tools.ts`, `src/potok-dev.ts`).

## Konvencije

- Komentari u kodu na engleskom, tekst u UI-ju na srpskom, sa „ti“.
- Pozivi koji vraćaju `ok` mogu da ne uspeju: proveri `if (!reply.ok)` pre korišćenja odgovora.
- Svaki ključni element ima `id` ili klasu `pj-*`, da ga nađu testovi i slike pomoći u potok-ide-u.
- Commit poruka se završava poslednjim pasusom: bez `Co-Authored-By:` traila.

## Provera

1. `npm test` i `npm run build` prolaze.
2. `dist/potok-build.html` nema `import(`, `<link` ni `<script src`.
3. Ako se menja ponašanje, proveri ga u `npm run dev` sa `?seed=demo`, `?seed=empty`, `?viewer=member`, `?viewer=guest`, `?lang=en`, i na širini telefona.
4. Novi build ide u potok-ide po skillu `app-build` tamo (`mix potok.sync_apps`, `builds.json`, strane).

## Aplikacija

Tabla zadataka u grupi: kolone po statusima, kartice sa rokom, prioritetom,
zaduženjem, ček-listom i komentarima, projekti sa napretkom, podešavanja za
urednike (kolone, funkcije, uloge), i istorija svakog zadatka iz svih njegovih
vrednosti.

Tri kolekcije (`zadaci`, `projekti`, `komentari`) i config sa pravilima. Oblik
vrednosti je u `src/model/types.ts`; stanje je `rev` najveći po `key`.
