import React from 'react';

export default function Header({
  courseName,
  watchedCount,
  totalCount,
  theme,
  onToggleTheme,
  user,
  onLogout,
}) {
  const pct = totalCount > 0 ? Math.round((watchedCount / totalCount) * 100) : 0;

  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand">
          <div className="brand-badge">NTC तह ४</div>
          <div>
            <h1 className="course-title">{courseName}</h1>
            <p className="course-subtitle">
              नेपाली मिति (बि.सं.) अनुसार व्यवस्थित भिडियो कक्षा र नोट्स
            </p>
          </div>
        </div>

        <div className="header-actions">
          <div className="progress-pill" title="तपाईंको अध्ययन प्रगति">
            <div className="progress-text">
              <span>{watchedCount}</span> / <span>{totalCount}</span> हेरियो ({pct}%)
            </div>
            <div className="progress-bar-wrap">
              <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>

          {user && (
            <div className="user-chip">
              <span
                className="user-name"
                title={[user.email, user.address].filter(Boolean).join(' • ') || user.name}
              >
                👤 {user.name}
              </span>
              <button
                className="btn-outline btn-sm"
                type="button"
                onClick={onLogout}
                title="लगआउट / पुनः लगइन गर्नुहोस्"
              >
                लगआउट
              </button>
            </div>
          )}

          <button
            className="icon-btn"
            type="button"
            onClick={onToggleTheme}
            aria-label="थिम परिवर्तन गर्नुहोस्"
            title="Dark / Light Mode"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </div>
    </header>
  );
}
