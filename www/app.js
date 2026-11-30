const KEY = 'chores.v1';
const $ = id => document.getElementById(id);
const today = () => {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const validTask = t => t && typeof t.id === 'string' && typeof t.name === 'string' &&
  Number.isInteger(t.every) && t.every > 0 && t.every < 1000 &&
  ['day', 'week', 'month'].includes(t.unit) && /^\d{4}-\d{2}-\d{2}$/.test(t.due) &&
  !isNaN(Date.parse(t.due)) &&
  (!t.lastDone || (/^\d{4}-\d{2}-\d{2}$/.test(t.lastDone) && !isNaN(Date.parse(t.lastDone))));

const show = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-IN',
  { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

let tasks = [];
try { tasks = JSON.parse(localStorage.getItem(KEY) || '[]').filter(validTask); } catch (e) {}
let editing = null;
let picked = null; // null means today, so the view follows the calendar

function save() {
  localStorage.setItem(KEY, JSON.stringify(tasks));
  render();
  Drive.changed();
}

function button(text, onClick, plain) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  if (plain) b.className = 'plain';
  b.onclick = onClick;
  return b;
}

function markDone(t) {
  if (t.due > today() && !confirm('Not due yet. Mark as done today?')) return;
  t.lastDone = today();
  t.due = Chores.nextDue(t.lastDone, t.every, t.unit);
  save();
}

// A card for the date view. Only today's tasks can be marked done.
function dayItem(t, date, now) {
  const li = document.createElement('li');
  const title = document.createElement('strong');
  title.textContent = t.name;
  const info = document.createElement('small');
  const late = Chores.daysBetween(t.due, now);
  info.textContent = date < now ? 'Done on this day'
    : date > now ? `Scheduled · every ${t.every} ${t.unit}(s)`
    : late > 0 ? `Overdue by ${late} day(s)` : 'Due today';
  li.append(title, info);
  if (date === now) {
    if (late > 0) li.className = 'overdue';
    li.append(button('Done', () => markDone(t)));
  }
  return li;
}

function renderDay(now) {
  const date = picked || now;
  $('date').value = date;
  showDay(date, now);
}

function showDay(date, now) {
  let list, heading, empty;
  if (date < now) {
    list = tasks.filter(t => t.lastDone === date);
    heading = `Done on ${show(date)}`;
    empty = 'No record for this day. Only the latest completion of each task is kept.';
  } else if (date === now) {
    list = tasks.filter(t => t.due <= now);
    heading = 'To do today';
    empty = 'Nothing due. Enjoy your day!';
  } else {
    // Overdue tasks are assumed to be done today.
    list = tasks.filter(t => Chores.occursOn(t.due > now ? t.due : now, t.every, t.unit, date));
    heading = `Scheduled for ${show(date)}`;
    empty = 'No tasks scheduled for this day.';
  }
  $('dayTitle').textContent = heading;
  list.sort((a, b) => a.due.localeCompare(b.due));
  fill($('dayList'), list.map(t => dayItem(t, date, now)), empty);
}

function openTab(name) {
  for (const [id, view] of [['tabDay', 'dayView'], ['tabTasks', 'tasksView'], ['tabSettings', 'settingsView']]) {
    const on = id === name;
    $(view).hidden = !on;
    $(id).className = on ? '' : 'plain';
    $(id).setAttribute('aria-pressed', on);
  }
}

function item(t, now) {
  const li = document.createElement('li');
  const late = Chores.daysBetween(t.due, now);
  const title = document.createElement('strong');
  title.textContent = t.name;
  const info = document.createElement('small');
  const when = late > 0 ? `Overdue by ${late} day(s)` : late === 0 ? 'Due today' : `Due in ${-late} day(s), on ${show(t.due)}`;
  info.textContent = `${when} · every ${t.every} ${t.unit}(s)`;
  const last = document.createElement('small');
  last.textContent = `Last done: ${t.lastDone ? show(t.lastDone) : 'not recorded'}`;
  // Upcoming dates, assuming each one is done on time.
  const plan = document.createElement('small');
  const dates = Chores.schedule(late > 0 ? now : t.due, t.every, t.unit, 4).slice(1);
  plan.textContent = `Then: ${dates.map(show).join(', ')}`;
  if (late > 0) li.className = 'overdue';
  const row = document.createElement('div');
  row.className = 'row';
  row.append(
    button('Done', () => markDone(t)),
    button('Edit', () => startEdit(t), true),
    button('Delete', () => {
      if (!confirm(`Delete "${t.name}"?`)) return;
      tasks = tasks.filter(x => x !== t);
      if (editing === t) resetForm();
      save();
    }, true)
  );
  li.append(title, info, last, plan, row);
  return li;
}

function render() {
  const now = today();
  $('today').textContent = new Date().toDateString();
  const sorted = [...tasks].sort((a, b) => a.due.localeCompare(b.due));
  fill($('taskList'), sorted.map(t => item(t, now)), 'No saved tasks yet. Add one above.');
  // Allow looking up to five years ahead.
  $('date').max = `${Number(now.slice(0, 4)) + 5}-12-31`;
  renderDay(now);
}

function fill(list, items, empty) {
  list.replaceChildren(...items);
  if (!items.length) {
    const li = document.createElement('li');
    li.textContent = empty;
    list.append(li);
  }
}

function startEdit(t) {
  editing = t;
  for (const f of ['name', 'every', 'unit', 'lastDone']) $(f).value = t[f] || '';
  $('lastDone').max = today();
  preview();
  $('save').textContent = 'Save changes';
  $('cancel').hidden = false;
  $('name').focus();
}

function resetForm() {
  editing = null;
  $('form').reset();
  $('lastDone').max = today();
  $('save').textContent = 'Add task';
  $('cancel').hidden = true;
  preview();
}

// Next due date for what is in the form. Older tasks without a last done date keep their date.
function formDue() {
  const last = $('lastDone').value;
  if (last) return Chores.nextDue(last, Number($('every').value), $('unit').value);
  return editing && !editing.lastDone ? editing.due : today();
}

function preview() {
  const every = Number($('every').value);
  const ok = Number.isInteger(every) && every > 0 && every < 1000 && $('lastDone').validity.valid;
  $('preview').textContent = ok ? `Next due: ${show(formDue())}` : '';
}
$('form').addEventListener('input', preview);

$('form').onsubmit = e => {
  e.preventDefault();
  const data = { name: $('name').value.trim(), every: Number($('every').value), unit: $('unit').value, lastDone: $('lastDone').value, due: formDue() };
  if (!data.name) return;
  if (editing) Object.assign(editing, data);
  else tasks.push({ id: String(Date.now()), ...data });
  resetForm();
  save();
};
$('cancel').onclick = resetForm;
$('tabDay').onclick = () => openTab('tabDay');
$('tabTasks').onclick = () => openTab('tabTasks');
$('tabSettings').onclick = () => openTab('tabSettings');
// Don't rewrite the date field while it is being typed in.
$('date').oninput = () => {
  const now = today(), value = $('date').value;
  if (!value || !$('date').validity.valid) return;
  picked = value === now ? null : value;
  showDay(value, now);
};
$('goToday').onclick = () => { picked = null; renderDay(today()); };
$('export').onclick = () => { $('backup').value = JSON.stringify(tasks); $('backup').select(); };
$('import').onclick = () => {
  try {
    const data = JSON.parse($('backup').value);
    restore(data);
  } catch (e) { alert('That backup text is not valid.'); }
};

// Replace all tasks with a backup, after checking it and asking.
function restore(data) {
  if (!Array.isArray(data) || !data.every(validTask)) throw new Error('That backup is not valid.');
  if (!confirm('Replace all current tasks with this backup?')) return false;
  tasks = data;
  resetForm();
  save();
  return true;
}
// Refresh the lists when the app is reopened on a new day.
document.addEventListener('visibilitychange', () => { if (!document.hidden) { $('lastDone').max = today(); preview(); render(); } });

resetForm();
render();
Drive.start(() => tasks, restore);
