import React, { useEffect, useMemo, useState } from 'react';
import metaJson from '../meta.json';
import videosJson from '../videos.json';
import notesJson from '../notes.json';
import { parseNoteItem, parseVideoItem } from './utils/parseCourseData';
import { formatBSDateNepali, formatBSMonthNepali } from './utils/nepaliDate';
import Header from './components/Header';
import NepaliCalendar from './components/NepaliCalendar';
import FiltersPanel from './components/FiltersPanel';
import VideoPlayer from './components/VideoPlayer';
import ClassTimeline from './components/ClassTimeline';
import NotesGrid from './components/NotesGrid';
import LoginScreen from './components/LoginScreen';

const STORAGE_KEY_WATCHED = 'ntc4_watched_videos_v1';
const STORAGE_KEY_THEME = 'ntc4_theme_v1';
const STORAGE_KEY_USER = 'ntc4_user_session_v1';
const STORAGE_KEY_LAST_USER = 'ntc4_last_user_v1';

function readInitialQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    tab: params.get('tab') === 'notes' ? 'notes' : 'classes',
    date: params.get('date') || null,
    month: params.get('month') || 'all',
    instructor: params.get('instructor') || 'all',
    subject: params.get('subject') || 'all',
    status: params.get('status') || 'all',
    sort: params.get('sort') === 'asc' ? 'asc' : 'desc',
    q: params.get('q') || '',
    videoId: params.get('video') ? Number(params.get('video')) : null,
  };
}

export default function App() {
  const courseName = metaJson?.course_name || 'नेपाल टेलिकम NTC तह ४ प्रशासन सहायक 2082';
  const initialQuery = useMemo(() => readInitialQuery(), []);

  const allVideos = useMemo(
    () => (videosJson?.data?.data || []).map(parseVideoItem),
    []
  );
  const allNotes = useMemo(
    () => (notesJson?.data?.data || []).map(parseNoteItem),
    []
  );

  const months = useMemo(
    () => [...new Set(allVideos.map((v) => v.bsMonth).filter(Boolean))].sort(),
    [allVideos]
  );
  const instructors = useMemo(
    () => [...new Set(allVideos.map((v) => v.instructor))].sort(),
    [allVideos]
  );
  const subjects = useMemo(
    () => [...new Set(allVideos.map((v) => v.subject))].sort(),
    [allVideos]
  );

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [lastUser, setLastUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LAST_USER);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) || 'light';
    } catch {
      return 'light';
    }
  });

  const [watchedSet, setWatchedSet] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_WATCHED) || '[]');
      return new Set(Array.isArray(saved) ? saved : []);
    } catch {
      return new Set();
    }
  });

  const [activeTab, setActiveTab] = useState(initialQuery.tab);
  const [selectedMonth, setSelectedMonth] = useState(
    initialQuery.date ? initialQuery.date.slice(0, 7) : initialQuery.month
  );
  const [calendarMonth, setCalendarMonth] = useState(() => {
    if (initialQuery.date) return initialQuery.date.slice(0, 7);
    if (initialQuery.month !== 'all') return initialQuery.month;
    return months[months.length - 1] || '2083-04';
  });
  const [selectedDate, setSelectedDate] = useState(initialQuery.date);
  const [instructor, setInstructor] = useState(initialQuery.instructor);
  const [subject, setSubject] = useState(initialQuery.subject);
  const [status, setStatus] = useState(initialQuery.status);
  const [sortOrder, setSortOrder] = useState(initialQuery.sort);
  const [search, setSearch] = useState(initialQuery.q);
  const [currentVideo, setCurrentVideo] = useState(() => {
    if (!initialQuery.videoId) return null;
    return allVideos.find((v) => v.id === initialQuery.videoId && v.ytId) || null;
  });

  // Sync URL query parameters with current state
  useEffect(() => {
    const params = new URLSearchParams();
    if (activeTab !== 'classes') params.set('tab', activeTab);
    if (selectedDate) {
      params.set('date', selectedDate);
    } else if (selectedMonth !== 'all') {
      params.set('month', selectedMonth);
    }
    if (instructor !== 'all') params.set('instructor', instructor);
    if (subject !== 'all') params.set('subject', subject);
    if (status !== 'all') params.set('status', status);
    if (sortOrder !== 'desc') params.set('sort', sortOrder);
    if (search.trim()) params.set('q', search.trim());
    if (currentVideo?.id) params.set('video', String(currentVideo.id));

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [activeTab, selectedDate, selectedMonth, instructor, subject, status, sortOrder, search, currentVideo?.id]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_WATCHED, JSON.stringify([...watchedSet]));
    } catch {}
  }, [watchedSet]);

  function handleToggleWatched(id) {
    setWatchedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleAutoMarkWatched(id) {
    setWatchedSet((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allVideos.filter((v) => {
      if (selectedDate && v.bsDate !== selectedDate) return false;
      if (!selectedDate && selectedMonth !== 'all' && v.bsMonth !== selectedMonth) return false;
      if (instructor !== 'all' && v.instructor !== instructor) return false;
      if (subject !== 'all' && v.subject !== subject) return false;
      if (status === 'watched' && !watchedSet.has(v.id)) return false;
      if (status === 'unwatched' && watchedSet.has(v.id)) return false;
      if (q) {
        const hay = `${v.rawTitle} ${v.bsDate || ''} ${formatBSDateNepali(v.bsDate)} ${v.instructor} ${v.subject}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allVideos, selectedDate, selectedMonth, instructor, subject, status, search, watchedSet]);

  const groupedDates = useMemo(() => {
    const groups = new Map();
    for (const v of filteredVideos) {
      const key = v.bsDate || '0000-00-00';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(v);
    }
    const sortedKeys = [...groups.keys()].sort((a, b) =>
      sortOrder === 'desc' ? b.localeCompare(a) : a.localeCompare(b)
    );
    return sortedKeys.map((k) => [
      k,
      groups.get(k).slice().sort((a, b) => a.timeMinutes - b.timeMinutes),
    ]);
  }, [filteredVideos, sortOrder]);

  const orderedPlayable = useMemo(() => {
    const list = [];
    for (const [, items] of groupedDates) {
      for (const v of items) {
        if (v.ytId) list.push(v);
      }
    }
    return list;
  }, [groupedDates]);

  const currentPlayIndex = currentVideo
    ? orderedPlayable.findIndex((v) => v.id === currentVideo.id)
    : -1;

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allNotes;
    return allNotes.filter((n) =>
      `${n.title} ${n.bsDate || ''} ${n.updatedAt}`.toLowerCase().includes(q)
    );
  }, [allNotes, search]);

  const hasActiveFilter =
    Boolean(selectedDate) ||
    selectedMonth !== 'all' ||
    instructor !== 'all' ||
    subject !== 'all' ||
    status !== 'all' ||
    search.trim() !== '';

  function handleClearAllFilters() {
    setSelectedMonth('all');
    setSelectedDate(null);
    setInstructor('all');
    setSubject('all');
    setStatus('all');
    setSearch('');
  }

  function handleLogin(userObj) {
    setUser(userObj);
    setLastUser(userObj);
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userObj));
      localStorage.setItem(STORAGE_KEY_LAST_USER, JSON.stringify(userObj));
    } catch {}
  }

  function handleLogout() {
    setCurrentVideo(null);
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY_USER);
    } catch {}
  }

  const summaryParts = [`${filteredVideos.length} कक्षा फेला पर्यो`];
  if (selectedDate) {
    summaryParts.push(`मिति: ${formatBSDateNepali(selectedDate)} (${selectedDate})`);
  } else if (selectedMonth !== 'all') {
    summaryParts.push(`महिना: ${formatBSMonthNepali(selectedMonth)}`);
  }

  const watchedCount = allVideos.filter((v) => watchedSet.has(v.id)).length;

  if (!user) {
    return (
      <LoginScreen
        courseName={courseName}
        lastUser={lastUser}
        onLogin={handleLogin}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />
    );
  }

  return (
    <>
      <Header
        courseName={courseName}
        watchedCount={watchedCount}
        totalCount={allVideos.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        user={user}
        onLogout={handleLogout}
      />

      <nav className="main-nav">
        <div className="container nav-inner">
          <div className="tab-group" role="tablist">
            <button
              className={`tab-btn ${activeTab === 'classes' ? 'active' : ''}`}
              type="button"
              role="tab"
              aria-selected={activeTab === 'classes'}
              onClick={() => setActiveTab('classes')}
            >
              📅 कक्षा तालिका (Videos) <span className="count-chip">{allVideos.length}</span>
            </button>
            <button
              className={`tab-btn ${activeTab === 'notes' ? 'active' : ''}`}
              type="button"
              role="tab"
              aria-selected={activeTab === 'notes'}
              onClick={() => setActiveTab('notes')}
            >
              📄 अध्ययन सामग्री (Notes) <span className="count-chip">{allNotes.length}</span>
            </button>
          </div>

          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="विषय, शिक्षक, मिति (जस्तै 2083-04-28) खोज्नुहोस्..."
              autoComplete="off"
            />
            {search && (
              <button
                className="clear-btn"
                type="button"
                onClick={() => setSearch('')}
                title="खोज सफा गर्नुहोस्"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="container main-content">
        {activeTab === 'classes' ? (
          <section className="view-section active">
            <div className="layout-grid">
              <aside className="sidebar">
                <NepaliCalendar
                  months={months}
                  videos={allVideos}
                  selectedMonth={selectedMonth}
                  calendarMonth={calendarMonth}
                  selectedDate={selectedDate}
                  onSelectMonth={(ym) => {
                    setSelectedMonth(ym);
                    setCalendarMonth(ym);
                    setSelectedDate(null);
                  }}
                  onChangeCalendarMonth={setCalendarMonth}
                  onSelectDate={(fullDate, ym) => {
                    setSelectedDate((prev) => (prev === fullDate ? null : fullDate));
                    setSelectedMonth(ym);
                  }}
                  onResetDate={() => {
                    setSelectedMonth('all');
                    setSelectedDate(null);
                  }}
                />

                <FiltersPanel
                  instructors={instructors}
                  subjects={subjects}
                  instructor={instructor}
                  subject={subject}
                  status={status}
                  sortOrder={sortOrder}
                  onChangeInstructor={setInstructor}
                  onChangeSubject={setSubject}
                  onChangeStatus={setStatus}
                  onChangeSortOrder={setSortOrder}
                />
              </aside>

              <div className="timeline-area">
                <VideoPlayer
                  video={currentVideo}
                  isWatched={currentVideo ? watchedSet.has(currentVideo.id) : false}
                  hasPrev={currentPlayIndex > 0}
                  hasNext={
                    currentPlayIndex !== -1 && currentPlayIndex < orderedPlayable.length - 1
                  }
                  onPrev={() =>
                    currentPlayIndex > 0 &&
                    setCurrentVideo(orderedPlayable[currentPlayIndex - 1])
                  }
                  onNext={() =>
                    currentPlayIndex !== -1 &&
                    currentPlayIndex < orderedPlayable.length - 1 &&
                    setCurrentVideo(orderedPlayable[currentPlayIndex + 1])
                  }
                  onToggleWatched={handleToggleWatched}
                  onAutoMarkWatched={handleAutoMarkWatched}
                  onClose={() => setCurrentVideo(null)}
                />

                <div className="results-bar">
                  <div className="results-summary">{summaryParts.join(' • ')}</div>
                  {hasActiveFilter && (
                    <button
                      className="btn-outline"
                      type="button"
                      onClick={handleClearAllFilters}
                    >
                      फिल्टर हटाउनुहोस्
                    </button>
                  )}
                </div>

                <ClassTimeline
                  groupedDates={groupedDates}
                  currentVideoId={currentVideo?.id || null}
                  watchedSet={watchedSet}
                  onPlayVideo={(v) => setCurrentVideo(v)}
                  onToggleWatched={handleToggleWatched}
                />
              </div>
            </div>
          </section>
        ) : (
          <NotesGrid notes={filteredNotes} />
        )}
      </main>
    </>
  );
}
