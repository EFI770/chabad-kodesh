import { weeklyTeaching } from './parasha-key.mjs';

const section = document.getElementById('weeklyTeaching');
const heading = document.getElementById('parashaLine');
let originalHeading;

async function json(path) {
  const response = await fetch(path, {cache:'no-store', signal:AbortSignal.timeout(5000)});
  if (!response.ok) throw new Error(path);
  return response.json();
}

let running = false;
async function update() {
  if (running) return;
  running = true;
  try {
    const [schedule, approved] = await Promise.all([
      json('./data/israel-parasha-schedule.json').catch(() => null),
      json('./data/approved-parasha-teachings.json').catch(() => null),
    ]);
    const view = weeklyTeaching(new Date(), schedule, approved);
    section.hidden = !view.entry;
    if (view.known) {
      originalHeading ??= heading.textContent;
      heading.dataset.weeklyCalendar = 'active';
      heading.textContent = view.label ? `פרשת השבוע: ${view.label.replace(/^פרשת /u, '')}` : '';
    } else if (heading.dataset.weeklyCalendar) {
      delete heading.dataset.weeklyCalendar;
      heading.textContent = originalHeading || '';
    }
    if (!view.entry) return;
    const {title, paragraphs, citation, sourceUrl} = view.entry;
    document.getElementById('weeklyTeachingTitle').textContent = title;
    document.getElementById('weeklyTeachingBody').replaceChildren(...paragraphs.map(paragraph => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      return p;
    }));
    document.getElementById('weeklyTeachingCitation').textContent = citation;
    document.getElementById('weeklyTeachingSource').href = sourceUrl;
  } finally {
    running = false;
  }
}

update();
window.addEventListener('pageshow', update);
window.addEventListener('online', update);
document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
setInterval(() => { if (!document.hidden) update(); }, 5 * 60 * 1000);
