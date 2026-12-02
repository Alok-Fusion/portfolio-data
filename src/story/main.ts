import './story.css';
import { inject } from '@vercel/analytics';

// Vercel Web Analytics: counts visitors and page views (no cookies)
inject();
import { portfolioContent as C } from '../data/portfolioContent';
import { Town, PLACES, webglAvailable, type PlaceId } from './town';
import { Interior, blip, type Exhibit } from './interior';
import { GUIDES } from './guide';
import { WEATHER_LABEL, type WeatherMode } from './weather';

type Project = {
  title: string; tagline: string; category: string; categoryLabel: string; image: string; metric: string;
  description: string[]; tech: string[]; highlight: string; github?: string; demo?: string; npm?: string;
};
const projects = C.projects as unknown as Project[];

/** Which building each project category lives in. */
const HOME: Record<string, PlaceId> = {
  research: 'lab', genai: 'tower', games: 'arcade', fullstack: 'market', tools: 'workshop', software: 'workshop',
};
const homeOf = (p: Project): PlaceId => HOME[p.category] ?? 'observatory';
const TOUR: PlaceId[] = ['hall', 'lab', 'tower', 'arcade', 'market', 'workshop', 'observatory', 'office', 'university', 'tent', 'library', 'post'];
const placeOf = (id: PlaceId) => PLACES.find((p) => p.id === id)!;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const link = (href: string, text: string, primary = false) =>
  `<a class="btn${primary ? ' primary' : ''}" href="${esc(href)}" ${href.startsWith('mailto:') || href.startsWith('/') ? '' : 'target="_blank" rel="noopener"'}>${text}</a>`;

/* ------------------------------------------------------------------ */
/* What is inside each building                                       */
/* ------------------------------------------------------------------ */

function projectHtml(p: Project) {
  return `
    <img class="hero-img" src="${esc(p.image)}" alt="" />
    <p class="eyebrow">${esc(p.categoryLabel)} · ${esc(p.metric)}</p>
    <h2>${esc(p.title)}</h2>
    <p class="lead">${esc(p.tagline)}</p>
    ${p.description.map((d) => `<p>${esc(d)}</p>`).join('')}
    <p class="hl">${esc(p.highlight)}</p>
    <div class="chips">${p.tech.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
    <div class="row">${[p.demo && link(p.demo, 'Play / live demo ↗', true), p.github && link(p.github, 'GitHub ↗'), p.npm && link(p.npm, 'npm ↗')].filter(Boolean).join('')}</div>`;
}

const projectExhibit = (p: Project): Exhibit => ({
  title: p.title, sub: p.tagline, badge: p.demo ? '● LIVE' : p.metric, image: p.image, html: projectHtml(p), narrate: `${p.description.slice(0, 2).join(' ')} ${p.highlight.replace(/^[^A-Za-z0-9]+/, '')}.`,
});

const STAT_HOME: PlaceId[] = ['lab', 'market', 'observatory', 'university'];

const EXHIBITS: Record<PlaceId, () => Exhibit[]> = {
  hall: () => [
    {
      kind: 'frame', title: C.profile.name, sub: C.profile.role, badge: C.hero.badge, narrate: C.about.body[0],
      html: `<p class="eyebrow">${esc(C.hero.badge)}</p><h2>Hi, I'm ${esc(C.profile.name.split(' ')[0])}.</h2><p class="lead">${esc(C.hero.tagline)}</p>
        ${C.about.body.map((b) => `<p>${esc(b)}</p>`).join('')}
        <div class="chips">${C.about.quickFacts.map((f) => `<span>${esc(f)}</span>`).join('')}</div>`,
    },
    ...C.hero.stats.map((s, i): Exhibit => ({
      kind: 'pedestal', big: s.value, title: s.label, sub: '',
      html: `<p class="eyebrow">By the numbers</p><h2 class="huge">${esc(s.value)}</h2><p class="lead">${esc(s.label)}</p>
        <button class="btn" data-goto="${STAT_HOME[i]}">See it in the ${placeOf(STAT_HOME[i]).name} →</button>`,
    })),
  ],
  lab: () => [
    {
      kind: 'frame', title: 'Published paper', sub: C.research.title, badge: `INDJCST ${C.research.year}`, narrate: C.research.summary.join(' '),
      html: `<p class="eyebrow">Peer-reviewed · ${esc(C.research.year)}</p><h2>${esc(C.research.title)}</h2>
        <p class="lead">${esc(C.research.journal)} · ${esc(C.research.volume)}</p>
        ${C.research.summary.map((s) => `<p>${esc(s)}</p>`).join('')}
        <p class="quote">${esc(C.research.significance)}</p>
        <div class="row">${link(`https://doi.org/${C.research.doi}`, `Read the paper (DOI ${esc(C.research.doi)}) ↗`, true)}</div>`,
    },
    ...projects.filter((p) => homeOf(p) === 'lab').map(projectExhibit),
  ],
  tower: () => projects.filter((p) => homeOf(p) === 'tower').map(projectExhibit),
  observatory: () => projects.filter((p) => homeOf(p) === 'observatory').map(projectExhibit),
  arcade: () => projects.filter((p) => homeOf(p) === 'arcade').map(projectExhibit),
  market: () => projects.filter((p) => homeOf(p) === 'market').map(projectExhibit),
  workshop: () => projects.filter((p) => homeOf(p) === 'workshop').map(projectExhibit),
  office: () =>
    C.experience.map((e) => ({
      title: e.role, sub: e.company, badge: e.period, narrate: e.bullets.slice(0, 2).join(' '),
      html: `<p class="eyebrow">${esc(e.period)}</p><h2>${esc(e.role)}</h2><p class="lead">${esc(e.company)} · ${esc(e.location)}</p><ul>${e.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`,
    })),
  university: () =>
    C.education.map((e) => ({
      title: e.degree, sub: e.institution, badge: e.score, narrate: `${e.focus} ${e.achievement}`,
      html: `<p class="eyebrow">${esc(e.period)} · ${esc(e.score)}</p><h2>${esc(e.degree)}</h2><p class="lead">${esc(e.institution)}</p><p>${esc(e.focus)}</p><p>${esc(e.achievement)}</p>`,
    })),
  tent: () =>
    C.hackathons.map((h) => ({
      title: h.name, sub: h.organizer, badge: h.stack[0], narrate: h.line,
      html: `<p class="eyebrow">${esc(h.organizer)}</p><h2>${esc(h.name)}</h2><p class="lead">${esc(h.line)}</p><div class="chips">${h.stack.map((s) => `<span>${esc(s)}</span>`).join('')}</div>`,
    })),
  library: () =>
    C.writing.articles.map((a) => ({
      title: a.title, sub: `${a.tag} · ${a.date}`, badge: a.publication, narrate: a.summary,
      html: `<p class="eyebrow">${esc(a.tag)} · ${esc(a.publication)} · ${esc(a.date)}</p><h2>${esc(a.title)}</h2><p class="lead">${esc(a.summary)}</p><div class="row">${link(a.url, 'Read the article ↗', true)}</div>`,
    })),
  post: () => {
    const card = (title: string, sub: string, href: string, label: string, text: string): Exhibit => ({
      title, sub, narrate: text, html: `<p class="eyebrow">Contact</p><h2>${esc(title)}</h2><p class="lead">${esc(text)}</p><div class="row">${link(href, label, true)}</div>`,
    });
    return [
      card('Email', C.profile.email, `mailto:${C.profile.email}`, `✉ ${esc(C.profile.email)}`, C.contact.cta[0]),
      card('LinkedIn', 'linkedin.com/in/akushwaha-j', C.profile.linkedin, 'Open LinkedIn ↗', 'Connect with me and see my full career history.'),
      card('GitHub', 'github.com/Alok-Fusion', C.profile.github, 'Open GitHub ↗', 'The code behind the projects in this town.'),
      card('Medium', 'medium.com/@alokk9833', C.profile.medium, 'Open Medium ↗', C.writing.platformSubtext),
      card('Resume', 'One page, printable', '/#resume', 'Open resume', C.contact.cta[1]),
    ];
  },
};

const INTRO: Record<PlaceId, string> = {
  hall: 'Who I am, and the numbers I am proudest of.',
  lab: 'Where the research happens: my published paper and experiments that go deeper than a demo.',
  tower: 'The tallest building in town, for LLM and agent systems.',
  observatory: 'Looking closely at data: computer vision, classic ML, graphs and analytics.',
  arcade: 'Games you can play right now in your browser.',
  market: 'Full-stack products, from CRM tools to marketplaces.',
  workshop: 'Tools for developers, shipped as packages you can install today.',
  office: 'Where I have worked.',
  university: 'Where I studied.',
  tent: 'Things I built against the clock.',
  library: 'Articles I have written.',
  post: 'Ways to reach me. I reply to every message.',
};

const exhibitsCache = new Map<PlaceId, Exhibit[]>();
const exhibitsOf = (id: PlaceId) => {
  if (!exhibitsCache.has(id)) exhibitsCache.set(id, EXHIBITS[id]());
  return exhibitsCache.get(id)!;
};
const counts: Partial<Record<PlaceId, number>> = {};
for (const p of projects) counts[homeOf(p)] = (counts[homeOf(p)] ?? 0) + 1;

const chatter = [
  `Have you been to the Arcade? ${projects.filter((p) => homeOf(p) === 'arcade').map((p) => p.title).join(' and ')} are playable right now.`,
  `Alok's Legal-BERT + GNN paper was published in INDJCST ${C.research.year}. It's in the Research Lab.`,
  ...C.hero.stats.map((s) => `${s.label}: ${s.value}. Not bad, right?`),
  `${projects.length} projects live in this town. Click any building and step inside.`,
  `Hiring? The Post Office has Alok's email.`,
  ...C.about.quickFacts.map((f) => f.replace(/^\S+\s/, '') + '.'),
  'Try the moon button at the top for night mode.',
];

/* ------------------------------------------------------------------ */
/* What the guides say                                                */
/* ------------------------------------------------------------------ */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function greet(id: PlaceId) {
  const g = GUIDES[id];
  const n = exhibitsOf(id).length;
  return `<p>Hi! I'm <b>${esc(g.name)}</b>, ${esc(g.role)}. Welcome to the ${esc(placeOf(id).name)}! There ${n === 1 ? 'is' : 'are'} ${plural(n, 'thing', 'things')} to see in here.</p>
    <div class="gb"><button data-guide="start">Show me around ▸</button></div>`;
}

function lineText(id: PlaceId, i: number) {
  const e = exhibitsOf(id)[i];
  const n = exhibitsOf(id).length;
  const t = `<b>${esc(e.title)}</b>`;
  let line: string;
  if (id === 'office') line = `Alok worked here as ${t} at ${esc(e.sub)} (${esc(e.badge ?? '')}).`;
  else if (id === 'university') line = `${t} from ${esc(e.sub)}. Score: ${esc(e.badge ?? '')}.`;
  else if (id === 'tent') line = `${t}, run by ${esc(e.sub)}. Built against the clock!`;
  else if (id === 'library') line = `"${esc(e.title)}". It's about ${esc(e.sub.split('·')[0].trim())}.`;
  else if (id === 'post') line = `You can reach Alok on ${t}: ${esc(e.sub)}.`;
  else if (id === 'hall') line = i === 0 ? `This is Alok: ${esc(e.sub)}.` : `<b>${esc(e.big ?? '')}</b>: ${esc(e.title)}.`;
  else if (id === 'lab' && i === 0) line = `Our pride and joy: the <b>published paper</b> on ${esc(e.sub)}.`;
  else line = `This is ${t}: ${esc(e.sub)}.${e.badge === '● LIVE' ? ' You can try it live!' : e.badge ? ` Key stat: ${esc(e.badge)}.` : ''}`;
  void n;
  return line;
}

function lineFor(id: PlaceId, i: number) {
  const n = exhibitsOf(id).length;
  const line = lineText(id, i);
  const last = i === n - 1;
  return `<p>${line}</p><p class="gb-hint">The panel has the full story and links.</p>
    <div class="gb">${i > 0 ? '<button data-guide="prev">◂</button>' : ''}<button data-guide="${last ? 'done' : 'next'}">${last ? 'Finish ▸' : 'Next ▸'}</button></div>`;
}

function finale(id: PlaceId) {
  const k = TOUR.indexOf(id);
  const next = TOUR[(k + 1) % TOUR.length];
  return `<p>That's everything in the ${esc(placeOf(id).name)}! Where to next?</p>
    <div class="gb"><button data-guide="nextplace">${esc(placeOf(next).name)} ▸</button><button data-guide="town">Back to town</button></div>`;
}

const TIPS = [
  'Click any object in the room. They like being clicked!',
  'Drag to look around, scroll to zoom in.',
  'The panel on the right has every detail and link.',
  "Psst: there's a night mode. Try the moon button outside.",
  'Use the ← → keys to move between things.',
];
let tipIndex = 0;

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

document.getElementById('app')!.innerHTML = `
<canvas id="town" aria-label="3D town map of Alok's portfolio"></canvas>
<div id="labels"></div>
<div id="fade"></div>

<header class="bar">
  <a class="brand" href="/" data-blocker><span class="logo">AK</span><span><b>${esc(C.profile.name)}</b><small>AI/ML engineer · open to work</small></span></a>
  <div class="bar-right" data-blocker>
    <button id="exit-btn" class="btn small" hidden>⟵ Back to town</button>
    <button id="tour-btn" class="btn small primary"><span class="e">▶</span><span class="t"> Auto tour</span></button>
    <button id="time" class="btn small" aria-label="Time of day"><span class="e">🕒</span><span class="t"> Auto time</span></button>
    <details class="places weather-menu">
      <summary class="btn small"><span id="weather-now"></span> ▾</summary>
      <div>
        <button data-weather="auto"><b>🔄 Auto</b><span>Changes every half minute</span></button>
        ${(Object.keys(WEATHER_LABEL) as WeatherMode[]).map((k) => `<button data-weather="${k}"><b>${WEATHER_LABEL[k]}</b></button>`).join('')}
      </div>
    </details>
    <details class="places">
      <summary class="btn small">Map ▾</summary>
      <div>${PLACES.map((p) => `<button data-go="${p.id}"><b>${p.name}</b><span>${esc(C.hero.signs[p.id])}</span></button>`).join('')}
        <hr />
        <button id="full-tour"><b>▶ Full tour</b><span>Every project and detail, about 6 minutes</span></button>
        <a class="menu-link" href="/"><b>Main portfolio</b><span>Everything on one page</span></a></div>
    </details>
    <a class="btn small" href="/#resume" id="resume-btn"><span class="e">📄</span><span class="t"> Resume</span></a>
    <button class="btn small primary hire-open" id="hire-btn"><span class="e">✉</span><span class="t"> Hire me</span></button>
  </div>
</header>

<section id="welcome" class="card hero" data-blocker>
  <div class="hero-meta">
    <span class="avail"><i></i>${esc(C.hero.badge)}</span>
    <span class="where">📍 ${esc(C.profile.location)} · Immediate joiner</span>
  </div>
  <h1>${esc(C.profile.name)}</h1>
  <p class="role"><span id="role-rot">${esc(C.hero.roles[0])}</span></p>
  <p class="pitch">${esc(C.hero.tagline)}</p>
  <p class="ml-title">Machine learning results <span>click one to see it</span></p>
  <div class="proof">${C.hero.mlResults.map((r) => `<button type="button" data-ml="${esc(r.project)}"><b>${esc(r.value)}</b><span>${esc(r.metric)}</span><strong>${esc(r.project)} →</strong><small>${esc(r.note)}</small></button>`).join('')}</div>
  <p class="ml-more">25+ shipped projects · 1 published paper · MSc CGPA 8.57</p>
  <button type="button" class="worked" id="worked"><em>Worked at</em>${C.hero.workedAt.map((n) => `<span>${esc(n)}</span>`).join('')}</button>
  <div class="row cta-row">
    <button id="start-tour" class="btn primary big">▶ Guided tour of my work · 90 s</button>
    <button class="btn big hire-open">✉ Hire me</button>
    <button id="explore" class="btn big ghost">Explore ›</button>
  </div>
  <p class="tip">Step inside any building to see the work behind the numbers.</p>
</section>

<dialog id="hire" class="hire">
  <button class="close" id="hire-close" aria-label="Close">×</button>
  <p class="eyebrow">Let's talk</p>
  <h2>Hire ${esc(C.profile.name.split(' ')[0])}</h2>
  <p class="sub">${esc(C.contact.cta[0])}</p>
  <a class="hrow primary" href="mailto:${esc(C.profile.email)}"><i>✉</i><span><b>Email me</b><small>${esc(C.profile.email)}</small></span><em>→</em></a>
  <button class="hrow" id="copy-mail"><i>⧉</i><span><b>Copy email address</b><small>Paste it anywhere</small></span><em id="copy-state">Copy</em></button>
  <a class="hrow" href="${esc(C.profile.linkedin)}" target="_blank" rel="noopener"><i>in</i><span><b>LinkedIn</b><small>linkedin.com/in/akushwaha-j</small></span><em>↗</em></a>
  <a class="hrow" href="${esc(C.profile.github)}" target="_blank" rel="noopener"><i>⌥</i><span><b>GitHub</b><small>github.com/Alok-Fusion</small></span><em>↗</em></a>
  <a class="hrow" href="/#resume"><i>📄</i><span><b>Resume</b><small>One page, printable</small></span><em>→</em></a>
</dialog>

<aside id="panel" class="card" data-blocker hidden aria-live="polite">
  <div class="panel-head">
    <div><p class="eyebrow" id="p-section"></p><h2 id="p-title"></h2></div>
    <button class="close" id="p-close" aria-label="Close">×</button>
  </div>
  <div class="panel-body" id="p-body"></div>
  <div class="panel-foot">
    <button class="btn small" id="p-prev">← Prev</button>
    <span id="p-step"></span>
    <button class="btn small primary" id="p-next">Next →</button>
  </div>
</aside>

<div id="tourbar" class="card" data-blocker hidden>
  <div class="tb-head"><span id="tb-stop"></span><span id="tb-count"></span></div>
  <div class="tb-prog"><i id="tb-fill"></i></div>
  <p id="tb-caption"></p>
  <div class="tb-ctl">
    <button id="tb-prev" class="btn small" aria-label="Previous">◀</button>
    <button id="tb-play" class="btn small primary" aria-label="Pause tour">⏸ Pause</button>
    <button id="tb-next" class="btn small" aria-label="Next">▶</button>
    <button id="tb-voice" class="btn small" aria-label="Voice narration">🔇 Voice</button>
    <button id="tb-end" class="btn small ghost">✕ End</button>
  </div>
</div>
<div id="toast" class="card" data-blocker hidden>
  <p id="toast-text"></p>
  <div class="row"><button class="btn small primary hire-open">✉ Hire me</button><button id="toast-full" class="btn small">Full tour</button><button id="toast-again" class="btn small">↻ Quick again</button><button id="toast-ok" class="btn small">Explore</button></div>
</div>

<noscript><p class="card">This town needs JavaScript. <a href="/">Open the main portfolio</a>.</p></noscript>`;

const $ = (id: string) => document.getElementById(id)!;
const panel = $('panel');
const welcome = $('welcome');
const body = $('p-body');
const prevBtn = $('p-prev') as HTMLButtonElement;
const nextBtn = $('p-next') as HTMLButtonElement;

let town: Town | null = null;
const interiors = new Map<PlaceId, Interior>();

/** What the visitor is looking at right now. */
let state: { place: PlaceId | null; inside: boolean; item: number } = { place: null, inside: false, item: -1 };

function interiorOf(id: PlaceId) {
  if (!interiors.has(id)) interiors.set(id, new Interior(id, placeOf(id).name, exhibitsOf(id), $('labels')));
  return interiors.get(id)!;
}

function itemList(id: PlaceId) {
  return `<div class="items">${exhibitsOf(id)
    .map((e, i) => `<button class="item" data-item="${i}">${e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy" />` : `<i>${esc((e.big ?? e.title).slice(0, 4))}</i>`}<span><b>${esc(e.title)}</b><small>${esc(e.sub || e.badge || '')}</small></span><em>→</em></button>`)
    .join('')}</div>`;
}

function render() {
  const { place, inside, item } = state;
  $('exit-btn').hidden = !inside;
  if (!place) {
    panel.hidden = true;
    return;
  }
  const p = placeOf(place);
  const ex = exhibitsOf(place);
  welcome.classList.add('gone');
  panel.hidden = false;
  panel.classList.toggle('inside', inside);

  if (!inside) {
    $('p-section').textContent = `${p.section}${counts[place] ? ` · ${counts[place]} projects` : ''}`;
    $('p-title').textContent = p.name;
    body.innerHTML = `<p class="lead">${INTRO[place]}</p>
      <button class="btn primary big" id="go-in">🚪 Step inside the ${esc(p.name)}</button>
      <p class="mini">Inside: ${ex.length} ${ex.length === 1 ? 'thing' : 'things'} to look at</p>${itemList(place)}`;
    const k = TOUR.indexOf(place);
    $('p-step').textContent = `Stop ${k + 1} of ${TOUR.length}`;
    prevBtn.disabled = k === 0;
    prevBtn.textContent = '← Prev stop';
    nextBtn.textContent = k === TOUR.length - 1 ? 'Back to map' : `Next: ${placeOf(TOUR[k + 1]).name} →`;
  } else if (item < 0) {
    $('p-section').textContent = `Inside · ${ex.length} to explore`;
    $('p-title').textContent = p.name;
    body.innerHTML = `<p class="lead">${INTRO[place]}</p><p class="mini">Click anything in the room, or pick from the list.</p>${itemList(place)}
      <button class="btn" id="go-out">⟵ Back to town</button>`;
    $('p-step').textContent = 'Room view';
    prevBtn.disabled = true;
    prevBtn.textContent = '← Prev';
    nextBtn.textContent = 'Start looking →';
  } else {
    const e = ex[item];
    $('p-section').textContent = `${p.name} · ${item + 1} of ${ex.length}`;
    $('p-title').textContent = e.title;
    body.innerHTML = `<button class="back" id="go-room">← Back to the room</button>${e.html}`;
    $('p-step').textContent = `${item + 1} / ${ex.length}`;
    prevBtn.disabled = false;
    prevBtn.textContent = item === 0 ? '← Room' : '← Prev';
    nextBtn.textContent = item === ex.length - 1 ? 'Back to town ⟶' : 'Next →';
  }
  body.scrollTop = 0;
  panel.classList.remove('pop');
  void panel.offsetWidth;
  panel.classList.add('pop');
}

/* ------------------------------ navigation ------------------------------ */

function visit(id: PlaceId | null) {
  if (state.inside) {
    leave().then(() => visit(id));
    return;
  }
  state = { place: id, inside: false, item: -1 };
  if (town) town.select(id);
  render();
}

async function goInside(id: PlaceId, item = -1) {
  state = { place: id, inside: true, item };
  render();
  const room = interiorOf(id);
  room.say(item >= 0 ? lineFor(id, item) : greet(id));
  if (town) await town.enter(room, item);
  if (item >= 0) room.activate(item);
}

async function leave() {
  if (!state.inside) return;
  const place = state.place;
  state = { place, inside: false, item: -1 };
  render();
  if (town) await town.exit();
}

function look(item: number) {
  state.item = item;
  town?.focusExhibit(item);
  const room = state.place ? interiors.get(state.place) : null;
  if (room && state.place) {
    if (item >= 0) {
      room.say(lineFor(state.place, item));
      room.activate(item);
    } else room.say(greet(state.place));
  }
  render();
}

function guideAction(action: string) {
  const { place, item } = state;
  if (!place) return;
  const n = exhibitsOf(place).length;
  if (action === 'start') look(0);
  else if (action === 'next') look(Math.min(n - 1, item + 1));
  else if (action === 'prev') look(Math.max(0, item - 1));
  else if (action === 'done') {
    blip([784, 988, 1175], 0.1);
    interiors.get(place)?.say(finale(place));
  } else if (action === 'town') leave();
  else if (action === 'nextplace') {
    const next = TOUR[(TOUR.indexOf(place) + 1) % TOUR.length];
    leave().then(() => goInside(next));
  }
}

body.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const it = t.closest<HTMLElement>('[data-item]');
  if (it && state.place) {
    const i = Number(it.dataset.item);
    if (state.inside) look(i);
    else goInside(state.place, i);
    return;
  }
  if (t.closest('#go-in') && state.place) goInside(state.place);
  if (t.closest('#go-out')) leave();
  if (t.closest('#go-room')) look(-1);
  const goto = t.closest<HTMLElement>('[data-goto]');
  if (goto) leave().then(() => goInside(goto.dataset.goto as PlaceId));
});

$('labels').addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const g = t.closest<HTMLElement>('[data-guide]');
  if (g && state.inside) return guideAction(g.dataset.guide!);
  const l = t.closest<HTMLElement>('.ex-label');
  if (l && state.inside) look(Number(l.dataset.item));
});

nextBtn.addEventListener('click', () => {
  const { place, inside, item } = state;
  if (!place) return;
  if (!inside) {
    const k = TOUR.indexOf(place);
    visit(k >= TOUR.length - 1 ? null : TOUR[k + 1]);
  } else if (item < exhibitsOf(place).length - 1) look(item + 1);
  else leave();
});
prevBtn.addEventListener('click', () => {
  const { place, inside, item } = state;
  if (!place) return;
  if (!inside) {
    const k = TOUR.indexOf(place);
    if (k > 0) visit(TOUR[k - 1]);
  } else if (item >= 0) look(item - 1);
});
$('p-close').addEventListener('click', () => (state.inside ? (state.item >= 0 ? look(-1) : leave()) : visit(null)));
$('exit-btn').addEventListener('click', () => leave());
for (const id of ['start-tour', 'tour-btn']) $(id).addEventListener('click', () => runTour(0));
$('explore').addEventListener('click', () => welcome.classList.add('gone'));
$('worked').addEventListener('click', () => quickEnter('office'));
document.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((b) =>
  b.addEventListener('click', () => {
    (b.closest('details') as HTMLDetailsElement).open = false;
    quickEnter(b.dataset.go as PlaceId);
  }),
);
const TIMES = ['auto', 'day', 'night'] as const;
const TIME_LABEL = { auto: ['🕒', 'Auto time'], day: ['☀️', 'Day'], night: ['🌙', 'Night'] } as const;
$('time').addEventListener('click', () => {
  if (!town) return;
  const next = TIMES[(TIMES.indexOf(town.mode) + 1) % TIMES.length];
  town.setTime(next);
  $('time').innerHTML = `<span class="e">${TIME_LABEL[next][0]}</span><span class="t"> ${TIME_LABEL[next][1]}</span>`;
});
window.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).closest?.('input,textarea')) return;
  if (tour.on) return;
  if (e.key === 'Escape') $('p-close').click();
  if (!state.place) return;
  if (e.key === 'ArrowRight') nextBtn.click();
  if (e.key === 'ArrowLeft' && !prevBtn.disabled) prevBtn.click();
  if (e.key === 'Enter' && !state.inside && !(e.target as HTMLElement).closest?.('button,a')) goInside(state.place);
});

/* ------------------------------ one-click entry ------------------------------ */

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Click a building: fly there and walk straight in. */
async function quickEnter(id: PlaceId, item = -1) {
  stopTour();
  if (state.inside) await leave();
  visit(id);
  await sleep(1300);
  if (state.place === id && !state.inside) goInside(id, item);
}

/** The ML results on the welcome card go straight to that project's exhibit. */
document.querySelectorAll<HTMLButtonElement>('[data-ml]').forEach((b) =>
  b.addEventListener('click', () => {
    const p = projects.find((x) => x.title === b.dataset.ml);
    if (!p) return;
    const id = homeOf(p);
    quickEnter(id, exhibitsOf(id).findIndex((e) => e.title === p.title));
  }),
);

/* ------------------------------ automated tour ------------------------------ */

const tour = { on: false, token: 0, paused: false, voice: false, cmd: null as null | 'next' | 'prev' };
const tourbar = $('tourbar');
const toast = $('toast');

const plain = (html: string) => {
  const d = document.createElement('div');
  d.innerHTML = html;
  return (d.textContent ?? '').replace(/\s+/g, ' ').trim();
};

/** Waits `ms` of unpaused time; ends early when the tour is stopped or the visitor skips. */
function wait(ms: number, my: number) {
  return new Promise<void>((res) => {
    let acc = 0;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      if (!tour.paused) acc += now - last;
      last = now;
      if (my !== tour.token || tour.cmd || acc >= ms) {
        clearInterval(id);
        res();
      }
    }, 60);
  });
}

function speak(text: string, my: number) {
  return new Promise<void>((res) => {
    if (!tour.voice || !('speechSynthesis' in window)) return res();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.03;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(id);
      res();
    };
    u.onend = u.onerror = finish;
    const id = setInterval(() => {
      if (my !== tour.token || tour.cmd) {
        window.speechSynthesis.cancel();
        finish();
      }
    }, 150);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  });
}

/** Show the text, then hold for reading time (or until the voice has finished). */
async function dwell(text: string, my: number, min = 3600, max = 9500) {
  const ms = tour.voice ? 1500 : Math.min(max, Math.max(min, 1400 + text.length * 40));
  await Promise.all([wait(ms, my), speak(text, my)]);
}

function setBar(k: number, i: number, n: number, text: string) {
  $('tb-stop').textContent = `Stop ${k + 1} of ${TOUR.length} · ${placeOf(TOUR[k]).name}`;
  $('tb-count').textContent = i >= 0 ? `${i + 1} / ${n}` : '';
  $('tb-caption').textContent = text;
  ($('tb-fill') as HTMLElement).style.width = `${((k + (i + 1) / (n + 1)) / TOUR.length) * 100}%`;
}

function endTour() {
  tour.on = false;
  tour.paused = false;
  tour.cmd = null;
  tourbar.hidden = true;
  document.body.classList.remove('touring');
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function stopTour() {
  if (!tour.on) return;
  tour.token++;
  endTour();
}

/** The quick tour: one highlight per building, straight from room to room (about 90 seconds). */
async function runQuick(my: number, from: number) {
  let k = from;
  while (k < TOUR.length && my === tour.token) {
    const id = TOUR[k];
    const place = placeOf(id);
    tour.cmd = null;
    setBar(k, 0, 1, `${place.name} with ${GUIDES[id].name}`);
    await goInside(id, 0);
    if (my !== tour.token) return;
    const e = exhibitsOf(id)[0];
    const lead = plain(lineText(id, 0));
    const more = (e.narrate ?? '').split(/(?<=[.!?])\s/)[0].slice(0, 150);
    setBar(k, 0, 1, lead);
    await dwell(`${lead} ${more}`, my, 3600, 6000);
    if (my !== tour.token) return;
    if (tour.cmd === 'prev') {
      tour.cmd = null;
      k = Math.max(0, k - 1);
      continue;
    }
    tour.cmd = null;
    k++;
  }
  if (my !== tour.token) return;
  endTour();
  await leave();
  visit(null);
  $('toast-text').textContent = "That's the quick tour! Want every project and detail, or would you rather explore on your own?";
  toast.hidden = false;
}

async function runTour(from = 0, mode: 'quick' | 'full' = 'quick') {
  stopTour();
  toast.hidden = true;
  const my = ++tour.token;
  tour.on = true;
  tour.paused = false;
  tour.cmd = null;
  document.body.classList.add('touring');
  tourbar.hidden = false;
  welcome.classList.add('gone');
  $('tb-play').textContent = '⏸ Pause';
  if (mode === 'quick') return runQuick(my, from);
  if (state.inside) await leave();
  let k = from;
  while (k < TOUR.length && my === tour.token) {
    const id = TOUR[k];
    const place = placeOf(id);
    const guide = GUIDES[id];
    const intro = `${place.name}: ${INTRO[id]}`;
    setBar(k, -1, 0, intro);
    visit(id);
    await dwell(intro, my, 3000, 6500);
    if (my !== tour.token) return;
    if (tour.cmd === 'prev') {
      tour.cmd = null;
      k = Math.max(0, k - 1);
      continue;
    }
    tour.cmd = null;
    await goInside(id);
    if (my !== tour.token) return;
    const n = exhibitsOf(id).length;
    const hello = `Hi, I'm ${guide.name}, ${guide.role}. Welcome to the ${place.name}! There ${n === 1 ? 'is' : 'are'} ${plural(n, 'thing', 'things')} to see in here.`;
    setBar(k, -1, n, hello);
    await dwell(hello, my, 3200, 7000);
    let back = false;
    for (let i = 0; i < n; i++) {
      if (my !== tour.token) return;
      const e = exhibitsOf(id)[i];
      tour.cmd = null;
      look(i);
      const text = `${plain(lineText(id, i))} ${e.narrate ?? ''}`.trim();
      setBar(k, i, n, plain(lineText(id, i)));
      await dwell(text, my);
      if (my !== tour.token) return;
      if (tour.cmd === 'prev') {
        tour.cmd = null;
        if (i === 0) {
          back = true;
          break;
        }
        i -= 2;
        continue;
      }
      tour.cmd = null;
    }
    if (my !== tour.token) return;
    await leave();
    if (my !== tour.token) return;
    k = back ? Math.max(0, k - 1) : k + 1;
  }
  if (my !== tour.token) return;
  endTour();
  visit(null);
  $('toast-text').textContent = "That's the whole town! Click any building to look around again, or let me show you once more.";
  toast.hidden = false;
}

$('tb-prev').addEventListener('click', () => (tour.cmd = 'prev'));
$('tb-next').addEventListener('click', () => (tour.cmd = 'next'));
$('tb-play').addEventListener('click', () => {
  tour.paused = !tour.paused;
  $('tb-play').textContent = tour.paused ? '▶ Resume' : '⏸ Pause';
  if ('speechSynthesis' in window) tour.paused ? window.speechSynthesis.pause() : window.speechSynthesis.resume();
});
$('tb-voice').addEventListener('click', () => {
  tour.voice = !tour.voice;
  $('tb-voice').textContent = tour.voice ? '🔊 Voice' : '🔇 Voice';
  if (!tour.voice && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});
$('tb-end').addEventListener('click', () => {
  stopTour();
  visit(null);
});
$('toast-again').addEventListener('click', () => runTour(0, 'quick'));
$('toast-full').addEventListener('click', () => runTour(0, 'full'));
$('full-tour').addEventListener('click', () => {
  ($('full-tour').closest('details') as HTMLDetailsElement).open = false;
  runTour(0, 'full');
});
$('toast-ok').addEventListener('click', () => (toast.hidden = true));
// the visitor takes over: any real click in the scene or panel ends the tour
for (const sel of ['#town', '#labels', '#panel']) {
  document.querySelector(sel)!.addEventListener('pointerdown', (e) => {
    if (tour.on && e.isTrusted) stopTour();
  }, true);
}
window.addEventListener('keydown', (e) => {
  if (!tour.on) return;
  if (e.key === 'Escape') stopTour();
  else if (e.key === ' ') {
    e.preventDefault();
    $('tb-play').click();
  } else if (e.key === 'ArrowRight') tour.cmd = 'next';
  else if (e.key === 'ArrowLeft') tour.cmd = 'prev';
});

/* ------------------------------ hiring ------------------------------ */

const hireDlg = $('hire') as HTMLDialogElement;
document.querySelectorAll('.hire-open').forEach((b) => b.addEventListener('click', () => hireDlg.showModal()));
$('hire-close').addEventListener('click', () => hireDlg.close());
hireDlg.addEventListener('click', (e) => {
  if (e.target === hireDlg) hireDlg.close();
});
$('copy-mail').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(C.profile.email);
    $('copy-state').textContent = 'Copied ✓';
  } catch {
    $('copy-state').textContent = C.profile.email;
  }
  setTimeout(() => ($('copy-state').textContent = 'Copy'), 2200);
});

// the headline role changes every few seconds
(() => {
  const el = $('role-rot');
  let n = 0;
  setInterval(() => {
    if (document.hidden) return;
    el.classList.add('swap');
    setTimeout(() => {
      n = (n + 1) % C.hero.roles.length;
      el.textContent = C.hero.roles[n];
      el.classList.remove('swap');
    }, 280);
  }, 2800);
})();

/* ------------------------------ boot ------------------------------ */

if (webglAvailable()) {
  const fonts = ['800 64px "Bricolage Grotesque"', '400 16px Manrope', '700 16px Manrope'];
  Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2000))]).then(() => {
    town = new Town($('town') as HTMLCanvasElement, $('labels'), C.hero.signs);
    town.chatter = chatter;
    if (import.meta.env.DEV) (window as unknown as { __town: Town }).__town = town;
    town.onSelect = (id) => {
      if (state.inside) return;
      if (id !== state.place) {
        state = { place: id, inside: false, item: -1 };
        render();
      }
    };
    town.onExhibit = (i) => look(i);
    town.onBuilding = quickEnter;
    const showWeather = (mode: WeatherMode, auto: boolean) => {
      const [emoji, ...name] = WEATHER_LABEL[mode].split(' ');
      $('weather-now').innerHTML = `<span class="e">${emoji}</span><span class="t"> ${name.join(' ')}${auto ? ' · auto' : ''}</span>`;
    };
    town.weather.onChange = showWeather;
    showWeather(town.weather.mode, town.weather.auto);
    document.querySelectorAll<HTMLButtonElement>('[data-weather]').forEach((b) =>
      b.addEventListener('click', () => {
        (b.closest('details') as HTMLDetailsElement).open = false;
        town!.setWeather(b.dataset.weather as WeatherMode | 'auto');
        if (b.dataset.weather === 'auto') showWeather(town!.weather.mode, true);
      }),
    );
    town.onGuide = () => {
      const room = state.place ? interiors.get(state.place) : null;
      if (!room) return;
      blip([660, 880], 0.08);
      room.say(`<p>${TIPS[tipIndex++ % TIPS.length]}</p>`);
    };
    document.body.classList.add('ready');
    town.intro();
  });
} else {
  document.body.classList.add('no-webgl');
}
