const KEY = 'chores.v1';
const $ = id => document.getElementById(id);
const today = () => {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const validTask = t => t && typeof t.id === 'string' && typeof t.name === 'string' &&
  Number.isInteger(t.every) && t.every > 0 && t.every < 1000 &&
  ['day', 'week', 'month'].includes(t.unit) && /^\d{4}-\d{2}-\d{2}$/.test(t.due) &&
  !isNaN(Date.parse(t.due));

let tasks = [];
try { tasks = JSON.parse(localStorage.getItem(KEY) || '[]').filter(validTask); } catch (e) {}
let editing = null;

function save() {
  localStorage.setItem(KEY, JSON.stringify(tasks));
  render();
}

function button(text, onClick, plain) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  if (plain) b.className = 'plain';
  b.onclick = onClick;
  return b;
}

function item(t, now) {
  const li = document.createElement('li');
  const late = Chores.daysBetween(t.due, now);
  const title = document.createElement('strong');
  title.textContent = t.name;
  const info = document.createElement('small');
  const when = late > 0 ? `Overdue by ${late} day(s)` : late === 0 ? 'Due today' : `Due in ${-late} day(s), on ${t.due}`;
  info.textContent = `${when} · every ${t.every} ${t.unit}(s)`;
  if (late > 0) li.className = 'overdue';
  const row = document.createElement('div');
  row.className = 'row';
  row.append(
    button('Done', () => {
      if (late < 0 && !confirm('Not due yet. Mark as done today?')) return;
      t.due = Chores.nextDue(today(), t.every, t.unit);
      save();
    }),
    button('Edit', () => startEdit(t), true),
    button('Delete', () => {
      if (!confirm(`Delete "${t.name}"?`)) return;
      tasks = tasks.filter(x => x !== t);
      if (editing === t) resetForm();
      save();
    }, true)
  );
  li.append(title, info, row);
  return li;
}

function render() {
  const now = today();
  $('today').textContent = new Date().toDateString();
  const sorted = [...tasks].sort((a, b) => a.due.localeCompare(b.due));
  fill($('dueList'), sorted.filter(t => t.due <= now), now, 'Nothing due. Enjoy your day!');
  fill($('laterList'), sorted.filter(t => t.due > now), now, 'No upcoming tasks.');
}

function fill(list, items, now, empty) {
  list.replaceChildren(...items.map(t => item(t, now)));
  if (!items.length) {
    const li = document.createElement('li');
    li.textContent = empty;
    list.append(li);
  }
}

function startEdit(t) {
  editing = t;
  for (const f of ['name', 'every', 'unit', 'due']) $(f).value = t[f];
  $('save').textContent = 'Save changes';
  $('cancel').hidden = false;
  $('name').focus();
}

function resetForm() {
  editing = null;
  $('form').reset();
  $('due').value = today();
  $('save').textContent = 'Add task';
  $('cancel').hidden = true;
}

$('form').onsubmit = e => {
  e.preventDefault();
  const data = { name: $('name').value.trim(), every: Number($('every').value), unit: $('unit').value, due: $('due').value };
  if (!data.name) return;
  if (editing) Object.assign(editing, data);
  else tasks.push({ id: String(Date.now()), ...data });
  resetForm();
  save();
};
$('cancel').onclick = resetForm;
$('export').onclick = () => { $('backup').value = JSON.stringify(tasks); $('backup').select(); };
$('import').onclick = () => {
  try {
    const data = JSON.parse($('backup').value);
    if (!Array.isArray(data) || !data.every(validTask)) throw new Error();
    if (!confirm('Replace all current tasks with this backup?')) return;
    tasks = data;
    resetForm();
    save();
  } catch (e) { alert('That backup text is not valid.'); }
};
// Refresh the lists when the app is reopened on a new day.
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

resetForm();
render();
