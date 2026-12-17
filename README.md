# Projekti

Potok aplikacija za vođenje projekata i zadataka u grupi: tabla sa kolonama,
rokovi, zaduženja, ček-liste, komentari, projekti sa napretkom i istorija svake
izmene. Napravljena po šablonu [`potok-vite`](https://github.com/aberged/potok-vite)
(Vite, TypeScript, Tailwind, lit-html).

Aplikacija je jedan HTML koji se otprema kao opis grupe sa uključenom opcijom
„Opis je aplikacija (API)“. Potok ga pokreće u sandboxed iframe-u i daje mu
`window.potok` za čitanje i upis podataka grupe.

## Brzi start

```sh
npm install
npm run dev      # http://localhost:5185, uz dev mock API-ja
npm test         # vitest: model, reči i pokrivenost prevoda
npm run build    # tsc + vite build → dist/potok-build.html
```

Objavljivanje bez preseta:

1. `npm run build`.
2. U Potoku otvori grupu → **Uredi grupu** → kartica **Opis** → uključi **Opis je aplikacija (API)**.
3. **Otpremi ZIP** sa `dist/potok-build.html` (ili ZIP u kome je samo on) → **Sačuvaj izmene**.

Kao vrsta grupe u potok-ide-u, build ide u `priv/apps/projekti.html` po skillu
`app-build` (vidi dole).

## Šta radi

- **Tabla.** Kolone su statusi iz podešavanja. Karticu prevlačiš u drugu kolonu mišem, a na telefonu otvoriš zadatak i promeniš status.
- **Lista.** Isti zadaci kao tabela, sa filterima: projekat, „Moji zadaci“, „Samo prekoračeni“, pretraga po naslovu i opisu.
- **Zadatak.** Status, zaduženje, projekat, rok, prioritet, bodovi, ček-lista, komentari i istorija izmena. Rok može i u kalendar grupe (`saveEvent`, podsetnik dan ranije).
- **Projekti.** Napredak po projektu (završeni od ukupno), rok i voditelj; arhiviranje.
- **Podešavanja** (samo urednici). Naziv table, kolone (ime, boja, koja je „gotovo“), uključene funkcije, i uloge koje pišu i čitaju.
- **Uživo.** Nove vrednosti stižu kroz `onValues`; `joinLive`/`onPresence` pokazuju koliko je ljudi u aplikaciji.
- **Adresa.** U Potoku ekran putuje kroz `linkPage` kao `?page=/list?p=…` (putanja, pa kopiran link otvara isto mesto). Bez Potoka aplikacija sama piše `?page=board|list|projects|settings`, `?p=<projekat>`, `?t=<zadatak>`, `?mine=1`, `?late=1`, `?q=`.

## Podaci

Tri kolekcije, svaka vrednost je JSON objekat sa `key` i `rev`. Stanje je
**najnovija vrednost po `key`** (`src/model/task.ts`), jer Potok vrednosti
uglavnom samo dodaje. Izmena je nova vrednost sa istim `key` i `rev` većim za
jedan; brisanje je tombstone (`deleted: true`), pa istorija ostaje.

| Kolekcija | Polja |
|---|---|
| `zadaci` | `v, key, rev, project, title, note, status, assignee, assigneeName, due, priority, points, order, checklist[], by, byName, deleted?` |
| `projekti` | `v, key, rev, name, note, lead, leadName, start, due, archived, deleted?` |
| `komentari` | `v, key, rev, task, text, author, authorName, deleted?` |

`due`/`start` su `YYYY-MM-DD`. `assignee`/`lead`/`author` su `profile_id`, a
imena se pamte uz njih da bi tabla radila i kad taj profil nije tu.

**Config** (`getConfig`/`saveConfig`) drži podešavanja i pravila:

```json
{
  "v": 1,
  "name": "Projekti",
  "statuses": [{ "key": "s.todo", "name": "Za rad", "tone": "neutral", "done": false }],
  "features": { "comments": true, "checklists": true, "due": true, "points": false, "calendar": true, "presence": true },
  "write": ["everyone"],
  "read": ["everyone"],
  "rules": { "zadaci": { "write": ["everyone"], "read": ["everyone"], "edit_own": true }, "projekti": { }, "komentari": { } }
}
```

Pravila se prave iz uloga (`rulesFor`); bez configa nema upisa, pa prvi urednik
dobija ekran **Podesi tablu** i jednim dugmetom upiše pravila. Ko nije u
`read` vidi samo svoje zadatke, a tabla to kaže (`limitedRead`).

## Dev

`?seed=` (podrazumevano demo), `?seed=empty` (bez configa → podešavanje),
`?seed=reset` (briše i config i vrednosti), `?lang=en|sr|sr-Cyrl`,
`?viewer=member|reader|outsider|guest` (`?viewer=` vidi `src/potok-dev.ts`;
kartice u drugoj kartici istog pregledača su uživo soba). Za početak iznova:
`localStorage.clear()`.

Mock ne stilizuje stranicu, pa `src/dev-theme.css` u dev-u glumi teme Potoka;
build ga ne uključuje.

## U potok-ide kao vrsta grupe

1. `npm run build`.
2. U potok-ide-u: `mix potok.sync_apps` (kopira `dist/potok-build.html` u `priv/apps/projekti.html`) i `mix potok.app_builds` (upisuje `priv/apps/builds.json`).
3. Preset „Projekti“ je u `GroupPresets` (`@keys`, `@apps`, `kind_attrs_of("projekti")`), u meniju `CreateMenu`, u `AppBuilds` (`@files`, `@presets`), u `GroupPins` (`@kinds`) i kao sličica `priv/kinds/projekti.png`.
4. `mix test` i `mix precommit`.

Stare grupe zadržavaju kopiju aplikacije sa kojom su napravljene; „Osveži na
najnoviju“ nudi novi fingerprint iz `builds.json`.

## Ograničenja

- Najviše 200 vrednosti po strani i 5000 ukupno; aplikacija čita u stranama do 3000 redova.
- 30 upisa zaredom u 10 s; svaka promena je jedan upis.
- `match` je tačno poklapanje, pa se po datumu i tekstu filtrira u aplikaciji.
- Iframe nema `allow-same-origin`: nema spoljnih slika ni fontova, sve je inline.
- `saveEvent` prima ISO trenutak sa offsetom (`toISOString()`); naivni `YYYY-MM-DDTHH:MM:SS` prolazi samo kroz dev mock, a Potok ga odbija (`missing_offset`).
- `confirm()` se ne koristi; brisanje traži dva pritiska.

## Licenca

MIT, vidi [LICENSE](LICENSE). Licence paketa koje build nosi su na vrhu skripte
u `dist/potok-build.html`; spisak je u [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
