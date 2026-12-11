import React from 'react';
import { formatBSDateNepali, getBSWeekday, toNepaliDigits } from '../utils/nepaliDate';
import { TOPIC_BY_ID } from '../data/syllabus';
import Icon from './Icon';

export default function ClassTimeline({ groupedDates, currentVideoId, watchedSet, onPlayVideo, onToggleWatched, onOpenTopic }) {
  if (groupedDates.length === 0) {
    return <div className="empty-state">छानिएको मिति वा फिल्टर अनुसार कुनै कक्षा भेटिएन। कृपया फिल्टर परिवर्तन गर्नुहोस्।</div>;
  }

  return (
    <div className="timeline-container">
      {groupedDates.map(([dateKey, items]) => {
        const weekday = getBSWeekday(dateKey);
        return (
          <div key={dateKey} className="date-group">
            <div className="date-group-header">
              <div className="date-group-title">
                <span className="date-strong">{formatBSDateNepali(dateKey)}</span>
                <span className="muted">
                  {dateKey}
                  {weekday ? ` · ${weekday}` : ''}
                </span>
              </div>
              <span className="chip">{toNepaliDigits(items.length)} कक्षा</span>
            </div>

            <ul className="lesson-list flat">
              {items.map((v) => {
                const isWatched = watchedSet.has(v.id);
                const isPlaying = currentVideoId === v.id;
                const playable = Boolean(v.ytId);
                return (
                  <li
                    key={v.id}
                    className={`lesson ${isWatched ? 'is-watched' : ''} ${isPlaying ? 'is-playing' : ''} ${playable ? '' : 'is-disabled'}`}
                    onClick={() => playable && onPlayVideo(v)}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && playable && e.target === e.currentTarget) {
                        e.preventDefault();
                        onPlayVideo(v);
                      }
                    }}
                    tabIndex={playable ? 0 : -1}
                    role="button"
                  >
                    <span className="lesson-play" aria-hidden>
                      <Icon name="play" size={12} />
                    </span>
                    <div className="lesson-main">
                      <div className="lesson-title" title={v.rawTitle}>
                        {v.title}
                      </div>
                      <div className="lesson-meta">
                        {(v.topicIds || []).map((tid) => {
                          const t = TOPIC_BY_ID[tid];
                          if (!t) return null;
                          const label =
                            tid === 'extra' ? '★ अभ्यास' : `${t.paperId === 'p1' ? 'प्र.' : 'द्वि.'} ${toNepaliDigits(t.code)}`;
                          return (
                            <button
                              key={tid}
                              type="button"
                              className="chip chip-primary chip-btn"
                              title={`पाठ्यक्रममा हेर्नुहोस्: ${t.text}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenTopic && onOpenTopic(tid);
                              }}
                            >
                              <Icon name="book" size={11} /> {label}
                            </button>
                          );
                        })}
                        {v.time && (
                          <span>
                            <Icon name="clock" size={12} /> {v.time}
                          </span>
                        )}
                        <span>
                          <Icon name="user" size={12} /> {v.instructor}
                        </span>
                        <span className="muted">{v.subject}</span>
                        {isPlaying && <span className="chip chip-primary">चलिरहेको</span>}
                      </div>
                    </div>
                    <button
                      className={`check-btn ${isWatched ? 'checked' : ''}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWatched(v.id);
                      }}
                      title={isWatched ? 'नहेरेको बनाउनुहोस्' : 'हेरिसकेको चिन्ह लगाउनुहोस्'}
                      aria-pressed={isWatched}
                    >
                      <Icon name="check" size={14} strokeWidth={2.4} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
