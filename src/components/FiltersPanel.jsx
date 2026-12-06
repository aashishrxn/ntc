import React from 'react';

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
}) {
  return (
    <div className="card filter-card">
      <h2>फिल्टर (Filters)</h2>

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
