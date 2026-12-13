import { parsePinnedEvents } from './pinned-event.mjs?v=3';
const get = name => document.getElementById(name);
const elements = new Map();
const statuses = get('status');
const editor = get('editor');
const known = [['tanya', 'לימוד תניא'], ['gemara', 'לימוד גמרא יומי']];

function makeForm(data) {
  for (const [id, label] of known) {
    const event = data.events.find(item => item.id === id);
    if (!event) throw Error('Missing event');
    const fragment = get('eventFields').content.cloneNode(true);
    fragment.querySelector('legend').textContent = label;
    const fields = Object.fromEntries([...fragment.querySelectorAll('[data-field]')].map(input => [input.dataset.field, input]));
    fields.enabled.checked = event.enabled === true;
    for (const key of ['title', 'schedule', 'note']) fields[key].value = event[key] || '';
    const change = event.override;
    if (change) {
      fields.temporary.checked = true;
      fragment.querySelector('details').open = true;
      fields.from.value = change.from;
      fields.through.value = change.through;
      fields.changeSchedule.value = change.schedule;
      fields.changeNote.value = change.note || '';
    }
    elements.set(id, fields);
    get('fields').append(fragment);
  }
}

function draft() {
  return { events: Array.from(elements, ([id, fields]) => {
    const value = key => fields[key].value.trim();
    const enabled = fields.enabled.checked;
    fields.title.required = enabled;
    fields.schedule.required = enabled;
    const event = { id, enabled, title: value('title'), schedule: value('schedule'), note: value('note') };
    const temporary = fields.temporary.checked;
    for (const key of ['from', 'through', 'changeSchedule']) fields[key].required = temporary;
    fields.through.min = temporary ? value('from') : '';
    if (temporary) event.override = { from: value('from'), through: value('through'), schedule: value('changeSchedule'), note: value('changeNote') };
    return event;
  }) };
}

function update() {
  const data = draft();
  const preview = get('preview');
  preview.replaceChildren();
  const events = parsePinnedEvents(data);
  for (const { title, schedule, note } of events) {
    const group = document.createElement('div');
    group.className = 'preview-event';
    const name = document.createElement('strong');
    name.textContent = title;
    const when = document.createElement('p');
    when.textContent = schedule;
    group.append(name, when);
    if (note) {
      const message = document.createElement('p');
      message.textContent = note;
      group.append(message);
    }
    preview.append(group);
  }
  if (!events.length) preview.textContent = 'אין שיעורים להצגה היום.';
  get('copyText').value = editor.checkValidity() ? JSON.stringify(data, null, 2) + '\n' : '';
}

async function init() {
  try {
    const response = await fetch('./data/pinned-event.json', { cache: 'no-store' });
    if (!response.ok) throw Error('Read failed');
    makeForm(await response.json());
    editor.hidden = false;
    statuses.textContent = '';
    update();
  } catch {
    statuses.textContent = 'לא הצלחנו לטעון את השיעורים. נסו לרענן את הדף לפני העריכה.';
  }
}
editor.addEventListener('input', update);
editor.addEventListener('submit', async event => {
  event.preventDefault();
  if (!editor.reportValidity()) return;
  update();
  try {
    await navigator.clipboard.writeText(get('copyText').value);
    statuses.textContent = 'העדכון הועתק. עכשיו פתחו את GitHub כדי לשמור אותו.';
  } catch {
    get('manual').open = true;
    get('copyText').select();
    statuses.textContent = 'העתיקו ידנית את הטקסט המסומן, ואז פתחו את GitHub.';
  }
});
init();
