import React from 'react';
import Icon from './Icon';
import { toNepaliDigits } from '../utils/nepaliDate';

export default function Header({ courseName, watchedCount, totalCount, theme, onToggleTheme }) {
  const pct = totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;

  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden>
            NTC
          </div>
          <div className="brand-text">
            <h1 className="course-title">{courseName}</h1>
            <p className="course-subtitle">तह ४ · प्रशासन सहायक · पाठ्यक्रम अनुसार भिडियो कक्षा र नोट्स</p>
          </div>
        </div>

        <div className="header-actions">
          <div className="progress-pill" title="तपाईंको अध्ययन प्रगति">
            <div className="progress-text">
              <span className="progress-label">प्रगति</span>
              <strong>
                {toNepaliDigits(watchedCount)}/{toNepaliDigits(totalCount)}
              </strong>
              <span className="progress-pct">{toNepaliDigits(pct)}%</span>
            </div>
            <div className="progress-bar-wrap">
              <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <button
            className="icon-btn"
            type="button"
            onClick={onToggleTheme}
            aria-label="थिम परिवर्तन गर्नुहोस्"
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
