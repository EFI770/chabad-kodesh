export function parsePinnedEvent(config) {
  if (config?.enabled !== true) return null;
  const title = typeof config.title === 'string' ? config.title.trim() : '';
  const schedule = typeof config.schedule === 'string' ? config.schedule.trim() : '';
  if (!title || title.length > 100 || !schedule || schedule.length > 80) return null;
  const note = typeof config.note === 'string' ? config.note.trim() : '';
  return { title, schedule, note };
}

export async function loadPinnedEvent(fetcher = fetch) {
  try {
    const response = await fetcher(new URL('./data/pinned-event.json', import.meta.url), { cache: 'no-store' });
    if (!response.ok) return null;
    return parsePinnedEvent(await response.json());
  } catch {
    return null;
  }
}

async function showPinnedEvent(doc) {
  const banner = doc.getElementById('pinnedEvent');
  if (!banner) return;
  const event = await loadPinnedEvent();
  if (!event) return;

  doc.getElementById('pinnedEventTitle').textContent = event.title;
  doc.getElementById('pinnedEventSchedule').textContent = event.schedule;
  const note = doc.getElementById('pinnedEventNote');
  note.textContent = event.note;
  note.hidden = !event.note;
  banner.hidden = false;
  const header = banner.closest('header');
  const updateOffset = () => doc.documentElement.style.setProperty('--event-sticky-height', `${header.offsetHeight}px`);
  updateOffset();
  doc.body.classList.add('has-pinned-event');
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(updateOffset).observe(header);
}

if (typeof document !== 'undefined') showPinnedEvent(document);
