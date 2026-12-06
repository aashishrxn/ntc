(function () {
  'use strict';

  const BS_MONTHS = {
    1: { ne: 'बैशाख', en: 'Baisakh' },
    2: { ne: 'जेठ', en: 'Jestha' },
    3: { ne: 'असार', en: 'Ashadh' },
    4: { ne: 'साउन', en: 'Shrawan' },
    5: { ne: 'भदौ', en: 'Bhadra' },
    6: { ne: 'असोज', en: 'Ashwin' },
    7: { ne: 'कार्तिक', en: 'Kartik' },
    8: { ne: 'मंसिर', en: 'Mangsir' },
    9: { ne: 'पुस', en: 'Poush' },
    10: { ne: 'माघ', en: 'Magh' },
    11: { ne: 'फाल्गुन', en: 'Falgun' },
    12: { ne: 'चैत', en: 'Chaitra' },
  };

  // Exact BS month metadata (days in month + 0=Sun..6=Sat start weekday) for 2082-09..2083-04
  const BS_CALENDAR_INFO = {
    '2082-09': { days: 30, startWeekday: 2 }, // Tue
    '2082-10': { days: 29, startWeekday: 4 }, // Thu
    '2082-11': { days: 30, startWeekday: 5 }, // Fri
    '2082-12': { days: 30, startWeekday: 0 }, // Sun
    '2083-01': { days: 31, startWeekday: 2 }, // Tue
    '2083-02': { days: 31, startWeekday: 5 }, // Fri
    '2083-03': { days: 32, startWeekday: 1 }, // Mon
    '2083-04': { days: 31, startWeekday: 5 }, // Fri
  };

  const WEEKDAYS_NE = ['आइतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बिहीबार', 'शुक्रबार', 'शनिबार'];

  const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  function toNepaliDigits(val) {
    return String(val).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);
  }

  function formatBSDateNepali(bsDate) {
    if (!bsDate) return 'मिति नखुलेको';
    const [y, m, d] = bsDate.split('-').map(Number);
    const monthName = BS_MONTHS[m] ? BS_MONTHS[m].ne : String(m);
    return `${toNepaliDigits(y)} ${monthName} ${toNepaliDigits(d)}`;
  }

  function formatBSMonthNepali(ym) {
    const [y, m] = ym.split('-').map(Number);
    const monthName = BS_MONTHS[m] ? BS_MONTHS[m].ne : String(m);
    return `${toNepaliDigits(y)} ${monthName}`;
  }

  function getBSWeekday(bsDate) {
    if (!bsDate) return '';
    const [y, m, d] = bsDate.split('-').map(Number);
    const ym = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
    const info = BS_CALENDAR_INFO[ym];
    if (!info) return '';
    const idx = (info.startWeekday + (d - 1)) % 7;
    return WEEKDAYS_NE[idx];
  }

  function extractYouTubeId(url) {
    if (!url) return null;
    const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|live\/))([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }

  function parseTimeToMinutes(timeStr) {
    if (!timeStr) return 9999;
    const m = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!m) return 9999;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ampm = (m[3] || '').toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  }

  function normalizeInstructor(raw) {
    let s = raw.replace(/\s+/g, ' ').trim().toUpperCase();
    if (s === 'AASHMAN SIR') s = 'ASHMAN SIR';
    return s;
  }

  function parseVideoItem(item) {
    const raw = (item.file_name || '').trim();
    const dateRegex = /(208\d)[-/.|\s]+(\d{1,2})[-/.|\s]+(\d{1,2})/;
    const dm = raw.match(dateRegex);
    let bsDate = null;
    let bsMonth = null;
    let bsDay = null;
    if (dm) {
      const y = dm[1];
      const m = String(parseInt(dm[2], 10)).padStart(2, '0');
      const d = String(parseInt(dm[3], 10)).padStart(2, '0');
      bsDate = `${y}-${m}-${d}`;
      bsMonth = `${y}-${m}`;
      bsDay = parseInt(dm[3], 10);
    }

    const parts = raw.split('||').map((p) => p.trim()).filter(Boolean);
    let time = '';
    let instructor = '';
    const remaining = [];

    for (const p of parts) {
      if (dateRegex.test(p) && p.replace(dateRegex, '').replace(/[|\-./\s]/g, '') === '') {
        continue;
      }
      if (/^\d{1,2}:\d{2}\s*(AM|PM)?$/i.test(p)) {
        if (!time) time = p.toUpperCase().replace(/\s+/g, ' ');
        continue;
      }
      if (/\b(SIR|MAM|MADAM)\b/i.test(p)) {
        if (!instructor) instructor = normalizeInstructor(p);
        continue;
      }
      remaining.push(p);
    }

    // Deduplicate identical repeated segments (e.g. "AVERAGE || MATHEMATICS || ... || AVERAGE || MATHEMATICS")
    const uniqueRemaining = [];
    for (const seg of remaining) {
      if (!uniqueRemaining.includes(seg)) uniqueRemaining.push(seg);
    }

    const title = uniqueRemaining[0] || raw;
    let subject = uniqueRemaining[1] || '';
    if (!subject && /QAD/i.test(title)) subject = 'QAD';
    if (!subject && /ORIENTATION/i.test(title)) subject = 'ORIENTATION';
    if (!subject) subject = 'अन्य (General)';

    const ytId = extractYouTubeId(item.url);

    return {
      id: item.id,
      rawTitle: raw,
      title,
      subject,
      instructor: instructor || 'अन्य (Unspecified)',
      time,
      timeMinutes: parseTimeToMinutes(time),
      bsDate,
      bsMonth,
      bsDay,
      url: item.url || '',
      ytId,
      updatedAt: item.updated_at || '',
    };
  }

  function parseNoteItem(item) {
    const raw = (item.file_name || '').trim();
    const dm = raw.match(/(208\d)[-/.|\s]+(\d{1,2})[-/.|\s]+(\d{1,2})/);
    let bsDate = null;
    if (dm) {
      bsDate = `${dm[1]}-${String(parseInt(dm[2], 10)).padStart(2, '0')}-${String(parseInt(dm[3], 10)).padStart(2, '0')}`;
    }
    const sizeKB = item.size ? `${(item.size / 1024).toFixed(0)} KB` : '';
    const sizeMB = item.size && item.size >= 1024 * 1024 ? `${(item.size / (1024 * 1024)).toFixed(2)} MB` : sizeKB;
    return {
      id: item.id,
      title: raw,
      bsDate,
      sizeLabel: sizeMB,
      url: item.url || '',
      downloadUrl: item.download_url || item.url || '',
      updatedAt: item.updated_at ? item.updated_at.slice(0, 10) : '',
    };
  }

  // State
  const STORAGE_KEY_WATCHED = 'ntc4_watched_videos_v1';
  const STORAGE_KEY_THEME = 'ntc4_theme_v1';

  const state = {
    meta: {},
    videos: [],
    notes: [],
    months: [],
    selectedMonth: 'all',
    calendarMonth: '2083-04',
    selectedDate: null,
    instructor: 'all',
    subject: 'all',
    status: 'all',
    sortOrder: 'desc',
    search: '',
    activeTab: 'classes',
    watched: new Set(),
    currentVideoId: null,
  };

  let ytPlayer = null;
  let ytApiReady = false;
  let progressTimer = null;
  let isSeeking = false;

  window.onYouTubeIframeAPIReady = function () {
    ytApiReady = true;
  };

  function loadWatched() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_WATCHED) || '[]');
      if (Array.isArray(saved)) state.watched = new Set(saved);
    } catch (_) {}
  }

  function saveWatched() {
    try {
      localStorage.setItem(STORAGE_KEY_WATCHED, JSON.stringify([...state.watched]));
    } catch (_) {}
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const icon = document.getElementById('theme-icon');
    if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch (_) {}
  }

  function initTheme() {
    let theme = 'light';
    try {
      theme = localStorage.getItem(STORAGE_KEY_THEME) || 'light';
    } catch (_) {}
    applyTheme(theme);
  }

  async function loadData() {
    let rawData = window.__COURSE_DATA__ || null;

    // If served via HTTP/HTTPS, try fetching latest JSON files dynamically
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        const [metaRes, vidRes, noteRes] = await Promise.all([
          fetch('meta.json'),
          fetch('videos.json'),
          fetch('notes.json'),
        ]);
        if (metaRes.ok && vidRes.ok && noteRes.ok) {
          const [meta, vidJson, noteJson] = await Promise.all([
            metaRes.json(),
            vidRes.json(),
            noteRes.json(),
          ]);
          rawData = {
            meta,
            videos: vidJson?.data?.data || [],
            notes: noteJson?.data?.data || [],
          };
        }
      } catch (_) {
        // Fallback to window.__COURSE_DATA__
      }
    }

    if (!rawData) {
      document.getElementById('timeline-container').innerHTML =
        '<div class="empty-state">डेटा लोड गर्न सकिएन। कृपया data.js वा videos.json जाँच गर्नुहोस्।</div>';
      return;
    }

    state.meta = rawData.meta || {};
    state.videos = (rawData.videos || []).map(parseVideoItem);
    state.notes = (rawData.notes || []).map(parseNoteItem);

    const monthSet = new Set(state.videos.map((v) => v.bsMonth).filter(Boolean));
    state.months = [...monthSet].sort(); // ascending
    if (state.months.length > 0) {
      state.calendarMonth = state.months[state.months.length - 1];
    }
  }

  function updateProgressHeader() {
    const total = state.videos.length;
    const watchedCount = state.videos.filter((v) => state.watched.has(v.id)).length;
    const pct = total > 0 ? Math.round((watchedCount / total) * 100) : 0;

    document.getElementById('watched-count').textContent = watchedCount;
    document.getElementById('total-count').textContent = total;
    document.getElementById('progress-bar-fill').style.width = `${pct}%`;
    document.getElementById('nav-video-count').textContent = total;
    document.getElementById('nav-notes-count').textContent = state.notes.length;
  }

  function populateFilterDropdowns() {
    const instructors = [...new Set(state.videos.map((v) => v.instructor))].sort();
    const subjects = [...new Set(state.videos.map((v) => v.subject))].sort();

    const instSelect = document.getElementById('instructor-filter');
    instructors.forEach((inst) => {
      const opt = document.createElement('option');
      opt.value = inst;
      opt.textContent = inst;
      instSelect.appendChild(opt);
    });

    const subjSelect = document.getElementById('subject-filter');
    subjects.forEach((subj) => {
      const opt = document.createElement('option');
      opt.value = subj;
      opt.textContent = subj;
      subjSelect.appendChild(opt);
    });
  }

  function renderMonthPills() {
    const container = document.getElementById('month-pills');
    container.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `month-pill ${state.selectedMonth === 'all' && !state.selectedDate ? 'active' : ''}`;
    allBtn.innerHTML = `सबै <span class="pill-count">(${state.videos.length})</span>`;
    allBtn.addEventListener('click', () => {
      state.selectedMonth = 'all';
      state.selectedDate = null;
      renderAll();
    });
    container.appendChild(allBtn);

    // Show latest months first in pills
    const monthsDesc = [...state.months].reverse();
    for (const ym of monthsDesc) {
      const count = state.videos.filter((v) => v.bsMonth === ym).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `month-pill ${state.selectedMonth === ym && !state.selectedDate ? 'active' : ''}`;
      btn.innerHTML = `${formatBSMonthNepali(ym)} <span class="pill-count">(${count})</span>`;
      btn.addEventListener('click', () => {
        state.selectedMonth = ym;
        state.calendarMonth = ym;
        state.selectedDate = null;
        renderAll();
      });
      container.appendChild(btn);
    }
  }

  function renderCalendar() {
    const ym = state.calendarMonth;
    const info = BS_CALENDAR_INFO[ym] || { days: 31, startWeekday: 0 };
    document.getElementById('calendar-month-label').textContent = `${formatBSMonthNepali(ym)} (${ym})`;

    const idx = state.months.indexOf(ym);
    document.getElementById('prev-month-btn').disabled = idx <= 0;
    document.getElementById('next-month-btn').disabled = idx === -1 || idx >= state.months.length - 1;

    // Count classes per day in this month
    const dayCounts = {};
    for (const v of state.videos) {
      if (v.bsMonth === ym && v.bsDay) {
        dayCounts[v.bsDay] = (dayCounts[v.bsDay] || 0) + 1;
      }
    }

    const daysContainer = document.getElementById('calendar-days');
    daysContainer.innerHTML = '';

    for (let i = 0; i < info.startWeekday; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-day empty';
      daysContainer.appendChild(empty);
    }

    for (let d = 1; d <= info.days; d++) {
      const fullDate = `${ym}-${String(d).padStart(2, '0')}`;
      const count = dayCounts[d] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day';
      if (count > 0) btn.classList.add('has-classes');
      if (state.selectedDate === fullDate) btn.classList.add('selected');

      btn.innerHTML = `<span>${toNepaliDigits(d)}</span>${count > 0 ? `<span class="day-badge">${count}</span>` : ''}`;
      if (count > 0) {
        btn.title = `${formatBSDateNepali(fullDate)} — ${count} कक्षा`;
        btn.addEventListener('click', () => {
          if (state.selectedDate === fullDate) {
            state.selectedDate = null;
          } else {
            state.selectedDate = fullDate;
            state.selectedMonth = ym;
          }
          renderAll();
        });
      }
      daysContainer.appendChild(btn);
    }

    const resetBtn = document.getElementById('reset-date-btn');
    if (state.selectedDate || state.selectedMonth !== 'all') {
      resetBtn.classList.remove('hidden');
    } else {
      resetBtn.classList.add('hidden');
    }
  }

  function getFilteredVideos() {
    const q = state.search.trim().toLowerCase();
    return state.videos.filter((v) => {
      if (state.selectedDate && v.bsDate !== state.selectedDate) return false;
      if (!state.selectedDate && state.selectedMonth !== 'all' && v.bsMonth !== state.selectedMonth) return false;
      if (state.instructor !== 'all' && v.instructor !== state.instructor) return false;
      if (state.subject !== 'all' && v.subject !== state.subject) return false;
      if (state.status === 'watched' && !state.watched.has(v.id)) return false;
      if (state.status === 'unwatched' && state.watched.has(v.id)) return false;
      if (q) {
        const hay = `${v.rawTitle} ${v.bsDate || ''} ${formatBSDateNepali(v.bsDate)} ${v.instructor} ${v.subject}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderTimeline() {
    const filtered = getFilteredVideos();
    const container = document.getElementById('timeline-container');
    const summaryEl = document.getElementById('active-filter-summary');
    const clearBtn = document.getElementById('clear-all-filters');

    const hasActiveFilter =
      state.selectedDate ||
      state.selectedMonth !== 'all' ||
      state.instructor !== 'all' ||
      state.subject !== 'all' ||
      state.status !== 'all' ||
      state.search.trim() !== '';

    clearBtn.classList.toggle('hidden', !hasActiveFilter);

    let summaryParts = [`${filtered.length} कक्षा फेला पर्यो`];
    if (state.selectedDate) {
      summaryParts.push(`मिति: ${formatBSDateNepali(state.selectedDate)} (${state.selectedDate})`);
    } else if (state.selectedMonth !== 'all') {
      summaryParts.push(`महिना: ${formatBSMonthNepali(state.selectedMonth)}`);
    }
    summaryEl.textContent = summaryParts.join(' • ');

    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="empty-state">छानिएको मिति वा फिल्टर अनुसार कुनै कक्षा भेटिएन। कृपया फिल्टर परिवर्तन गर्नुहोस्।</div>';
      return;
    }

    // Group by BS date
    const groups = new Map();
    for (const v of filtered) {
      const key = v.bsDate || '0000-00-00';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(v);
    }

    const sortedDates = [...groups.keys()].sort((a, b) =>
      state.sortOrder === 'desc' ? b.localeCompare(a) : a.localeCompare(b)
    );

    container.innerHTML = '';

    for (const dateKey of sortedDates) {
      const items = groups.get(dateKey).slice().sort((a, b) => a.timeMinutes - b.timeMinutes);
      const groupEl = document.createElement('div');
      groupEl.className = 'date-group';

      const weekday = getBSWeekday(dateKey);
      const headerEl = document.createElement('div');
      headerEl.className = 'date-group-header';
      headerEl.innerHTML = `
        <div class="date-group-title">
          <span class="bs-date-pill">${formatBSDateNepali(dateKey)}</span>
          <span class="bs-date-sub">${dateKey}${weekday ? ` • ${weekday}` : ''}</span>
        </div>
        <span class="day-class-count">${items.length} कक्षा</span>
      `;
      groupEl.appendChild(headerEl);

      const listEl = document.createElement('div');
      listEl.className = 'class-list';

      for (const v of items) {
        const isWatched = state.watched.has(v.id);
        const isPlaying = state.currentVideoId === v.id;
        const itemEl = document.createElement('div');
        itemEl.className = `class-item ${isWatched ? 'is-watched' : ''} ${isPlaying ? 'is-playing' : ''}`;

        itemEl.innerHTML = `
          <div class="class-main">
            <div class="class-badges">
              ${v.time ? `<span class="tag-badge tag-time">🕒 ${escapeHtml(v.time)}</span>` : ''}
              <span class="tag-badge">${escapeHtml(v.subject)}</span>
              <span class="tag-badge tag-instructor">👨‍🏫 ${escapeHtml(v.instructor)}</span>
              ${isWatched ? '<span class="tag-badge tag-watched">✓ हेरियो</span>' : ''}
            </div>
            <div class="class-title">${escapeHtml(v.title)}</div>
            <div class="class-raw" title="${escapeHtml(v.rawTitle)}">${escapeHtml(v.rawTitle)}</div>
          </div>
          <div class="class-actions">
            <button class="watch-check-btn ${isWatched ? 'watched' : ''}" type="button" title="${isWatched ? 'नहेरेको बनाउनुहोस्' : 'हेरिसकेको चिन्ह लगाउनुहोस्'}">✓</button>
            <button class="play-btn" type="button" ${v.ytId ? '' : 'disabled'}>
              ${v.ytId ? '▶ हेर्नुहोस्' : 'लिङ्क उपलब्ध छैन'}
            </button>
          </div>
        `;

        itemEl.querySelector('.watch-check-btn').addEventListener('click', () => {
          toggleWatched(v.id);
        });

        const playBtn = itemEl.querySelector('.play-btn');
        if (v.ytId) {
          playBtn.addEventListener('click', () => playVideoInSite(v));
        }

        listEl.appendChild(itemEl);
      }

      groupEl.appendChild(listEl);
      container.appendChild(groupEl);
    }
  }

  function renderNotes() {
    const q = state.search.trim().toLowerCase();
    const filtered = state.notes.filter((n) => {
      if (!q) return true;
      const hay = `${n.title} ${n.bsDate || ''} ${n.updatedAt}`.toLowerCase();
      return hay.includes(q);
    });

    document.getElementById('notes-summary').textContent = `${filtered.length} अध्ययन सामग्री (PDF Notes)`;
    const grid = document.getElementById('notes-grid');

    if (filtered.length === 0) {
      grid.innerHTML = '<div class="empty-state">कुनै नोट फेला परेन।</div>';
      return;
    }

    grid.innerHTML = '';
    for (const n of filtered) {
      const card = document.createElement('div');
      card.className = 'note-card';
      card.innerHTML = `
        <div>
          <div class="note-title">📄 ${escapeHtml(n.title)}</div>
          <div class="note-meta">
            ${n.bsDate ? `<span class="tag-badge">${formatBSDateNepali(n.bsDate)} (${n.bsDate})</span>` : ''}
            ${n.sizeLabel ? `<span>${escapeHtml(n.sizeLabel)}</span>` : ''}
            ${n.updatedAt ? `<span>अपडेट: ${escapeHtml(n.updatedAt)}</span>` : ''}
          </div>
        </div>
        <div class="note-actions">
          <a class="btn-primary" href="${escapeHtml(n.url)}" target="_blank" rel="noopener noreferrer">खोल्नुहोस् ↗</a>
          <a class="btn-outline" href="${escapeHtml(n.downloadUrl)}" target="_blank" rel="noopener noreferrer">डाउनलोड ⬇</a>
        </div>
      `;
      grid.appendChild(card);
    }
  }

  function toggleWatched(id) {
    if (state.watched.has(id)) {
      state.watched.delete(id);
    } else {
      state.watched.add(id);
    }
    saveWatched();
    updateProgressHeader();
    renderTimeline();

    if (state.currentVideoId === id) {
      updatePlayerWatchedButton(id);
    }
  }

  function updatePlayerWatchedButton(id) {
    const btn = document.getElementById('ctrl-watched');
    const isWatched = state.watched.has(id);
    btn.textContent = isWatched ? '✓ हेरिसकेको (हटाउनुहोस्)' : '✓ हेरियो';
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function getOrderedPlayableVideos() {
    const filtered = getFilteredVideos().filter((v) => v.ytId);
    filtered.sort((a, b) => {
      const cmp = state.sortOrder === 'desc'
        ? (b.bsDate || '').localeCompare(a.bsDate || '')
        : (a.bsDate || '').localeCompare(b.bsDate || '');
      if (cmp !== 0) return cmp;
      return a.timeMinutes - b.timeMinutes;
    });
    return filtered;
  }

  function updatePrevNextButtons() {
    const list = getOrderedPlayableVideos();
    const idx = list.findIndex((v) => v.id === state.currentVideoId);
    document.getElementById('ctrl-prev').disabled = idx <= 0;
    document.getElementById('ctrl-next').disabled = idx === -1 || idx >= list.length - 1;
  }

  function startProgressPolling() {
    stopProgressPolling();
    progressTimer = setInterval(() => {
      if (!ytPlayer || typeof ytPlayer.getCurrentTime !== 'function' || isSeeking) return;
      const cur = ytPlayer.getCurrentTime() || 0;
      const dur = ytPlayer.getDuration() || 0;
      document.getElementById('time-current').textContent = formatTime(cur);
      document.getElementById('time-duration').textContent = formatTime(dur);
      const slider = document.getElementById('seek-slider');
      if (dur > 0) {
        slider.max = dur;
        slider.value = cur;
      }
    }, 500);
  }

  function stopProgressPolling() {
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
  }

  function syncPlayButton(playerState) {
    const btn = document.getElementById('ctrl-play');
    const isPlaying = typeof YT !== 'undefined' && playerState === YT.PlayerState.PLAYING;
    btn.textContent = isPlaying ? '⏸' : '▶';
  }

  function playVideoInSite(video) {
    if (!video || !video.ytId) return;
    state.currentVideoId = video.id;

    const section = document.getElementById('embedded-player-section');
    section.classList.remove('hidden');

    document.getElementById('player-date-badge').textContent = `${formatBSDateNepali(video.bsDate)} (${video.bsDate || ''})`;
    document.getElementById('player-meta-badge').textContent =
      `${video.subject} • ${video.instructor}${video.time ? ` • ${video.time}` : ''}`;
    document.getElementById('player-title').textContent = video.title;
    document.getElementById('ctrl-yt-external').href = video.url;

    updatePlayerWatchedButton(video.id);
    updatePrevNextButtons();
    renderTimeline();

    document.getElementById('time-current').textContent = '0:00';
    document.getElementById('time-duration').textContent = '0:00';
    document.getElementById('seek-slider').value = 0;

    const errorOverlay = document.getElementById('player-error-overlay');
    const errorMsg = document.getElementById('player-error-msg');
    const errorYtBtn = document.getElementById('player-error-yt-btn');
    errorOverlay.classList.add('hidden');
    errorYtBtn.href = video.url;

    if (window.location.protocol === 'file:') {
      errorMsg.innerHTML =
        'YouTube ले <code>file://</code> बाट सिधै खोल्दा सुरक्षा कारणले (Error 153) इम्बेड प्लेयर रोक्छ।<br>' +
        'कृपया फोल्डरमा रहेको <strong>start_website.bat</strong> डबल-क्लिक गरी <code>http://localhost:8765</code> बाट खोल्नुहोस्, वा तलको बटनबाट YouTube मा हेर्नुहोस्।';
      errorOverlay.classList.remove('hidden');
      section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    if (typeof YT !== 'undefined' && YT.Player) {
      if (ytPlayer && typeof ytPlayer.loadVideoById === 'function') {
        ytPlayer.loadVideoById(video.ytId);
      } else {
        const mount = document.getElementById('yt-player-mount');
        mount.innerHTML = '';
        ytPlayer = new YT.Player('yt-player-mount', {
          videoId: video.ytId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              const speed = parseFloat(document.getElementById('ctrl-speed').value || '1');
              if (e.target.setPlaybackRate) e.target.setPlaybackRate(speed);
              const vol = parseInt(document.getElementById('volume-slider').value || '100', 10);
              if (e.target.setVolume) e.target.setVolume(vol);
              startProgressPolling();
            },
            onStateChange: (e) => {
              syncPlayButton(e.data);
              if (e.data === YT.PlayerState.ENDED && !state.watched.has(state.currentVideoId)) {
                toggleWatched(state.currentVideoId);
              }
            },
            onError: (e) => {
              errorMsg.textContent = `YouTube इम्बेड त्रुटि (Code ${e.data})। यो भिडियो सिधै YouTube मा खोलेर हेर्न सकिन्छ।`;
              errorOverlay.classList.remove('hidden');
            },
          },
        });
      }
      startProgressPolling();
    } else {
      // Fallback iframe if YouTube IFrame API is unavailable
      const mount = document.getElementById('yt-player-mount');
      mount.innerHTML = `<iframe src="https://www.youtube.com/embed/${video.ytId}?autoplay=1&controls=0&rel=0" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    }

    section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function closeSitePlayer() {
    stopProgressPolling();
    if (ytPlayer && typeof ytPlayer.stopVideo === 'function') {
      ytPlayer.stopVideo();
    } else {
      document.getElementById('yt-player-mount').innerHTML = '';
    }
    document.getElementById('embedded-player-section').classList.add('hidden');
    state.currentVideoId = null;
    renderTimeline();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderAll() {
    updateProgressHeader();
    renderMonthPills();
    renderCalendar();
    renderTimeline();
    renderNotes();
  }

  function bindEvents() {
    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        state.activeTab = tab;
        document.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.tab === tab);
          b.setAttribute('aria-selected', String(b.dataset.tab === tab));
        });
        document.getElementById('classes-view').classList.toggle('active', tab === 'classes');
        document.getElementById('notes-view').classList.toggle('active', tab === 'notes');
      });
    });

    // Search
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      clearSearchBtn.classList.toggle('hidden', !state.search);
      renderTimeline();
      renderNotes();
    });
    clearSearchBtn.addEventListener('click', () => {
      state.search = '';
      searchInput.value = '';
      clearSearchBtn.classList.add('hidden');
      renderTimeline();
      renderNotes();
    });

    // Calendar month nav
    document.getElementById('prev-month-btn').addEventListener('click', () => {
      const idx = state.months.indexOf(state.calendarMonth);
      if (idx > 0) {
        state.calendarMonth = state.months[idx - 1];
        renderCalendar();
      }
    });
    document.getElementById('next-month-btn').addEventListener('click', () => {
      const idx = state.months.indexOf(state.calendarMonth);
      if (idx !== -1 && idx < state.months.length - 1) {
        state.calendarMonth = state.months[idx + 1];
        renderCalendar();
      }
    });

    document.getElementById('reset-date-btn').addEventListener('click', () => {
      state.selectedMonth = 'all';
      state.selectedDate = null;
      renderAll();
    });

    // Filters
    document.getElementById('instructor-filter').addEventListener('change', (e) => {
      state.instructor = e.target.value;
      renderTimeline();
    });
    document.getElementById('subject-filter').addEventListener('change', (e) => {
      state.subject = e.target.value;
      renderTimeline();
    });
    document.getElementById('status-filter').addEventListener('change', (e) => {
      state.status = e.target.value;
      renderTimeline();
    });
    document.getElementById('sort-order').addEventListener('change', (e) => {
      state.sortOrder = e.target.value;
      renderTimeline();
    });

    document.getElementById('clear-all-filters').addEventListener('click', () => {
      state.selectedMonth = 'all';
      state.selectedDate = null;
      state.instructor = 'all';
      state.subject = 'all';
      state.status = 'all';
      state.search = '';
      document.getElementById('instructor-filter').value = 'all';
      document.getElementById('subject-filter').value = 'all';
      document.getElementById('status-filter').value = 'all';
      document.getElementById('search-input').value = '';
      document.getElementById('clear-search').classList.add('hidden');
      renderAll();
    });

    // Embedded Player Site Controls
    document.getElementById('close-player-btn').addEventListener('click', closeSitePlayer);

    document.getElementById('ctrl-play').addEventListener('click', () => {
      if (!ytPlayer || typeof ytPlayer.getPlayerState !== 'function') return;
      const st = ytPlayer.getPlayerState();
      if (typeof YT !== 'undefined' && st === YT.PlayerState.PLAYING) {
        ytPlayer.pauseVideo();
      } else {
        ytPlayer.playVideo();
      }
    });

    document.getElementById('ctrl-rew').addEventListener('click', () => {
      if (!ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
      ytPlayer.seekTo(Math.max(0, ytPlayer.getCurrentTime() - 10), true);
    });

    document.getElementById('ctrl-fwd').addEventListener('click', () => {
      if (!ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
      const dur = ytPlayer.getDuration() || 0;
      ytPlayer.seekTo(Math.min(dur || ytPlayer.getCurrentTime() + 10, ytPlayer.getCurrentTime() + 10), true);
    });

    const seekSlider = document.getElementById('seek-slider');
    seekSlider.addEventListener('input', () => {
      isSeeking = true;
      document.getElementById('time-current').textContent = formatTime(parseFloat(seekSlider.value));
    });
    seekSlider.addEventListener('change', () => {
      isSeeking = false;
      if (ytPlayer && typeof ytPlayer.seekTo === 'function') {
        ytPlayer.seekTo(parseFloat(seekSlider.value), true);
      }
    });

    document.getElementById('ctrl-mute').addEventListener('click', () => {
      if (!ytPlayer || typeof ytPlayer.isMuted !== 'function') return;
      const btn = document.getElementById('ctrl-mute');
      if (ytPlayer.isMuted()) {
        ytPlayer.unMute();
        btn.textContent = '🔊';
      } else {
        ytPlayer.mute();
        btn.textContent = '🔇';
      }
    });

    document.getElementById('volume-slider').addEventListener('input', (e) => {
      const vol = parseInt(e.target.value, 10);
      if (ytPlayer && typeof ytPlayer.setVolume === 'function') {
        ytPlayer.setVolume(vol);
        if (vol > 0 && ytPlayer.isMuted && ytPlayer.isMuted()) ytPlayer.unMute();
        document.getElementById('ctrl-mute').textContent = vol === 0 ? '🔇' : '🔊';
      }
    });

    document.getElementById('ctrl-speed').addEventListener('change', (e) => {
      const rate = parseFloat(e.target.value);
      if (ytPlayer && typeof ytPlayer.setPlaybackRate === 'function') {
        ytPlayer.setPlaybackRate(rate);
      }
    });

    document.getElementById('ctrl-watched').addEventListener('click', () => {
      if (state.currentVideoId != null) {
        toggleWatched(state.currentVideoId);
      }
    });

    document.getElementById('ctrl-prev').addEventListener('click', () => {
      const list = getOrderedPlayableVideos();
      const idx = list.findIndex((v) => v.id === state.currentVideoId);
      if (idx > 0) playVideoInSite(list[idx - 1]);
    });

    document.getElementById('ctrl-next').addEventListener('click', () => {
      const list = getOrderedPlayableVideos();
      const idx = list.findIndex((v) => v.id === state.currentVideoId);
      if (idx !== -1 && idx < list.length - 1) playVideoInSite(list[idx + 1]);
    });

    document.getElementById('ctrl-fullscreen').addEventListener('click', () => {
      const stage = document.getElementById('player-stage');
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else if (stage.requestFullscreen) {
        stage.requestFullscreen();
      }
    });
  }

  async function init() {
    initTheme();
    loadWatched();
    await loadData();
    if (state.meta.course_name) {
      document.getElementById('course-title').textContent = state.meta.course_name;
    }
    populateFilterDropdowns();
    bindEvents();
    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
