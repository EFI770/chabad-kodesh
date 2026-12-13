export function israelDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const get = key => parts.find(part => part.type === key).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function parsePinnedEvent(config, today = israelDate()) {
  if (config?.enabled !== true) return null;
  const title = typeof config.title === 'string' ? config.title.trim() : '';
  const schedule = typeof config.schedule === 'string' ? config.schedule.trim() : '';
  if (!title || title.length > 100 || !schedule || schedule.length > 80) return null;
  const note = typeof config.note === 'string' ? config.note.trim() : '';
  const change = config.override;
  if (change && /^\d{4}-\d{2}-\d{2}$/.test(change.from) && /^\d{4}-\d{2}-\d{2}$/.test(change.through) &&
      today >= change.from && today <= change.through && typeof change.schedule === 'string' &&
      change.schedule.trim() && change.schedule.trim().length <= 80) {
    return { title, schedule: change.schedule.trim(), note: typeof change.note === 'string' ? change.note.trim() : note };
  }
  return { title, schedule, note };
}

export function parsePinnedEvents(config, today = israelDate()) {
  return (Array.isArray(config?.events) ? config.events : [config]).slice(0, 2)
    .map(event => parsePinnedEvent(event, today)).filter(Boolean);
}

export async function loadPinnedEvent(fetcher = fetch) {
  try {
    const response = await fetcher(new URL('./data/pinned-event.json', import.meta.url), { cache: 'no-store' });
    if (!response.ok) return [];
    return parsePinnedEvents(await response.json());
  } catch {
    return [];
  }
}

async function showPinnedEvent(doc) {
  const banner = doc.getElementById('pinnedEvent');
  if (!banner) return;
  const events = await loadPinnedEvent();
  const items = doc.getElementById('pinnedEventItems');
  items.replaceChildren();
  for (const event of events) {
    const item = doc.createElement('div');
    item.className = 'pinned-event-item';
    function append(tag, role, text) {
      const node = doc.createElement(tag);
      node.className = `pinned-event-${role}`;
      node.textContent = text;
      item.append(node);
    }
    append('strong', 'title', event.title);
    append('bdi', 'schedule', event.schedule);
    if (event.note) append('span', 'note', event.note);
    items.append(item);
  }
  banner.hidden = !events.length;
  doc.body.classList.toggle('has-pinned-event', Boolean(events.length));
  if (!events.length || banner.dataset.observed) return;
  banner.dataset.observed = 'true';
  const header = banner.closest('header');
  const updateOffset = () => doc.documentElement.style.setProperty('--event-sticky-height', `${header.offsetHeight}px`);
  updateOffset();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(updateOffset).observe(header);
}

if (typeof document !== 'undefined' && document.getElementById('pinnedEvent')) {
  let pending;
  const refresh = () => pending ||= showPinnedEvent(document).finally(() => { pending = null; });
  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('online', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 5 * 60 * 1000);
}
