import './dev-theme.css';
import { COMMENTS, DEFAULT_SETTINGS, PROJECTS, TASKS, toConfigData, type StatusDef } from './model/config';
import { shiftDay, today } from './model/format';

// Dev only (main.ts imports it in its DEV block): two projects and a dozen
// tasks in the dev store, so the board has something to show.
// `?seed=empty` starts with no config, so the setup shows; `?seed=reset` also
// clears what a previous visit wrote. `?lang=en` or `?lang=sr-Cyrl` tries a
// language, `?viewer=member` (or `reader`, `outsider`, `guest`) another viewer
// (see potok-dev.ts; the editor is viewer 1). To start over:
// localStorage.clear() in this tab.

const CONFIG_KEY = 'potok-dev:config:default';
const VALUES_KEY = 'potok-dev:values';

const PEOPLE: [number, string][] = [
  [1, 'dev-user'],
  [3, 'dev-member'],
  [10, 'ana'],
];

let nextId = 8_000;

type Row = {
  id: number;
  content: string;
  data: object;
  content_format: 'markdown';
  is_data: true;
  group_id: number;
  parent_id: null;
  creator_id: number;
  creator_username: string;
  description_id: null;
  collection: string;
  anonymous: false;
  revision: number;
  managed: null;
  inserted_at: string;
  updated_at: string;
};

function row(collection: string, data: object, who: [number, string], day: string): Row {
  return {
    id: nextId++,
    content: 'data:',
    data,
    content_format: 'markdown',
    is_data: true,
    group_id: 1,
    parent_id: null,
    creator_id: who[0],
    creator_username: who[1],
    description_id: null,
    collection,
    anonymous: false,
    revision: 0,
    managed: null,
    inserted_at: `${day}T09:00:00Z`,
    updated_at: `${day}T09:00:00Z`,
  };
}

function statuses(): StatusDef[] {
  return [
    { key: 's.todo', name: 'Za rad', tone: 'neutral', done: false },
    { key: 's.doing', name: 'U radu', tone: 'info', done: false },
    { key: 's.review', name: 'Pregled', tone: 'warning', done: false },
    { key: 's.done', name: 'Gotovo', tone: 'success', done: true },
  ];
}

type SeedTask = {
  key: string;
  title: string;
  note: string;
  status: string;
  project: string | null;
  who: number;
  due: number | null;
  priority?: 'low' | 'normal' | 'high';
  points?: number;
  checklist?: [string, boolean][];
};

const TASKS_SEED: SeedTask[] = [
  { key: 't.a1b2c', title: 'Nabaviti grede za krov', note: 'Šest greda 5×12, sušene.', status: 's.todo', project: 'p.aaaaa', who: 3, due: 3, priority: 'high', points: 5, checklist: [['Pozvati stovarište', false], ['Uporediti cene', true]] },
  { key: 't.b2c3d', title: 'Popraviti oluk na ulazu', note: 'Curi kod levog prozora.', status: 's.doing', project: 'p.aaaaa', who: 1, due: 1, priority: 'normal' },
  { key: 't.c3d4e', title: 'Očistiti plac', note: '', status: 's.done', project: 'p.aaaaa', who: 10, due: -4, points: 3 },
  { key: 't.d4e5f', title: 'Pisati izveštaj za donatore', note: 'Do kraja nedelje, sa slikama.', status: 's.todo', project: 'p.aaaaa', who: 1, due: 5, priority: 'high', points: 8, checklist: [['Sakupiti slike', false], ['Proveriti brojeve', false], ['Poslati na pregled', false]] },
  { key: 't.e5f6g', title: 'Zameniti brave', note: 'Ulazna i zadnja.', status: 's.todo', project: null, who: 3, due: 9 },
  { key: 't.f6g7h', title: 'Naručiti boju', note: '', status: 's.doing', project: 'p.aaaaa', who: 10, due: null, priority: 'low' },
  { key: 't.g7h8i', title: 'Novi sajt: izabrati teme', note: 'Tri predloga za sastanak.', status: 's.review', project: 'p.bbbbb', who: 1, due: 6 },
  { key: 't.h8i9j', title: 'Novi sajt: tekst početne', note: '', status: 's.todo', project: 'p.bbbbb', who: 3, due: 12, priority: 'normal' },
  { key: 't.i9j0k', title: 'Novi sajt: preneti galeriju', note: 'Dvadeset slika sa starog sajta.', status: 's.done', project: 'p.bbbbb', who: 1, due: -2 },
  { key: 't.j0k1l', title: 'Sastanak o budžetu', note: 'Sreda u 18h, sala u prizemlju.', status: 's.done', project: null, who: 10, due: -6 },
  { key: 't.k1l2m', title: 'Kupiti kancelarijski materijal', note: '', status: 's.todo', project: null, who: 3, due: -1, priority: 'high' },
  { key: 't.l2m3n', title: 'Ažurirati spisak članova', note: 'Dve nove prijave.', status: 's.review', project: 'p.bbbbb', who: 10, due: 2 },
];

export function seedDev(): void {
  const params = new URLSearchParams(location.search);
  const lang = params.get('lang');
  if (lang) document.documentElement.lang = lang;

  const seed = params.get('seed');
  if (seed === 'reset') {
    localStorage.removeItem(CONFIG_KEY);
    localStorage.removeItem(VALUES_KEY);
    return;
  }

  // `empty` only skips the seed, so a board made after it is kept.
  if (seed === 'empty' || localStorage.getItem(CONFIG_KEY)) return;

  const now = today();
  const who = (id: number): [number, string] => PEOPLE.find(([person]) => person === id) ?? PEOPLE[0]!;
  const rows: Row[] = [];

  localStorage.setItem(
    CONFIG_KEY,
    JSON.stringify({
      id: 900_000,
      revision: 0,
      updated_at: new Date().toISOString(),
      data: toConfigData({ ...DEFAULT_SETTINGS, name: 'Projekti', statuses: statuses(), write: ['everyone'], read: ['everyone'] }),
    }),
  );

  rows.push(
    row(PROJECTS, { v: 1, key: 'p.aaaaa', rev: 0, name: 'Obnova škole', note: 'Krov, oluk i dvorište pre zime.', lead: 1, leadName: 'dev-user', start: shiftDay(now, -20), due: shiftDay(now, 30), archived: false }, who(1), shiftDay(now, -20)),
    row(PROJECTS, { v: 1, key: 'p.bbbbb', rev: 0, name: 'Novi sajt', note: 'Stranica društva na novom mestu.', lead: 10, leadName: 'ana', start: shiftDay(now, -5), due: shiftDay(now, 45), archived: false }, who(10), shiftDay(now, -5)),
  );

  for (const task of TASKS_SEED) {
    rows.push(
      row(
        TASKS,
        {
          v: 1,
          key: task.key,
          rev: 0,
          project: task.project,
          title: task.title,
          note: task.note,
          status: task.status,
          assignee: task.who,
          assigneeName: who(task.who)[1],
          due: task.due === null ? null : shiftDay(now, task.due),
          priority: task.priority ?? 'normal',
          points: task.points ?? 0,
          order: (TASKS_SEED.indexOf(task) + 1) * 10,
          checklist: (task.checklist ?? []).map(([text, done], index) => ({ id: `i${task.key.slice(-4)}${index}`, text, done })),
          by: task.who,
          byName: who(task.who)[1],
        },
        who(task.who),
        shiftDay(now, -3),
      ),
    );
  }

  rows.push(
    row(COMMENTS, { v: 1, key: 'c.a1b2c', rev: 0, task: 't.a1b2c', text: 'Stovarište radi do petka, javi ako stigneš ranije.', author: 10, authorName: 'ana', at: `${shiftDay(now, -1)}T12:00:00Z` }, who(10), shiftDay(now, -1)),
    row(COMMENTS, { v: 1, key: 'c.b2c3d', rev: 0, task: 't.d4e5f', text: 'Slike imam na telefonu, poslaću uveče.', author: 3, authorName: 'dev-member', at: `${now}T18:00:00Z` }, who(3), now),
  );

  const others = JSON.parse(localStorage.getItem(VALUES_KEY) || '[]');
  localStorage.setItem(VALUES_KEY, JSON.stringify([...others, ...rows]));
}
