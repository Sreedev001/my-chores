// Google Drive backup. Needs the Android app, which provides the DriveAuth plugin.
(function () {
  const STATE = 'chores.drive';
  const FOLDER = 'My Chores Backups';
  const KEEP = 30;
  const API = 'https://www.googleapis.com/drive/v3';
  const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
  const $ = id => document.getElementById(id);
  const cap = window.Capacitor;
  const available = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const native = (method, options) => cap.nativePromise('DriveAuth', method, options);

  let state = {};
  try { state = JSON.parse(localStorage.getItem(STATE)) || {}; } catch (e) {}
  const keep = () => localStorage.setItem(STATE, JSON.stringify(state));
  let getData, applyData, timer;
  let queue = Promise.resolve(); // Drive actions run one at a time

  const say = text => { $('driveStatus').textContent = text; };

  async function request(url, options = {}, interactive = false) {
    for (let attempt = 0; ; attempt++) {
      const { token } = await native('authorize', { interactive });
      const res = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } });
      if (res.status === 401 && attempt === 0) { await native('clearToken', { token }); continue; }
      if (!res.ok) {
        const error = new Error(`Drive error ${res.status}`);
        error.status = res.status;
        try { error.message += `: ${(await res.json()).error.message}`; } catch (e) {}
        throw error;
      }
      return res;
    }
  }
  const json = async (...args) => (await request(...args)).json();
  const search = (q, fields) => json(`${API}/files?${new URLSearchParams({ q, fields, orderBy: 'createdTime desc', pageSize: '100' })}`);
  const patch = (id, body) => request(`${API}/files/${id}`,
    { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  async function folderId() {
    const found = await search(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`, 'files(id)');
    if (found.files.length) return found.files[0].id;
    const made = await json(`${API}/files`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) });
    return made.id;
  }

  async function listBackups() {
    const folder = await folderId();
    return (await search(`'${folder}' in parents and trashed=false and appProperties has { key='app' and value='my-chores' }`,
      'files(id,name,createdTime,modifiedTime,appProperties)')).files;
  }

  const isEmpty = data => !data.tasks.length && !data.history.length;
  const localDay = () => new Date().toLocaleDateString('en-CA');

  // One file per day. Today's file is updated; a reinstall or restore starts a new file.
  async function upload(force) {
    const data = getData();
    const content = JSON.stringify(data);
    // Never back up empty data, so a fresh install can't crowd out good backups.
    if (isEmpty(data)) { if (force) say('Nothing to back up yet.'); return; }
    if (!force && content === state.saved) return;
    say('Backing up…');
    const meta = { appProperties: { app: 'my-chores', count: String(data.tasks.length) } };
    let id = state.fileDay === localDay() ? state.fileId : null;
    if (id) {
      // Check the file still exists and was not moved to the bin.
      try { if ((await json(`${API}/files/${id}?fields=trashed`)).trashed) id = null; }
      catch (e) { if (e.status !== 404) throw e; id = null; }
    }
    if (!id) {
      const time = new Date().toTimeString().slice(0, 8).replace(/:/g, '-');
      meta.name = `my-chores-${localDay()}_${time}.json`;
      meta.parents = [await folderId()];
    }
    const boundary = 'chores' + Date.now() + Math.random().toString(36).slice(2);
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${content}\r\n--${boundary}--`;
    const saved = await json(`${UPLOAD}${id ? '/' + id : ''}?uploadType=multipart&fields=id`, {
      method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body });
    Object.assign(state, { fileId: saved.id, fileDay: localDay(), saved: content, at: new Date().toISOString() });
    keep();
    for (const old of (await listBackups()).slice(KEEP)) await patch(old.id, { trashed: true });
  }

  function status() {
    $('driveConnect').hidden = !available || !!state.on;
    for (const id of ['driveNow', 'driveList', 'driveOff']) $(id).hidden = !available || !state.on;
    if (!available) return say('Drive backup works in the Android app.');
    if (!state.on) return say('Not connected.');
    say(`Connected${state.email ? ' as ' + state.email : ''}. ` +
      (state.at ? `Last backup: ${new Date(state.at).toLocaleString('en-IN')}.` : 'No backup yet.'));
  }

  function run(action) {
    queue = queue.then(action).catch(e => {
      say(e.code === 'NEEDS_SIGN_IN' ? 'Google needs you to sign in again. Tap "Back up now".' : `Not done. ${e.message}`);
    });
  }
  const auto = () => run(async () => {
    if (!available || !state.on) return;
    await upload(false);
    status();
  });

  function row(file) {
    const li = document.createElement('li');
    const title = document.createElement('small');
    title.textContent = `${new Date(file.modifiedTime).toLocaleString('en-IN')} · ${Number(file.appProperties.count)} task(s)`;
    const buttons = document.createElement('div');
    buttons.className = 'row';
    const add = (text, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.onclick = onClick;
      if (text === 'Delete') b.className = 'plain';
      buttons.append(b);
    };
    add('Restore', () => run(async () => {
      if (!state.on) return;
      const data = await json(`${API}/files/${file.id}?alt=media`, {}, true);
      if (!applyData(data)) return status();
      // Leave the restored file untouched; later changes go to a new one.
      Object.assign(state, { fileId: null, saved: JSON.stringify(getData()) });
      keep();
      say('Backup restored.');
    }));
    add('Delete', () => run(async () => {
      if (!state.on || !confirm('Move this backup to the Drive bin?')) return;
      await patch(file.id, { trashed: true });
      if (state.fileId === file.id) { state.fileId = null; keep(); }
      li.remove();
      say('Backup moved to the Drive bin.');
    }));
    li.append(title, buttons);
    return li;
  }

  window.Drive = {
    start(get, apply) {
      getData = get;
      applyData = apply;
      $('driveConnect').onclick = () => run(async () => {
        say('Connecting…');
        const about = await json(`${API}/about?fields=user(emailAddress)`, {}, true);
        state = { on: true, email: about.user.emailAddress };
        keep();
        await upload(false);
        status();
      });
      $('driveNow').onclick = () => run(async () => {
        await request(`${API}/about?fields=user(emailAddress)`, {}, true); // signs in again if needed
        if (isEmpty(getData())) return say('Nothing to back up yet.');
        await upload(true);
        status();
      });
      $('driveList').onclick = () => run(async () => {
        say('Loading backups…');
        await request(`${API}/about?fields=user(emailAddress)`, {}, true);
        const files = await listBackups();
        $('backups').replaceChildren(...files.map(row));
        status();
        if (!files.length) say('No backups found in Drive.');
      });
      $('driveOff').onclick = () => run(async () => {
        if (!confirm('Disconnect Google Drive? Existing backups stay in Drive.')) return;
        try {
          const { token } = await native('authorize', { interactive: false });
          await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ token }) });
          await native('clearToken', { token });
        } catch (e) { /* already signed out or offline: still disconnect here */ }
        state = {};
        keep();
        $('backups').replaceChildren();
        status();
      });
      window.addEventListener('online', auto);
      document.addEventListener('visibilitychange', auto); // also saves when leaving the app
      status();
      auto();
    },
    // Wait briefly so several quick edits become one upload.
    changed() { clearTimeout(timer); timer = setTimeout(auto, 2000); }
  };
})();
