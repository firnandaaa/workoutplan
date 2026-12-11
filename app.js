(() => {
  // Pengaturan yang aman diubah langsung di sini
  const CONFIG = {
    alarmFile: 'sounds/alarm.wav', // file suara alarm; kosongkan ('') untuk memakai suara bawaan
    defaultVolume: 1,              // 0 sampai 1
    alarmSeconds: 12               // lama alarm berbunyi sebelum berhenti sendiri
  };

  const STORAGE_KEY = 'rutin.v1';
  const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

  const ICONS = {
    speaker: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    sun: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>',
    moon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1"/><rect x="13.5" y="5" width="4.5" height="14" rx="1"/></svg>',
    edit: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/></svg>',
    trash: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"/></svg>'
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    weekRange: $('weekRange'), notice: $('notice'), ioStatus: $('ioStatus'), tabs: $('dayTabs'),
    title: $('dayTitle'), summary: $('daySummary'), restToggle: $('restToggle'), addBtn: $('addBtn'),
    progress: $('progress'), progressFill: $('progressFill'), list: $('exerciseList'), empty: $('emptyState'),
    timerBar: $('timerBar'), timerName: $('timerName'), timerClock: $('timerClock'), timerFill: $('timerFill'),
    timerTrack: $('timerTrack'), timerToggle: $('timerToggle'), timerStop: $('timerStop'),
    dialog: $('exerciseDialog'), form: $('exerciseForm'), dialogTitle: $('dialogTitle'),
    fName: $('fName'), fKind: $('fKind'), fAmount: $('fAmount'), fUnit: $('fUnit'), fTimer: $('fTimer'),
    fAll: $('fAll'), allField: $('allField'), unitField: $('unitField'), amountLabel: $('amountLabel'),
    cancelBtn: $('cancelBtn'),
    scheduleView: $('scheduleView'), recapView: $('recapView'), rangeTabs: $('rangeTabs'),
    periodLabel: $('periodLabel'), prevPeriod: $('prevPeriod'), nextPeriod: $('nextPeriod'), thisPeriod: $('thisPeriod'),
    stats: $('stats'), chart: $('chart'), breakdown: $('breakdown'), recapEmpty: $('recapEmpty'),
    installBtn: $('installBtn'), themeBtn: $('themeBtn'), soundBtn: $('soundBtn'), timerDialog: $('timerDialog'), timerForm: $('timerForm'), timerDialogTitle: $('timerDialogTitle'),
    tMin: $('tMin'), tSec: $('tSec'), quickSet: $('quickSet'), tCancel: $('tCancel'), exportBtn: $('exportBtn'), importBtn: $('importBtn'), importFile: $('importFile')
  };

  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const fmtLong = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long' });
  const fmtFull = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fmtMonthYear = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });
  const fmtMonthShort = new Intl.DateTimeFormat('id-ID', { month: 'short' });

  /* data */
  const defaultExercises = () => [
    { name: 'Push up', kind: 'reps', amount: 20, unit: '', timer: false },
    { name: 'Plank', kind: 'time', amount: 2, unit: 'menit', timer: true },
    { name: 'Skipping', kind: 'time', amount: 1, unit: 'jam', timer: true },
    { name: 'Squat', kind: 'reps', amount: 20, unit: '', timer: false }
  ].map((item) => ({ ...item, id: uid() }));

  const seedState = () => ({ days: DAY_NAMES.map(() => ({ rest: false, items: defaultExercises() })), log: {} });

  function cleanItem(raw) {
    if (!raw || typeof raw.name !== 'string') return null;
    const name = raw.name.trim().slice(0, 40);
    const amount = Number(raw.amount);
    if (!name || !(amount > 0)) return null;
    const kind = raw.kind === 'time' ? 'time' : 'reps';
    return {
      id: String(raw.id || uid()).slice(0, 24), name, kind, amount: Math.min(amount, 999),
      unit: kind === 'time' ? (raw.unit === 'jam' ? 'jam' : 'menit') : '', timer: Boolean(raw.timer),
      ...(Number(raw.timerSec) > 0 && { timerSec: Math.min(Math.round(Number(raw.timerSec)), 86399) })
    };
  }

  const cleanDays = (days) => (Array.isArray(days) && days.length === 7
    ? days.map((d) => ({ rest: Boolean(d && d.rest), items: ((d && d.items) || []).map(cleanItem).filter(Boolean) }))
    : null);

  function cleanLog(log) {
    const out = {};
    if (!log || typeof log !== 'object') return out;
    Object.keys(log).filter((k) => ISO_RE.test(k) && Array.isArray(log[k])).forEach((k) => {
      const entries = log[k].map(cleanItem).filter(Boolean);
      if (entries.length) out[k] = entries;
    });
    return out;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        const days = cleanDays(saved && saved.days);
        if (days) {
          const log = cleanLog(saved.log);
          // versi lama hanya menyimpan id latihan yang selesai
          Object.keys(saved.done || {}).filter((k) => ISO_RE.test(k) && !log[k]).forEach((k) => {
            const known = days.flatMap((d) => d.items);
            const entries = saved.done[k].map((id) => known.find((it) => it.id === id)).filter(Boolean);
            if (entries.length) log[k] = entries;
          });
          return { days, log };
        }
      }
    } catch (err) {
      console.warn('Gagal membaca data tersimpan:', err);
    }
    return seedState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      el.notice.hidden = true;
    } catch (err) {
      console.warn('Gagal menyimpan data:', err);
      el.notice.hidden = false;
    }
  }

  /* tanggal: dihitung ulang saat hari berganti */
  let todayIso, todayIdx, weekStart;
  function syncToday() {
    const n = new Date();
    if (isoOf(n) === todayIso) return false;
    todayIso = isoOf(n);
    todayIdx = (n.getDay() + 6) % 7;
    weekStart = new Date(n.getFullYear(), n.getMonth(), n.getDate() - todayIdx);
    return true;
  }
  const dateOf = (i) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);

  const state = loadState();
  syncToday();
  let activeDay = todayIdx;
  let view = 'schedule';
  let editingId = null;
  let timer = null;
  let audioCtx = null;
  const recap = { range: 'week', anchor: new Date() };

  const dayData = () => state.days[activeDay];
  const logHas = (iso, id) => (state.log[iso] || []).some((e) => e.id === id);
  const isDone = (i, id) => logHas(isoOf(dateOf(i)), id);
  const countDone = (i) => state.days[i].items.filter((it) => isDone(i, it.id)).length;
  const toSeconds = (it) => it.amount * (it.unit === 'jam' ? 3600 : 60);
  const targetText = (it) => (it.kind === 'reps' ? `${it.amount}x` : `${it.amount} ${it.unit}`);

  function toggleDone(iso, item) {
    const list = state.log[iso] || [];
    const next = list.some((e) => e.id === item.id)
      ? list.filter((e) => e.id !== item.id)
      : [...list, { id: item.id, name: item.name, kind: item.kind, amount: item.amount, unit: item.unit }];
    if (next.length) state.log[iso] = next;
    else delete state.log[iso];
  }

  /* tampilan jadwal */
  function renderTabs() {
    el.tabs.innerHTML = DAY_NAMES.map((name, i) => {
      const day = state.days[i];
      const status = day.rest ? 'Libur' : day.items.length ? `${countDone(i)}/${day.items.length}` : 'Kosong';
      const cls = ['day', i === activeDay && 'active', i === todayIdx && 'today'].filter(Boolean).join(' ');
      return `<button type="button" class="${cls}" data-day="${i}" aria-pressed="${i === activeDay}">
        <span class="day-name">${name.slice(0, 3)}<span class="rest">${name.slice(3)}</span></span>
        <span class="day-date">${dateOf(i).getDate()}</span>
        <span class="day-state">${status}</span>
      </button>`;
    }).join('');
    const current = el.tabs.querySelector('.active');
    if (current && el.tabs.scrollWidth > el.tabs.clientWidth) {
      const t = el.tabs.getBoundingClientRect(), b = current.getBoundingClientRect();
      el.tabs.scrollLeft += (b.left - t.left) - (t.width - b.width) / 2;
    }
  }

  function renderPanel() {
    const day = dayData();
    const total = day.items.length;
    const done = countDone(activeDay);

    el.title.textContent = `${DAY_NAMES[activeDay]}, ${fmtLong.format(dateOf(activeDay))}${activeDay === todayIdx ? ' (hari ini)' : ''}`;
    el.summary.textContent = day.rest ? 'Hari libur' : total ? `${done} dari ${total} latihan selesai` : 'Belum ada latihan';
    el.restToggle.textContent = day.rest ? 'Aktifkan lagi' : 'Libur hari ini';
    el.addBtn.disabled = day.rest;
    el.addBtn.style.opacity = day.rest ? 0.4 : 1;

    const pct = !day.rest && total ? Math.round((done / total) * 100) : 0;
    el.progressFill.style.width = `${pct}%`;
    el.progress.setAttribute('aria-valuenow', pct);

    if (day.rest || !total) {
      el.list.innerHTML = '';
      el.empty.textContent = day.rest
        ? 'Hari ini libur. Latihanmu tetap tersimpan dan muncul lagi saat jadwal diaktifkan.'
        : 'Belum ada latihan di hari ini. Tambahkan yang pertama lewat tombol di atas.';
      el.empty.hidden = false;
      return;
    }
    el.empty.hidden = true;
    el.list.innerHTML = day.items.map((it) => {
      const done = isDone(activeDay, it.id);
      return `<li class="item${done ? ' done' : ''}" data-id="${it.id}">
        <button type="button" class="check" role="checkbox" aria-checked="${done}" aria-label="Tandai ${esc(it.name)} selesai" data-action="done">${ICONS.check}</button>
        <div>
          <div class="item-name">${esc(it.name)}</div>
          <div class="item-target">${targetText(it)}</div>
        </div>
        <div class="controls">
          <button type="button" class="switch" role="switch" aria-checked="${it.timer}" data-action="timer-pref"><i></i>Timer</button>
          ${it.timer ? `<button type="button" class="icon-btn solid" data-action="start" aria-label="Mulai timer ${esc(it.name)}">${ICONS.play}</button>` : ''}
          <button type="button" class="icon-btn" data-action="edit" aria-label="Ubah ${esc(it.name)}">${ICONS.edit}</button>
          <button type="button" class="icon-btn danger" data-action="delete" aria-label="Hapus ${esc(it.name)}">${ICONS.trash}</button>
        </div>
      </li>`;
    }).join('');
  }

  function render() {
    el.weekRange.textContent = `${fmtLong.format(dateOf(0))} – ${fmtLong.format(dateOf(6))}`;
    renderTabs();
    renderPanel();
    if (view === 'recap') renderRecap();
  }

  function update() {
    saveState();
    render();
  }

  /* recap */
  function periodBounds(range, a) {
    const y = a.getFullYear(), m = a.getMonth(), d = a.getDate(), off = (a.getDay() + 6) % 7;
    if (range === 'day') return [new Date(y, m, d), new Date(y, m, d + 1)];
    if (range === 'week') return [new Date(y, m, d - off), new Date(y, m, d - off + 7)];
    if (range === 'month') return [new Date(y, m, 1), new Date(y, m + 1, 1)];
    return [new Date(y, 0, 1), new Date(y + 1, 0, 1)];
  }

  function shiftPeriod(dir) {
    const a = recap.anchor, y = a.getFullYear(), m = a.getMonth(), d = a.getDate();
    recap.anchor = {
      day: new Date(y, m, d + dir), week: new Date(y, m, d + 7 * dir),
      month: new Date(y, m + dir, 1), year: new Date(y + dir, 0, 1)
    }[recap.range];
  }

  function periodLabel(range, start, end) {
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
    if (range === 'day') return fmtFull.format(start);
    if (range === 'week') return `${fmtLong.format(start)} – ${fmtLong.format(last)} ${last.getFullYear()}`;
    if (range === 'month') return fmtMonthYear.format(start);
    return String(start.getFullYear());
  }

  function duration(sec) {
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return [h && `${h} jam`, (m || !h) && `${m} menit`].filter(Boolean).join(' ');
  }

  function chartBuckets(range, start, counts) {
    const y = start.getFullYear(), m = start.getMonth();
    if (range === 'week') {
      return DAY_NAMES.map((n, i) => {
        const d = new Date(y, m, start.getDate() + i);
        return { label: n.slice(0, 3), title: fmtLong.format(d), value: counts[isoOf(d)] || 0 };
      });
    }
    if (range === 'month') {
      const days = new Date(y, m + 1, 0).getDate();
      return Array.from({ length: days }, (_, i) => {
        const d = new Date(y, m, i + 1);
        return { label: i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : '', title: fmtLong.format(d), value: counts[isoOf(d)] || 0 };
      });
    }
    if (range === 'year') {
      return Array.from({ length: 12 }, (_, i) => {
        const prefix = `${y}-${String(i + 1).padStart(2, '0')}`;
        const value = Object.keys(counts).filter((k) => k.startsWith(prefix)).reduce((sum, k) => sum + counts[k], 0);
        const name = fmtMonthShort.format(new Date(y, i, 1));
        return { label: name, title: name, value };
      });
    }
    return [];
  }

  function renderRecap() {
    const [start, end] = periodBounds(recap.range, recap.anchor);
    const startIso = isoOf(start), endIso = isoOf(end);
    const rows = Object.keys(state.log).filter((k) => k >= startIso && k < endIso).sort();

    [...el.rangeTabs.children].forEach((b) => b.classList.toggle('active', b.dataset.range === recap.range));
    el.periodLabel.textContent = periodLabel(recap.range, start, end);
    el.nextPeriod.disabled = endIso > todayIso;

    const counts = {}, totals = {};
    let reps = 0, seconds = 0, done = 0;
    rows.forEach((k) => {
      counts[k] = state.log[k].length;
      state.log[k].forEach((e) => {
        done += 1;
        const key = e.name.toLowerCase();
        const t = totals[key] || (totals[key] = { name: e.name, count: 0, reps: 0, seconds: 0 });
        t.count += 1;
        if (e.kind === 'reps') { t.reps += e.amount; reps += e.amount; }
        else { t.seconds += toSeconds(e); seconds += toSeconds(e); }
      });
    });

    el.stats.innerHTML = [
      [done, 'Latihan selesai'], [rows.length, 'Hari aktif'], [reps, 'Total repetisi'], [duration(seconds), 'Total durasi']
    ].map(([value, label]) => `<div class="stat"><b>${value}</b><span>${label}</span></div>`).join('');

    const buckets = chartBuckets(recap.range, start, counts);
    const max = Math.max(1, ...buckets.map((b) => b.value));
    el.chart.innerHTML = buckets.map((b) => `<div class="bar" title="${b.title}: ${b.value} latihan">
      <span class="${b.value ? '' : 'zero'}" style="height:${(b.value / max) * 100}%"></span><em>${b.label}</em></div>`).join('');

    const list = Object.values(totals).sort((a, b) => b.count - a.count);
    el.breakdown.innerHTML = list.map((t) => {
      const parts = [`Selesai ${t.count} kali`];
      if (t.reps) parts.push(`total ${t.reps} repetisi`);
      if (t.seconds) parts.push(`total ${duration(t.seconds)}`);
      return `<li><b>${esc(t.name)}</b><span>${parts.join(', ')}</span></li>`;
    }).join('');
    el.recapEmpty.hidden = list.length > 0;
  }

  function setView(next) {
    view = next;
    el.scheduleView.hidden = next !== 'schedule';
    el.recapView.hidden = next !== 'recap';
    el.weekRange.hidden = next !== 'schedule';
    document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === next));
    if (next === 'recap') renderRecap();
  }

  document.querySelector('.view-switch').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-view]');
    if (btn) setView(btn.dataset.view);
  });
  el.rangeTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-range]');
    if (!btn) return;
    recap.range = btn.dataset.range;
    renderRecap();
  });
  el.prevPeriod.addEventListener('click', () => { shiftPeriod(-1); renderRecap(); });
  el.nextPeriod.addEventListener('click', () => { shiftPeriod(1); renderRecap(); });
  el.thisPeriod.addEventListener('click', () => { recap.anchor = new Date(); renderRecap(); });

  /* ekspor dan impor */
  function showStatus(message) {
    el.ioStatus.textContent = message;
    el.ioStatus.hidden = false;
  }

  el.exportBtn.addEventListener('click', () => {
    const payload = { app: 'rutin', version: 2, exportedAt: new Date().toISOString(), days: state.days, log: state.log };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    link.download = `rutin-data-${todayIso}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    showStatus(`Data diekspor ke ${link.download}.`);
  });

  el.importBtn.addEventListener('click', () => el.importFile.click());

  el.importFile.addEventListener('change', async () => {
    const file = el.importFile.files[0];
    el.importFile.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const log = cleanLog(data && data.log);
      const days = cleanDays(data && data.days);
      if (!Object.keys(log).length && !days) throw new Error('kosong');

      let added = 0;
      const touched = new Set();
      Object.keys(log).forEach((iso) => {
        const current = state.log[iso] || [];
        const fresh = log[iso].filter((e) => !current.some((c) => c.id === e.id));
        if (!fresh.length) return;
        state.log[iso] = [...current, ...fresh];
        added += fresh.length;
        touched.add(iso);
      });

      const replaced = days && confirm('Ganti juga jadwal mingguan dengan isi file ini? Pilih Batal untuk hanya menggabungkan riwayat latihan.');
      if (replaced) state.days = days;

      const latest = [...touched].sort().pop();
      if (latest) {
        const [y, m, d] = latest.split('-').map(Number);
        recap.anchor = new Date(y, m - 1, d);
      }
      saveState();
      render();
      setView('recap');
      showStatus(`Impor selesai: ${added} catatan latihan dari ${touched.size} hari digabungkan${replaced ? ', jadwal mingguan diganti' : ''}.`);
    } catch (err) {
      console.warn('Impor gagal:', err);
      showStatus('File tidak bisa dibaca. Pilih file .json hasil ekspor Rutin.');
    }
  });

  /* timer */
  const elapsed = () => timer.base + (timer.running ? (Date.now() - timer.startedAt) / 1000 : 0);

  function clock(sec) {
    const s = Math.max(0, Math.round(sec));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    const mm = String(m).padStart(2, '0'), ss = String(r).padStart(2, '0');
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  const SOUND_KEY = 'rutin.sound';
  const TONES = {
    alarm: { wave: 'square', notes: [880, 660, 880, 660], step: 0.16, dur: 0.14, gain: 0.6 },
    bip: { wave: 'sine', notes: [880, 880, 880], step: 0.25, dur: 0.18, gain: 0.9 },
    lonceng: { wave: 'triangle', notes: [1318, 1046], step: 0.5, dur: 0.9, gain: 0.9 }
  };

  function loadSound() {
    const base = { volume: CONFIG.defaultVolume, type: CONFIG.alarmFile ? 'file' : 'alarm', customName: '', customData: '' };
    try {
      const raw = localStorage.getItem(SOUND_KEY);
      if (raw) return { ...base, ...JSON.parse(raw) };
    } catch (err) {
      console.warn('Gagal membaca pengaturan suara:', err);
    }
    return base;
  }

  function saveSound() {
    try {
      localStorage.setItem(SOUND_KEY, JSON.stringify(sound));
      return true;
    } catch (err) {
      console.warn('Gagal menyimpan pengaturan suara:', err);
      return false;
    }
  }

  const sound = loadSound();
  let customAudio = null;
  let fileAudio = null;

  function prepareCustom() {
    customAudio = sound.customData ? new Audio(sound.customData) : null;
    fileAudio = CONFIG.alarmFile ? new Audio(CONFIG.alarmFile) : null;
    [customAudio, fileAudio].forEach((audio) => { if (audio) audio.loop = true; });
    if (sound.type === 'custom' && !customAudio) sound.type = 'alarm';
    if (sound.type === 'file' && !fileAudio) sound.type = 'alarm';
  }
  prepareCustom();

  const activeAudio = () => (sound.type === 'custom' ? customAudio : sound.type === 'file' ? fileAudio : null);
  const setAudioVolume = () => [customAudio, fileAudio].forEach((a) => { if (a) a.volume = sound.volume; });
  const pauseAudios = () => [customAudio, fileAudio].forEach((a) => { if (a) a.pause(); });

  function ensureAudio() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (err) {
      audioCtx = null;
    }
  }

  function playBuiltin(type) {
    if (!audioCtx) return;
    const tone = TONES[type] || TONES.alarm;
    const begin = audioCtx.currentTime;
    tone.notes.forEach((freq, i) => {
      const at = begin + i * tone.step;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = tone.wave;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(Math.max(0.0001, sound.volume * tone.gain), at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(at);
      osc.stop(at + tone.dur + 0.02);
    });
  }

  function soundRing() {
    const audio = activeAudio();
    if (!audio) {
      playBuiltin(TONES[sound.type] ? sound.type : 'alarm');
      return;
    }
    if (!audio.paused) return;
    audio.currentTime = 0;
    audio.volume = sound.volume;
    audio.play().catch(() => playBuiltin('alarm'));
  }

  let wakeLock = null;

  async function holdScreen() {
    try {
      if ('wakeLock' in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (err) {
      wakeLock = null;
    }
  }

  function releaseScreen() {
    if (wakeLock) wakeLock.release().catch(() => {});
    wakeLock = null;
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && timer && timer.running) holdScreen();
  });

  let endTimeout = null;
  let alarmId = null;

  function armEnd() {
    clearTimeout(endTimeout);
    if (!timer || !timer.running || timer.finished) return;
    const remaining = Math.max(0, timer.total - elapsed());
    endTimeout = setTimeout(() => {
      if (timer && timer.running && elapsed() >= timer.total - 0.1) finishTimer();
    }, remaining * 1000 + 50);
  }

  function stopAlarm() {
    clearInterval(alarmId);
    alarmId = null;
    if (navigator.vibrate) navigator.vibrate(0);
    pauseAudios();
  }

  function startAlarm() {
    stopAlarm();
    ensureAudio();
    let rings = 0;
    const ring = () => {
      soundRing();
      if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 200]);
      if (++rings >= Math.ceil(CONFIG.alarmSeconds / 1.5)) {
        stopAlarm();
        renderTimer();
      }
    };
    ring();
    alarmId = setInterval(ring, 1500);
  }

  function startTimer(item, total) {
    ensureAudio();
    stopAlarm();
    timer = {
      item: { ...item }, iso: isoOf(dateOf(activeDay)), name: item.name, total,
      base: 0, startedAt: Date.now(), running: true, finished: false
    };
    renderTimer();
    armEnd();
    holdScreen();
  }

  function stopTimer() {
    clearTimeout(endTimeout);
    releaseScreen();
    stopAlarm();
    timer = null;
    el.timerBar.hidden = true;
  }

  function renderTimer() {
    if (!timer) return;
    el.timerBar.hidden = false;
    el.timerName.textContent = timer.finished ? `${timer.name} selesai` : timer.name;
    const sec = elapsed();
    el.timerClock.textContent = timer.total ? clock(timer.total - sec) : clock(sec);
    el.timerTrack.hidden = !timer.total;
    el.timerFill.style.width = timer.total ? `${Math.min(100, (sec / timer.total) * 100)}%` : '0';
    el.timerToggle.hidden = timer.finished;
    el.timerToggle.innerHTML = timer.running ? ICONS.pause : ICONS.play;
    el.timerToggle.setAttribute('aria-label', timer.running ? 'Jeda timer' : 'Lanjutkan timer');
    el.timerStop.textContent = timer.finished ? (alarmId ? 'Matikan alarm' : 'Tutup') : 'Berhenti';
  }

  function finishTimer() {
    if (timer.finished) return;
    clearTimeout(endTimeout);
    releaseScreen();
    timer.base = timer.total;
    timer.running = false;
    timer.finished = true;
    if (timer.item.kind === 'time' && !logHas(timer.iso, timer.item.id)) {
      toggleDone(timer.iso, timer.item);
      update();
    }
    startAlarm();
    renderTimer();
  }

  setInterval(() => {
    if (!timer || !timer.running) return;
    if (timer.total && elapsed() >= timer.total) finishTimer();
    else renderTimer();
  }, 250);

  el.timerToggle.addEventListener('click', () => {
    if (!timer) return;
    if (timer.running) timer.base = elapsed();
    else timer.startedAt = Date.now();
    timer.running = !timer.running;
    if (timer.running) { armEnd(); holdScreen(); }
    else { clearTimeout(endTimeout); releaseScreen(); }
    renderTimer();
  });
  el.timerStop.addEventListener('click', stopTimer);

  /* atur waktu timer */
  let pendingItem = null;

  function openTimerDialog(item) {
    pendingItem = item;
    const sec = item.timerSec || (item.kind === 'time' ? toSeconds(item) : 60);
    el.tMin.value = Math.floor(sec / 60);
    el.tSec.value = sec % 60;
    el.tSec.setCustomValidity('');
    el.timerDialogTitle.textContent = `Atur timer: ${item.name}`;
    el.timerDialog.showModal();
    el.tMin.select();
  }

  el.quickSet.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-sec]');
    if (!btn) return;
    const sec = Number(btn.dataset.sec);
    el.tMin.value = Math.floor(sec / 60);
    el.tSec.value = sec % 60;
    el.tSec.setCustomValidity('');
  });
  el.tSec.addEventListener('input', () => el.tSec.setCustomValidity(''));
  el.tMin.addEventListener('input', () => el.tSec.setCustomValidity(''));
  el.tCancel.addEventListener('click', () => el.timerDialog.close());

  el.timerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const total = Number(el.tMin.value) * 60 + Number(el.tSec.value);
    if (!(total >= 1)) {
      el.tSec.setCustomValidity('Isi waktu minimal 1 detik');
      el.tSec.reportValidity();
      return;
    }
    if (pendingItem.kind === 'time' && total === toSeconds(pendingItem)) delete pendingItem.timerSec;
    else pendingItem.timerSec = total;
    saveState();
    el.timerDialog.close();
    startTimer(pendingItem, total);
  });

  /* pergantian hari */
  function checkRollover() {
    const previous = todayIdx;
    if (!syncToday()) return;
    if (activeDay === previous) activeDay = todayIdx;
    render();
  }
  setInterval(checkRollover, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkRollover(); });

  /* dialog tambah dan ubah */
  function syncKindFields() {
    const isTime = el.fKind.value === 'time';
    el.unitField.hidden = !isTime;
    el.amountLabel.textContent = isTime ? 'Lama' : 'Jumlah';
  }

  function openDialog(item) {
    editingId = item ? item.id : null;
    el.dialogTitle.textContent = item ? 'Ubah latihan' : 'Tambah latihan';
    el.fName.value = item ? item.name : '';
    el.fKind.value = item ? item.kind : 'reps';
    el.fAmount.value = item ? item.amount : 10;
    el.fUnit.value = item && item.unit ? item.unit : 'menit';
    el.fTimer.checked = item ? item.timer : false;
    el.fAll.checked = false;
    el.allField.hidden = Boolean(item);
    syncKindFields();
    el.dialog.showModal();
    el.fName.focus();
  }

  el.fKind.addEventListener('change', syncKindFields);
  el.cancelBtn.addEventListener('click', () => el.dialog.close());

  el.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = el.fName.value.trim();
    const amount = Number(el.fAmount.value);
    if (!name || !(amount > 0)) return;

    const fields = {
      name, kind: el.fKind.value, amount,
      unit: el.fKind.value === 'time' ? el.fUnit.value : '',
      timer: el.fTimer.checked
    };

    if (editingId) {
      Object.assign(dayData().items.find((it) => it.id === editingId), fields);
      if (timer && timer.item.id === editingId) stopTimer();
    } else {
      const targets = el.fAll.checked ? state.days : [dayData()];
      targets.forEach((day) => day.items.push({ ...fields, id: uid() }));
    }
    el.dialog.close();
    update();
  });

  /* interaksi daftar dan tab */
  el.tabs.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-day]');
    if (!tab) return;
    activeDay = Number(tab.dataset.day);
    render();
  });

  el.restToggle.addEventListener('click', () => {
    const day = dayData();
    day.rest = !day.rest;
    if (day.rest && timer && timer.iso === isoOf(dateOf(activeDay))) stopTimer();
    update();
  });

  el.addBtn.addEventListener('click', () => openDialog(null));

  el.list.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.closest('.item').dataset.id;
    const item = dayData().items.find((it) => it.id === id);

    switch (btn.dataset.action) {
      case 'done':
        toggleDone(isoOf(dateOf(activeDay)), item);
        update();
        break;
      case 'timer-pref':
        item.timer = !item.timer;
        if (!item.timer && timer && timer.item.id === id) stopTimer();
        update();
        break;
      case 'start':
        openTimerDialog(item);
        break;
      case 'edit':
        openDialog(item);
        break;
      case 'delete':
        if (!confirm(`Hapus "${item.name}" dari ${DAY_NAMES[activeDay]}?`)) break;
        dayData().items = dayData().items.filter((it) => it.id !== id);
        if (timer && timer.item.id === id) stopTimer();
        update();
        break;
    }
  });

    /* pengaturan suara */
  const MAX_SOUND_BYTES = 1.5 * 1024 * 1024;
  const sd = {
    dialog: $('soundDialog'), volume: $('volume'), volLabel: $('volLabel'), customRadio: $('customRadio'),
    customName: $('customName'), pick: $('pickSound'), clear: $('clearSound'), file: $('soundFile'),
    msg: $('soundMsg'), test: $('testSound')
  };
  let testTimeout = null;

  function syncSoundUi() {
    sd.volume.value = Math.round(sound.volume * 100);
    sd.volLabel.textContent = `${sd.volume.value}%`;
    sd.customRadio.disabled = !sound.customData;
    sd.customName.textContent = sound.customData ? sound.customName : 'Suara sendiri (belum ada file)';
    sd.clear.hidden = !sound.customData;
    $('fileRow').hidden = !CONFIG.alarmFile;
    $('fileName').textContent = `File proyek (${CONFIG.alarmFile})`;
    document.querySelectorAll('input[name="soundType"]').forEach((r) => { r.checked = r.value === sound.type; });
  }

  function stopTest() {
    clearTimeout(testTimeout);
    pauseAudios();
  }

  el.soundBtn.innerHTML = ICONS.speaker;
  el.soundBtn.addEventListener('click', () => {
    sd.msg.textContent = '';
    syncSoundUi();
    sd.dialog.showModal();
  });
  $('closeSound').addEventListener('click', () => sd.dialog.close());
  sd.dialog.addEventListener('close', stopTest);

  sd.volume.addEventListener('input', () => {
    sound.volume = Number(sd.volume.value) / 100;
    sd.volLabel.textContent = `${sd.volume.value}%`;
    setAudioVolume();
    saveSound();
  });

  document.querySelectorAll('input[name="soundType"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      sound.type = radio.value;
      saveSound();
    });
  });

  sd.test.addEventListener('click', () => {
    stopAlarm();
    stopTest();
    ensureAudio();
    const audio = activeAudio();
    if (audio) {
      audio.currentTime = 0;
      audio.volume = sound.volume;
      audio.play().catch(() => {
        sd.msg.textContent = 'File suara tidak bisa diputar. Cek nama dan lokasinya, atau pakai format MP3 atau WAV.';
        playBuiltin('alarm');
      });
      testTimeout = setTimeout(stopTest, 4000);
    } else {
      playBuiltin(TONES[sound.type] ? sound.type : 'alarm');
    }
  });

  sd.pick.addEventListener('click', () => sd.file.click());

  sd.file.addEventListener('change', () => {
    const file = sd.file.files[0];
    sd.file.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      sd.msg.textContent = 'Pilih file suara, misalnya MP3, WAV, atau OGG.';
      return;
    }
    if (file.size > MAX_SOUND_BYTES) {
      sd.msg.textContent = 'File terlalu besar. Batas ukurannya 1,5 MB.';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const previous = { ...sound };
      Object.assign(sound, { type: 'custom', customName: file.name, customData: reader.result });
      if (!saveSound()) {
        Object.assign(sound, previous);
        sd.msg.textContent = 'File tidak bisa disimpan di browser. Coba file yang lebih kecil.';
        return;
      }
      prepareCustom();
      syncSoundUi();
      sd.msg.textContent = 'Suara sendiri disimpan. Tekan "Coba suara" untuk mendengarnya.';
    };
    reader.onerror = () => { sd.msg.textContent = 'File tidak bisa dibaca.'; };
    reader.readAsDataURL(file);
  });

  sd.clear.addEventListener('click', () => {
    stopTest();
    Object.assign(sound, { type: CONFIG.alarmFile ? 'file' : 'alarm', customName: '', customData: '' });
    saveSound();
    prepareCustom();
    syncSoundUi();
    sd.msg.textContent = 'Suara sendiri dihapus.';
  });

  /* tema */
  const THEME_KEY = 'rutin.theme';
  const root = document.documentElement;

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
    const toLight = theme === 'dark';
    el.themeBtn.innerHTML = toLight ? ICONS.sun : ICONS.moon;
    el.themeBtn.setAttribute('aria-label', toLight ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
  }

  el.themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (err) { console.warn('Gagal menyimpan tema:', err); }
  });

  // tanpa pilihan manual, tema mengikuti pengaturan perangkat
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
    let chosen = null;
    try { chosen = localStorage.getItem(THEME_KEY); } catch (err) { /* abaikan */ }
    if (!chosen) applyTheme(e.matches ? 'light' : 'dark');
  });
  applyTheme(root.dataset.theme || 'dark');

  /* aplikasi (PWA) */
  const canInstall = location.protocol.startsWith('http');
  if ('serviceWorker' in navigator && canInstall) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker gagal didaftarkan:', err));
    });
  }

  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    el.installBtn.hidden = false;
  });
  window.addEventListener('appinstalled', () => { el.installBtn.hidden = true; });
  el.installBtn.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try { await installPrompt.userChoice; } catch (err) { /* abaikan */ }
    installPrompt = null;
    el.installBtn.hidden = true;
  });

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
  let hintSeen = false;
  try { hintSeen = localStorage.getItem('rutin.iosHint') === '1'; } catch (err) { /* abaikan */ }
  if (canInstall && isIos && !isStandalone && !hintSeen) {
    showStatus('Untuk memasang di iPhone atau iPad: ketuk tombol Bagikan di Safari, lalu pilih "Tambah ke Layar Utama". Ketuk pesan ini untuk menutupnya.');
    try { localStorage.setItem('rutin.iosHint', '1'); } catch (err) { /* abaikan */ }
  }
  el.ioStatus.addEventListener('click', () => { el.ioStatus.hidden = true; });

  render();
})();
