export function parsePinnedEvent(config) {
  if (config?.enabled !== true) return null;
  const title = typeof config.title === 'string' ? config.title.trim() : '';
  const schedule = typeof config.schedule === 'string' ? config.schedule.trim() : '';
  if (!title || title.length > 100 || !schedule || schedule.length > 80) return null;
  const note = typeof config.note === 'string' ? config.note.trim() : '';
  return { title, schedule, note };
}

export function parsePinnedEvents(config) {
  return (Array.isArray(config?.events) ? config.events : [config]).slice(0, 2)
    .map(parsePinnedEvent).filter(Boolean);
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
  if (!events.length) return;

  const items = doc.getElementById('pinnedEventItems');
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
  banner.hidden = false;
  const header = banner.closest('header');
  const updateOffset = () => doc.documentElement.style.setProperty('--event-sticky-height', `${header.offsetHeight}px`);
  updateOffset();
  doc.body.classList.add('has-pinned-event');
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(updateOffset).observe(header);
}

if (typeof document !== 'undefined') showPinnedEvent(document);
