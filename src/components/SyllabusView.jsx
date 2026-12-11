import React from 'react';
import { PAPERS, SYLLABUS_META, FLAT_TOPICS, EXTRA_TOPIC } from '../data/syllabus';
import { formatBSDateNepali, getBSWeekday, toNepaliDigits } from '../utils/nepaliDate';
import Icon from './Icon';

const ne = (code) => toNepaliDigits(code);

function ProgressBar({ pct, small }) {
  return (
    <div className={`bar ${small ? 'bar-sm' : ''}`} title={`${pct}%`}>
      <div className="bar-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Ring({ pct, size = 36 }) {
  const r = (size - 5) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className="ring-fill"
        strokeDasharray={c}
        strokeDashoffset={c - (c * pct) / 100}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="ring-text">
        {ne(pct)}
      </text>
    </svg>
  );
}

export function SyllabusFilters({ paper, section, topic, coverage, instructor, status, instructors, onChange }) {
  const sectionOptions = PAPERS.filter((p) => paper === 'all' || p.id === paper).flatMap((p) =>
    p.sections.map((s) => ({
      id: `${p.id}-s${s.code}`,
      label: `${p.short} · ${ne(s.code)}. ${s.title}${s.khanda ? ` (खण्ड ${s.khanda})` : ''}`,
    }))
  );
  const topicOptions = FLAT_TOPICS.filter(
    (t) =>
      (paper === 'all' || t.paperId === paper) &&
      (section === 'all' || `${t.paperId}-s${t.sectionCode}` === section)
  );

  return (
    <div className="card filter-card">
      <div className="card-header">
        <h2>
          <Icon name="filter" size={15} /> पाठ्यक्रम फिल्टर
        </h2>
      </div>

      <div className="segmented" role="group" aria-label="पत्र">
        {[
          ['all', 'सबै'],
          ['p1', 'प्रथम पत्र'],
          ['p2', 'द्वितीय पत्र'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={paper === id ? 'active' : ''}
            onClick={() => onChange({ paper: id, section: 'all', topic: 'all' })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="filter-group">
        <label htmlFor="sy-section">शीर्षक / खण्ड</label>
        <select id="sy-section" value={section} onChange={(e) => onChange({ section: e.target.value, topic: 'all' })}>
          <option value="all">सबै शीर्षक</option>
          {sectionOptions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="sy-topic">पाठ्यक्रम बुँदा</label>
        <select id="sy-topic" value={topic} onChange={(e) => onChange({ topic: e.target.value })}>
          <option value="all">सबै बुँदा</option>
          {topicOptions.map((t) => (
            <option key={t.id} value={t.id}>
              {t.depth ? '    ' : ''}
              {t.paperId === 'p1' ? 'प्र.' : 'द्वि.'} {ne(t.code)} {t.text.length > 46 ? `${t.text.slice(0, 46)}…` : t.text}
            </option>
          ))}
          {paper === 'all' && section === 'all' && <option value="extra">★ अभिमुखीकरण / QAD / अभ्यास</option>}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="sy-coverage">बुँदाको अवस्था</label>
        <select id="sy-coverage" value={coverage} onChange={(e) => onChange({ coverage: e.target.value })}>
          <option value="all">सबै बुँदा</option>
          <option value="with">कक्षा भएका</option>
          <option value="without">कक्षा नभएका (Gaps)</option>
          <option value="pending">पढ्न बाँकी</option>
          <option value="done">पूरा भएका</option>
        </select>
      </div>

      <div className="filter-row">
        <div className="filter-group">
          <label htmlFor="sy-instructor">शिक्षक</label>
          <select id="sy-instructor" value={instructor} onChange={(e) => onChange({ instructor: e.target.value })}>
            <option value="all">सबै</option>
            {instructors.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="sy-status">कक्षा</label>
          <select id="sy-status" value={status} onChange={(e) => onChange({ status: e.target.value })}>
            <option value="all">सबै</option>
            <option value="unwatched">हेर्न बाँकी</option>
            <option value="watched">हेरिसकेको</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function ClassRow({ v, index, watched, playing, onPlay, onToggleWatched }) {
  const weekday = getBSWeekday(v.bsDate);
  const playable = Boolean(v.ytId);
  return (
    <li
      className={`lesson ${watched ? 'is-watched' : ''} ${playing ? 'is-playing' : ''} ${playable ? '' : 'is-disabled'}`}
      onClick={() => playable && onPlay(v)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && playable && e.target === e.currentTarget) {
          e.preventDefault();
          onPlay(v);
        }
      }}
      tabIndex={playable ? 0 : -1}
      role="button"
      aria-label={`${v.title} हेर्नुहोस्`}
    >
      <span className="lesson-play" aria-hidden>
        <Icon name="play" size={12} />
      </span>
      <span className="lesson-num">{ne(index + 1)}</span>
      <div className="lesson-main">
        <div className="lesson-title" title={v.rawTitle}>
          {v.title}
        </div>
        <div className="lesson-meta">
          <span>
            <Icon name="calendar" size={12} /> {formatBSDateNepali(v.bsDate)}
            {weekday ? `, ${weekday}` : ''}
          </span>
          {v.time && (
            <span>
              <Icon name="clock" size={12} /> {v.time}
            </span>
          )}
          <span>
            <Icon name="user" size={12} /> {v.instructor}
          </span>
          {playing && <span className="chip chip-primary">चलिरहेको</span>}
        </div>
      </div>
      <button
        className={`check-btn ${watched ? 'checked' : ''}`}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleWatched(v.id);
        }}
        title={watched ? 'नहेरेको बनाउनुहोस्' : 'हेरिसकेको चिन्ह लगाउनुहोस्'}
        aria-pressed={watched}
      >
        <Icon name="check" size={14} strokeWidth={2.4} />
      </button>
    </li>
  );
}

function TopicRow({ row, ctx }) {
  const { expanded, onToggleExpand, watchedSet, currentVideoId, onPlay, onToggleWatched, onToggleTopicDone } = ctx;
  const isOpen = expanded.has(row.id);
  const isGroup = row.children.length > 0;
  const expandable = isGroup || row.stats.total > 0;
  const filteredCount = row.shown.length;

  return (
    <div
      className={`topic depth-${row.depth} ${row.done ? 'is-done' : ''} ${isGroup ? 'is-group' : ''} ${isOpen ? 'is-open' : ''}`}
      id={`topic-${row.id}`}
    >
      <div className="topic-head">
        <button
          type="button"
          className="topic-toggle"
          onClick={() => expandable && onToggleExpand(row.id)}
          aria-expanded={expandable ? isOpen : undefined}
          disabled={!expandable}
        >
          <span className="topic-caret">
            {expandable ? <Icon name="chevronRight" size={14} strokeWidth={2.2} /> : null}
          </span>
          <span className="topic-code">{row.id === 'extra' ? '★' : ne(row.code)}</span>
          <span className="topic-body">
            <span className="topic-text">{row.text}</span>
            {row.span && (
              <span className="topic-span">
                {formatBSDateNepali(row.span[0])}
                {row.span[1] !== row.span[0] ? ` — ${formatBSDateNepali(row.span[1])}` : ''}
              </span>
            )}
          </span>
        </button>

        <div className="topic-side">
          {row.stats.total > 0 ? (
            <>
              <span className="topic-count">
                {ne(row.stats.watched)}/{ne(row.stats.total)}
                {filteredCount !== row.stats.total && !isGroup && (
                  <span className="muted"> · फिल्टरमा {ne(filteredCount)}</span>
                )}
              </span>
              <ProgressBar pct={row.stats.pct} small />
            </>
          ) : (
            <span className="chip chip-warning">कक्षा छैन</span>
          )}
          {!isGroup && row.id !== 'extra' && (
            <button
              type="button"
              className={`done-btn ${row.done ? 'checked' : ''}`}
              onClick={() => onToggleTopicDone(row.id)}
              title="यो बुँदा पढिसकेको भए चिन्ह लगाउनुहोस्"
              aria-pressed={row.done}
            >
              <Icon name="check" size={13} strokeWidth={2.4} />
              <span>पूरा</span>
            </button>
          )}
        </div>
      </div>

      {isOpen && isGroup && (
        <div className="topic-children">
          {row.children.map((c) => (
            <TopicRow key={c.id} row={c} ctx={ctx} />
          ))}
        </div>
      )}

      {isOpen && !isGroup && row.shown.length > 0 && (
        <ol className="lesson-list">
          {row.shown.map((v, i) => (
            <ClassRow
              key={v.id}
              v={v}
              index={i}
              watched={watchedSet.has(v.id)}
              playing={currentVideoId === v.id}
              onPlay={onPlay}
              onToggleWatched={onToggleWatched}
            />
          ))}
        </ol>
      )}
      {isOpen && !isGroup && row.shown.length === 0 && row.stats.total > 0 && (
        <div className="topic-empty">यो फिल्टर अनुसार कुनै कक्षा छैन।</div>
      )}
    </div>
  );
}

export default function SyllabusView({
  tree,
  coverage,
  ctx,
  nextUp,
  onContinue,
  summary,
  hasActiveFilter,
  onClearFilters,
  onExpandAll,
  onCollapseAll,
}) {
  const empty = tree.papers.length === 0 && !tree.extra;

  return (
    <>
      <div className="card hero">
        <div className="hero-head">
          <div className="hero-title">
            <span className="eyebrow">{SYLLABUS_META.org}</span>
            <h2>{SYLLABUS_META.title}</h2>
            <div className="hero-meta">
              {SYLLABUS_META.info.map(([k, v]) => (
                <span key={k} className="meta-item">
                  <span className="muted">{k}</span> {v}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="hero-stats">
          {PAPERS.map((p) => {
            const c = coverage[p.id];
            const pct = c.lines ? Math.round((c.done / c.lines) * 100) : 0;
            return (
              <div key={p.id} className="stat">
                <div className="stat-top">
                  <span className="stat-title">{p.title}</span>
                  <span className="stat-pct">{ne(pct)}%</span>
                </div>
                <ProgressBar pct={pct} />
                <div className="stat-nums">
                  <span>
                    <strong>{ne(c.lines)}</strong> बुँदा
                  </span>
                  <span>
                    <strong>{ne(c.taught)}</strong> मा कक्षा
                  </span>
                  <span>
                    <strong>{ne(c.done)}</strong> पूरा
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {nextUp && (
          <button className="continue" type="button" onClick={onContinue}>
            <span className="continue-icon">
              <Icon name="play" size={16} />
            </span>
            <span className="continue-body">
              <span className="continue-label">अर्को पाठ जारी राख्नुहोस् · {ne(nextUp.code)}</span>
              <span className="continue-title">{nextUp.video.title}</span>
            </span>
            <Icon name="chevronRight" size={18} />
          </button>
        )}
      </div>

      <div className="results-bar">
        <div className="results-summary">{summary}</div>
        <div className="toolbar">
          <button className="btn btn-ghost btn-sm" type="button" onClick={onExpandAll}>
            सबै खोल्नुहोस्
          </button>
          <button className="btn btn-ghost btn-sm" type="button" onClick={onCollapseAll}>
            सबै बन्द
          </button>
          {hasActiveFilter && (
            <button className="btn btn-outline btn-sm" type="button" onClick={onClearFilters}>
              <Icon name="close" size={13} /> फिल्टर हटाउनुहोस्
            </button>
          )}
        </div>
      </div>

      {empty && (
        <div className="empty-state">छानिएको फिल्टर अनुसार पाठ्यक्रमको कुनै बुँदा भेटिएन। कृपया फिल्टर परिवर्तन गर्नुहोस्।</div>
      )}

      {tree.papers.map((p) => (
        <section key={p.id} className="paper">
          <div className="paper-head">
            <div>
              <h2>{p.title}</h2>
              <div className="paper-sub">
                {p.format} · {p.marks}
              </div>
            </div>
            <div className="paper-progress">
              <span>
                {ne(p.stats.watched)}/{ne(p.stats.total)} कक्षा हेरियो
              </span>
              <ProgressBar pct={p.stats.pct} />
            </div>
          </div>

          {p.sections.map((s) => (
            <div key={s.id} className="card section">
              <div className="section-head">
                <Ring pct={s.stats.pct} />
                <div className="section-title">
                  <h3>
                    {ne(s.code)}. {s.title}
                  </h3>
                  <div className="section-sub">
                    {s.khanda && <span className="chip">खण्ड ({s.khanda})</span>}
                    {s.marks && <span className="chip">{s.marks}</span>}
                    <span className="muted">
                      {ne(s.lineCount)} बुँदा · {ne(s.stats.watched)}/{ne(s.stats.total)} कक्षा
                    </span>
                  </div>
                </div>
              </div>
              <div className="topics">
                {s.rows.map((r) => (
                  <TopicRow key={r.id} row={r} ctx={ctx} />
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}

      {tree.extra && (
        <section className="paper">
          <div className="card section">
            <div className="section-head">
              <Ring pct={tree.extra.stats.pct} />
              <div className="section-title">
                <h3>अतिरिक्त कक्षा</h3>
                <div className="section-sub">
                  <span className="muted">{EXTRA_TOPIC.text}</span>
                </div>
              </div>
            </div>
            <div className="topics">
              <TopicRow row={tree.extra} ctx={ctx} />
            </div>
          </div>
        </section>
      )}
    </>
  );
}
