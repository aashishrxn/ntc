import React from 'react';
import { formatBSDateNepali, getBSWeekday } from '../utils/nepaliDate';

export default function ClassTimeline({
  groupedDates,
  currentVideoId,
  watchedSet,
  onPlayVideo,
  onToggleWatched,
}) {
  if (groupedDates.length === 0) {
    return (
      <div className="empty-state">
        छानिएको मिति वा फिल्टर अनुसार कुनै कक्षा भेटिएन। कृपया फिल्टर परिवर्तन गर्नुहोस्।
      </div>
    );
  }

  return (
    <div className="timeline-container">
      {groupedDates.map(([dateKey, items]) => {
        const weekday = getBSWeekday(dateKey);
        return (
          <div key={dateKey} className="date-group">
            <div className="date-group-header">
              <div className="date-group-title">
                <span className="bs-date-pill">{formatBSDateNepali(dateKey)}</span>
                <span className="bs-date-sub">
                  {dateKey}
                  {weekday ? ` • ${weekday}` : ''}
                </span>
              </div>
              <span className="day-class-count">{items.length} कक्षा</span>
            </div>

            <div className="class-list">
              {items.map((v) => {
                const isWatched = watchedSet.has(v.id);
                const isPlaying = currentVideoId === v.id;

                return (
                  <div
                    key={v.id}
                    className={`class-item ${isWatched ? 'is-watched' : ''} ${
                      isPlaying ? 'is-playing' : ''
                    }`}
                  >
                    <div className="class-main">
                      <div className="class-badges">
                        {v.time && <span className="tag-badge tag-time">🕒 {v.time}</span>}
                        <span className="tag-badge">{v.subject}</span>
                        <span className="tag-badge tag-instructor">👨‍🏫 {v.instructor}</span>
                        {isWatched && <span className="tag-badge tag-watched">✓ हेरियो</span>}
                        {isPlaying && <span className="tag-badge">▶ चलिरहेको</span>}
                      </div>
                      <div className="class-title">{v.title}</div>
                      <div className="class-raw" title={v.rawTitle}>
                        {v.rawTitle}
                      </div>
                    </div>

                    <div className="class-actions">
                      <button
                        className={`watch-check-btn ${isWatched ? 'watched' : ''}`}
                        type="button"
                        onClick={() => onToggleWatched(v.id)}
                        title={isWatched ? 'नहेरेको बनाउनुहोस्' : 'हेरिसकेको चिन्ह लगाउनुहोस्'}
                      >
                        ✓
                      </button>
                      <button
                        className="play-btn"
                        type="button"
                        disabled={!v.ytId}
                        onClick={() => v.ytId && onPlayVideo(v)}
                      >
                        {v.ytId ? '▶ हेर्नुहोस्' : 'लिङ्क उपलब्ध छैन'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
