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
import Icon from './components/Icon';
import SyllabusView, { SyllabusFilters } from './components/SyllabusView';
import { mapVideoToTopics } from './utils/mapSyllabus';
import { buildSyllabusTree, syllabusCoverage } from './utils/syllabusTree';
import { TOPIC_BY_ID } from './data/syllabus';

const STORAGE_KEY_WATCHED = 'ntc4_watched_videos_v1';
const STORAGE_KEY_THEME = 'ntc4_theme_v1';
const STORAGE_KEY_TOPIC_DONE = 'ntc4_topic_done_v1';

function loadSet(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

// A class matches a topic filter if it is mapped to that line or to one of its sub-lines.
function videoInTopic(v, topic) {
  if (topic === 'all') return true;
  return v.topicIds.some((id) => id === topic || TOPIC_BY_ID[id]?.parentId === topic);
}

function readInitialQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    tab: ['notes', 'classes'].includes(params.get('tab')) ? params.get('tab') : 'syllabus',
    paper: params.get('paper') || 'all',
    section: params.get('section') || 'all',
    topic: params.get('topic') || 'all',
    coverage: params.get('cov') || 'all',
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
    () =>
      (videosJson?.data?.data || []).map((item) => {
        const v = parseVideoItem(item);
        // Titles like "1.1.1 || नेपालको भूगोल" put the topic name in the next segment.
        const title = /[^\d.\s|]/.test(v.title) ? v.title : `${v.title} ${v.subject}`.trim();
        return { ...v, title, topicIds: mapVideoToTopics(v.rawTitle) };
      }),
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

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) || 'light';
    } catch {
      return 'light';
    }
  });

  const [watchedSet, setWatchedSet] = useState(() => loadSet(STORAGE_KEY_WATCHED));
  const [topicDone, setTopicDone] = useState(() => loadSet(STORAGE_KEY_TOPIC_DONE));
  const [syPaper, setSyPaper] = useState(initialQuery.paper);
  const [sySection, setSySection] = useState(initialQuery.section);
  const [syTopic, setSyTopic] = useState(initialQuery.topic);
  const [syCoverage, setSyCoverage] = useState(initialQuery.coverage);
  const [expanded, setExpanded] = useState(() => new Set());
  const [filtersOpen, setFiltersOpen] = useState(false);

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
    if (activeTab !== 'syllabus') params.set('tab', activeTab);
    if (syPaper !== 'all') params.set('paper', syPaper);
    if (sySection !== 'all') params.set('section', sySection);
    if (syTopic !== 'all') params.set('topic', syTopic);
    if (syCoverage !== 'all') params.set('cov', syCoverage);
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
  }, [activeTab, selectedDate, selectedMonth, instructor, subject, status, sortOrder, search, currentVideo?.id, syPaper, sySection, syTopic, syCoverage]);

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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TOPIC_DONE, JSON.stringify([...topicDone]));
    } catch {}
  }, [topicDone]);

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
      if (!videoInTopic(v, syTopic)) return false;
      if (q) {
        const hay = `${v.rawTitle} ${v.bsDate || ''} ${formatBSDateNepali(v.bsDate)} ${v.instructor} ${v.subject}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allVideos, selectedDate, selectedMonth, instructor, subject, status, search, watchedSet, syTopic]);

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

  // ---------- Syllabus (LMS) view ----------
  const videoFilterActive =
    Boolean(selectedDate) || selectedMonth !== 'all' || instructor !== 'all' || status !== 'all';

  const syllabusTree = useMemo(
    () =>
      buildSyllabusTree({
        videos: allVideos,
        watchedSet,
        topicDone,
        search,
        videoFilterActive,
        paper: syPaper,
        section: sySection,
        topic: syTopic,
        coverage: syCoverage,
        passVideo: (v) => {
          if (selectedDate && v.bsDate !== selectedDate) return false;
          if (!selectedDate && selectedMonth !== 'all' && v.bsMonth !== selectedMonth) return false;
          if (instructor !== 'all' && v.instructor !== instructor) return false;
          if (status === 'watched' && !watchedSet.has(v.id)) return false;
          if (status === 'unwatched' && watchedSet.has(v.id)) return false;
          return true;
        },
      }),
    [allVideos, watchedSet, topicDone, search, videoFilterActive, syPaper, sySection, syTopic, syCoverage, selectedDate, selectedMonth, instructor, status]
  );

  // Full syllabus-order playlist (no filters) to find the next unwatched lesson.
  const fullSyllabusPlaylist = useMemo(
    () =>
      buildSyllabusTree({
        videos: allVideos,
        watchedSet: new Set(),
        topicDone: new Set(),
        search: '',
        paper: 'all',
        section: 'all',
        topic: 'all',
        coverage: 'all',
        passVideo: () => true,
      }).playlist,
    [allVideos]
  );
  const nextUpVideo = fullSyllabusPlaylist.find((v) => !watchedSet.has(v.id)) || null;
  const nextUp = nextUpVideo
    ? { video: nextUpVideo, code: TOPIC_BY_ID[nextUpVideo.topicIds[0]]?.code || '★' }
    : null;

  const coverage = useMemo(
    () => syllabusCoverage(allVideos, watchedSet, topicDone),
    [allVideos, watchedSet, topicDone]
  );

  const syllabusFilterActive =
    videoFilterActive || search.trim() !== '' || syPaper !== 'all' || sySection !== 'all' || syTopic !== 'all' || syCoverage !== 'all';

  // All line ids currently visible in the syllabus tree.
  const visibleRowIds = useMemo(() => {
    const ids = [];
    for (const p of syllabusTree.papers)
      for (const s of p.sections)
        for (const r of s.rows) {
          ids.push(r.id);
          for (const c of r.children) ids.push(c.id);
        }
    if (syllabusTree.extra) ids.push('extra');
    return ids;
  }, [syllabusTree]);

  // When a filter changes, open every visible line so matching classes show straight away.
  useEffect(() => {
    if (syllabusFilterActive && syCoverage !== 'without') setExpanded(new Set(visibleRowIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, selectedMonth, instructor, status, search, syPaper, sySection, syTopic, syCoverage]);

  function toggleExpand(id) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleTopicDone(id) {
    setTopicDone((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openTopicInSyllabus(id) {
    setActiveTab('syllabus');
    setSyPaper('all');
    setSySection('all');
    setSyTopic(id);
    setSyCoverage('all');
  }

  function playFromSyllabus(v) {
    const tid = v.topicIds[0];
    const parent = TOPIC_BY_ID[tid]?.parentId;
    setExpanded((prev) => new Set([...prev, tid, ...(parent ? [parent] : [])]));
    const inFiltered = syllabusTree.playlist.some((x) => x.id === v.id);
    openVideo(v, inFiltered ? syllabusTree.playlist : fullSyllabusPlaylist);
  }

  // The queue is captured when a lesson is opened, so filters changed behind the
  // popup do not reshuffle next/previous.
  const [playerQueue, setPlayerQueue] = useState(null);
  const [playerGroupBy, setPlayerGroupBy] = useState(initialQuery.tab === 'syllabus' ? 'topic' : 'date');
  const playlist =
    playerQueue || (activeTab === 'syllabus' ? syllabusTree.playlist : orderedPlayable);
  const currentPlayIndex = currentVideo
    ? playlist.findIndex((v) => v.id === currentVideo.id)
    : -1;

  function openVideo(v, queue) {
    const list = queue && queue.some((x) => x.id === v.id) ? queue : [v];
    setPlayerQueue(list);
    setPlayerGroupBy(activeTab === 'syllabus' ? 'topic' : 'date');
    setCurrentVideo(v);
  }

  function closeVideo() {
    setCurrentVideo(null);
    setPlayerQueue(null);
  }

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
    search.trim() !== '' ||
    syTopic !== 'all';

  function handleClearAllFilters() {
    setSyPaper('all');
    setSySection('all');
    setSyTopic('all');
    setSyCoverage('all');
    setSelectedMonth('all');
    setSelectedDate(null);
    setInstructor('all');
    setSubject('all');
    setStatus('all');
    setSearch('');
  }

  const summaryParts = [`${filteredVideos.length} कक्षा फेला पर्यो`];
  if (selectedDate) {
    summaryParts.push(`मिति: ${formatBSDateNepali(selectedDate)} (${selectedDate})`);
  } else if (selectedMonth !== 'all') {
    summaryParts.push(`महिना: ${formatBSMonthNepali(selectedMonth)}`);
  }

  const watchedCount = allVideos.filter((v) => watchedSet.has(v.id)).length;

  // Number of active filters, shown on the mobile filter toggle.
  const activeFilterCount = [
    Boolean(selectedDate) || selectedMonth !== 'all',
    instructor !== 'all',
    status !== 'all',
    syTopic !== 'all',
    activeTab === 'syllabus' && syPaper !== 'all',
    activeTab === 'syllabus' && sySection !== 'all',
    activeTab === 'syllabus' && syCoverage !== 'all',
    activeTab === 'classes' && subject !== 'all',
  ].filter(Boolean).length;

  const syllabusLineCount = syllabusTree.papers.reduce(
    (n, p) => n + p.sections.reduce((m, sec) => m + sec.lineCount, 0),
    syllabusTree.extra ? 1 : 0
  );
  const syllabusClassCount = syllabusTree.playlist.length;
  const syllabusSummaryParts = [
    `${syllabusLineCount} पाठ्यक्रम बुँदा`,
    `${syllabusClassCount} कक्षा (पाठ्यक्रमको क्रममा)`,
  ];
  if (selectedDate) {
    syllabusSummaryParts.push(`मिति: ${formatBSDateNepali(selectedDate)} मा पढाइएका बुँदा`);
  } else if (selectedMonth !== 'all') {
    syllabusSummaryParts.push(`महिना: ${formatBSMonthNepali(selectedMonth)}`);
  }
  const syllabusSummary = syllabusSummaryParts.join(' • ');

  return (
    <>
      <Header
        courseName={courseName}
        watchedCount={watchedCount}
        totalCount={allVideos.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <nav className="main-nav">
        <div className="container nav-inner">
          <div className="tab-group" role="tablist">
            <button
              className={`tab-btn ${activeTab === 'syllabus' ? 'active' : ''}`}
              type="button"
              role="tab"
              aria-selected={activeTab === 'syllabus'}
              onClick={() => setActiveTab('syllabus')}
            >
              <Icon name="book" size={16} /> पाठ्यक्रम
              <span className="tab-sub">Syllabus</span>
            </button>
            <button
              className={`tab-btn ${activeTab === 'classes' ? 'active' : ''}`}
              type="button"
              role="tab"
              aria-selected={activeTab === 'classes'}
              onClick={() => setActiveTab('classes')}
            >
              <Icon name="calendar" size={16} /> कक्षा तालिका
              <span className="count-chip">{allVideos.length}</span>
            </button>
            <button
              className={`tab-btn ${activeTab === 'notes' ? 'active' : ''}`}
              type="button"
              role="tab"
              aria-selected={activeTab === 'notes'}
              onClick={() => setActiveTab('notes')}
            >
              <Icon name="file" size={16} /> नोट्स
              <span className="count-chip">{allNotes.length}</span>
            </button>
          </div>

          <div className="search-box">
            <span className="search-icon">
              <Icon name="search" size={16} />
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="बुँदा, विषय, शिक्षक वा मिति (2083-04-28) खोज्नुहोस्…"
              autoComplete="off"
            />
            {search && (
              <button
                className="clear-btn"
                type="button"
                onClick={() => setSearch('')}
                title="खोज सफा गर्नुहोस्"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="container main-content">
        {activeTab === 'notes' ? (
          <NotesGrid notes={filteredNotes} />
        ) : (
          <section className="view-section active">
            <div className="mobile-filter-bar">
              <button
                type="button"
                className={`btn btn-outline ${filtersOpen ? 'is-on' : ''}`}
                onClick={() => setFiltersOpen((o) => !o)}
                aria-expanded={filtersOpen}
                aria-controls="sidebar-panel"
              >
                <Icon name="filter" size={15} /> फिल्टर र मिति
                {activeFilterCount > 0 && <span className="count-chip">{activeFilterCount}</span>}
                <Icon name={filtersOpen ? 'chevronDown' : 'chevronRight'} size={14} />
              </button>
              {activeFilterCount > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleClearAllFilters}>
                  <Icon name="close" size={13} /> हटाउनुहोस्
                </button>
              )}
            </div>
            <div className="layout-grid">
              <aside id="sidebar-panel" className={`sidebar ${filtersOpen ? 'open' : ''}`}>
                {activeTab === 'syllabus' && (
                  <SyllabusFilters
                    paper={syPaper}
                    section={sySection}
                    topic={syTopic}
                    coverage={syCoverage}
                    instructor={instructor}
                    status={status}
                    instructors={instructors}
                    onChange={(patch) => {
                      if ('paper' in patch) setSyPaper(patch.paper);
                      if ('section' in patch) setSySection(patch.section);
                      if ('topic' in patch) setSyTopic(patch.topic);
                      if ('coverage' in patch) setSyCoverage(patch.coverage);
                      if ('instructor' in patch) setInstructor(patch.instructor);
                      if ('status' in patch) setStatus(patch.status);
                    }}
                  />
                )}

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

                {activeTab === 'classes' && (
                  <FiltersPanel
                    instructors={instructors}
                    subjects={subjects}
                    instructor={instructor}
                    subject={subject}
                    status={status}
                    sortOrder={sortOrder}
                    topic={syTopic}
                    onChangeInstructor={setInstructor}
                    onChangeSubject={setSubject}
                    onChangeStatus={setStatus}
                    onChangeSortOrder={setSortOrder}
                    onChangeTopic={setSyTopic}
                  />
                )}
              </aside>

              <div className="timeline-area">

                {activeTab === 'syllabus' ? (
                  <SyllabusView
                    tree={syllabusTree}
                    coverage={coverage}
                    nextUp={nextUp}
                    onContinue={() => nextUp && playFromSyllabus(nextUp.video)}
                    summary={syllabusSummary}
                    hasActiveFilter={syllabusFilterActive}
                    onClearFilters={handleClearAllFilters}
                    onExpandAll={() => setExpanded(new Set(visibleRowIds))}
                    onCollapseAll={() => setExpanded(new Set())}
                    ctx={{
                      expanded,
                      onToggleExpand: toggleExpand,
                      watchedSet,
                      currentVideoId: currentVideo?.id || null,
                      onPlay: playFromSyllabus,
                      onToggleWatched: handleToggleWatched,
                      topicDone,
                      onToggleTopicDone: toggleTopicDone,
                    }}
                  />
                ) : (
                  <>
                    <div className="results-bar">
                      <div className="results-summary">{summaryParts.join(' • ')}</div>
                      {hasActiveFilter && (
                        <button className="btn-outline" type="button" onClick={handleClearAllFilters}>
                          फिल्टर हटाउनुहोस्
                        </button>
                      )}
                    </div>

                    <ClassTimeline
                      groupedDates={groupedDates}
                      currentVideoId={currentVideo?.id || null}
                      watchedSet={watchedSet}
                      onPlayVideo={(v) => openVideo(v, orderedPlayable)}
                      onToggleWatched={handleToggleWatched}
                      onOpenTopic={openTopicInSyllabus}
                    />
                  </>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      <VideoPlayer
        video={currentVideo}
        playlist={playlist}
        groupBy={playerGroupBy}
        watchedSet={watchedSet}
        isWatched={currentVideo ? watchedSet.has(currentVideo.id) : false}
        hasPrev={currentPlayIndex > 0}
        hasNext={currentPlayIndex !== -1 && currentPlayIndex < playlist.length - 1}
        onPrev={() => currentPlayIndex > 0 && setCurrentVideo(playlist[currentPlayIndex - 1])}
        onNext={() =>
          currentPlayIndex !== -1 &&
          currentPlayIndex < playlist.length - 1 &&
          setCurrentVideo(playlist[currentPlayIndex + 1])
        }
        onSelect={(v) => setCurrentVideo(v)}
        onToggleWatched={handleToggleWatched}
        onAutoMarkWatched={handleAutoMarkWatched}
        onClose={closeVideo}
      />
    </>
  );
}
