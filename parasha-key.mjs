// Match an editorial card to the same parasha string the visitor sees.
const aliases = new Map([
  ['בהעלתך', 'בהעלותך'],
  ['שלח', 'שלח לך'],
  ['קרח', 'קורח'],
  ['פנחס', 'פינחס'],
  ['בחוקתי', 'בחקתי'],
  ['תצווה', 'תצוה'],
]);

export function parashaKey(label) {
  const normalized = String(label ?? '')
    .normalize('NFKD')
    .replace(/\p{Mark}|\p{Cf}/gu, '')
    .replace(/[\p{Dash_Punctuation}]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(/^פרשת השבוע\s*:\s*/u, '')
    .replace(/^פרשת /u, '');
  return aliases.get(normalized) || normalized;
}

export function parashaCard(label, entries) {
  const key = parashaKey(label);
  if (!key || !entries || !Object.hasOwn(entries, key)) return null;
  return entries[key];
}

const israelDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
});

// A site week starts on Sunday in Israel; Shabbat itself still shows its reading.
export function israelShabbat(now) {
  const parts = Object.fromEntries(israelDateFormat.formatToParts(now)
    .map(({type, value}) => [type, value]));
  const day = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day));
  day.setUTCDate(day.getUTCDate() + 6 - day.getUTCDay());
  return day.toISOString().slice(0, 10);
}

export function weeklyTeaching(now, schedule, approved) {
  const date = israelShabbat(now);
  if (!schedule?.weeks || !Object.hasOwn(schedule.weeks, date)) return { known: false, date };
  const label = schedule.weeks[date];
  const entry = approved && Object.hasOwn(approved, date) ? approved[date] : null;
  const accepted = label && entry?.approved === true && parashaKey(entry.parasha) === parashaKey(label)
      && typeof entry.title === 'string' && entry.title.trim()
      && Array.isArray(entry.paragraphs) && entry.paragraphs.length
      && entry.paragraphs.every(p => typeof p === 'string' && p.trim())
      && typeof entry.citation === 'string' && entry.citation.trim()
      && isSourceUrl(entry.sourceUrl);
  return { known: true, date, label, entry: accepted ? entry : null };
}

function isSourceUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password
      && (['www.chabadlibrary.org', 'www.chabad.org.il'].includes(parsed.hostname)
        || parsed.href === 'https://pnimi.org/toc/1601520058');
  } catch {
    return false;
  }
}
