import React from 'react';
import { FLAT_TOPICS } from '../data/syllabus';
import { toNepaliDigits } from '../utils/nepaliDate';

export default function FiltersPanel({
  instructors,
  subjects,
  instructor,
  subject,
  status,
  sortOrder,
  onChangeInstructor,
  onChangeSubject,
  onChangeStatus,
  onChangeSortOrder,
  topic = 'all',
  onChangeTopic,
}) {
  return (
    <div className="card filter-card">
      <div className="card-header">
        <h2>फिल्टर</h2>
      </div>

      {onChangeTopic && (
        <div className="filter-group">
          <label htmlFor="topic-filter">पाठ्यक्रम बुँदा (Syllabus)</label>
          <select id="topic-filter" value={topic} onChange={(e) => onChangeTopic(e.target.value)}>
            <option value="all">सबै बुँदा</option>
            <optgroup label="प्रथम पत्र — सामान्य ज्ञान र गणित">
              {FLAT_TOPICS.filter((t) => t.paperId === 'p1').map((t) => (
                <option key={t.id} value={t.id}>
                  {toNepaliDigits(t.code)} {t.text.length > 44 ? `${t.text.slice(0, 44)}…` : t.text}
                </option>
              ))}
            </optgroup>
            <optgroup label="द्वितीय पत्र — सेवा सम्बन्धी">
              {FLAT_TOPICS.filter((t) => t.paperId === 'p2').map((t) => (
                <option key={t.id} value={t.id}>
                  {t.depth ? '\u00A0\u00A0\u00A0' : ''}
                  {toNepaliDigits(t.code)} {t.text.length > 44 ? `${t.text.slice(0, 44)}…` : t.text}
                </option>
              ))}
            </optgroup>
            <option value="extra">★ अभिमुखीकरण / QAD / अभ्यास</option>
          </select>
        </div>
      )}

      <div className="filter-group">
        <label htmlFor="instructor-filter">शिक्षक (Instructor)</label>
        <select
          id="instructor-filter"
          value={instructor}
          onChange={(e) => onChangeInstructor(e.target.value)}
        >
          <option value="all">सबै शिक्षक</option>
          {instructors.map((inst) => (
            <option key={inst} value={inst}>
              {inst}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="subject-filter">विषय / ट्याग (Subject)</label>
        <select
          id="subject-filter"
          value={subject}
          onChange={(e) => onChangeSubject(e.target.value)}
        >
          <option value="all">सबै विषय</option>
          {subjects.map((subj) => (
            <option key={subj} value={subj}>
              {subj}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="status-filter">अध्ययन स्थिति (Status)</label>
        <select
          id="status-filter"
          value={status}
          onChange={(e) => onChangeStatus(e.target.value)}
        >
          <option value="all">सबै कक्षा</option>
          <option value="unwatched">हेर्न बाँकी (Unwatched)</option>
          <option value="watched">हेरिसकेको (Watched)</option>
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="sort-order">क्रम (Sort by Date)</label>
        <select
          id="sort-order"
          value={sortOrder}
          onChange={(e) => onChangeSortOrder(e.target.value)}
        >
          <option value="desc">नयाँ मिति पहिले (Latest First)</option>
          <option value="asc">पुरानो मिति पहिले (Oldest First)</option>
        </select>
      </div>
    </div>
  );
}
