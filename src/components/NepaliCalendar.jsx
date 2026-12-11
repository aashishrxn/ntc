import React from 'react';
import {
  BS_CALENDAR_INFO,
  formatBSDateNepali,
  formatBSMonthNepali,
  toNepaliDigits,
} from '../utils/nepaliDate';
import Icon from './Icon';

export default function NepaliCalendar({
  months,
  videos,
  selectedMonth,
  calendarMonth,
  selectedDate,
  onSelectMonth,
  onChangeCalendarMonth,
  onSelectDate,
  onResetDate,
}) {
  const info = BS_CALENDAR_INFO[calendarMonth] || { days: 31, startWeekday: 0 };
  const idx = months.indexOf(calendarMonth);

  const dayCounts = {};
  for (const v of videos) {
    if (v.bsMonth === calendarMonth && v.bsDay) {
      dayCounts[v.bsDay] = (dayCounts[v.bsDay] || 0) + 1;
    }
  }

  const monthsDesc = [...months].reverse();

  return (
    <div className="card calendar-card">
      <div className="card-header">
        <h2>
          <Icon name="calendar" size={15} /> मिति अनुसार
        </h2>
        {(selectedDate || selectedMonth !== 'all') && (
          <button className="text-btn" type="button" onClick={onResetDate}>
            सबै मिति
          </button>
        )}
      </div>

      <div className="month-pills">
        <button
          type="button"
          className={`month-pill ${selectedMonth === 'all' && !selectedDate ? 'active' : ''}`}
          onClick={onResetDate}
        >
          सबै <span className="pill-count">{toNepaliDigits(videos.length)}</span>
        </button>

        {monthsDesc.map((ym) => {
          const count = videos.filter((v) => v.bsMonth === ym).length;
          const isActive = selectedMonth === ym && !selectedDate;
          return (
            <button
              key={ym}
              type="button"
              className={`month-pill ${isActive ? 'active' : ''}`}
              onClick={() => onSelectMonth(ym)}
            >
              {formatBSMonthNepali(ym)} <span className="pill-count">{toNepaliDigits(count)}</span>
            </button>
          );
        })}
      </div>

      <div className="calendar-widget">
        <div className="calendar-month-header">
          <button
            className="cal-nav-btn"
            type="button"
            disabled={idx <= 0}
            onClick={() => idx > 0 && onChangeCalendarMonth(months[idx - 1])}
            title="अघिल्लो महिना"
          >
            <Icon name="chevronLeft" size={16} />
          </button>
          <span className="calendar-month-label">
            {formatBSMonthNepali(calendarMonth)}
          </span>
          <button
            className="cal-nav-btn"
            type="button"
            disabled={idx === -1 || idx >= months.length - 1}
            onClick={() =>
              idx !== -1 && idx < months.length - 1 && onChangeCalendarMonth(months[idx + 1])
            }
            title="अर्को महिना"
          >
            <Icon name="chevronRight" size={16} />
          </button>
        </div>

        <div className="calendar-weekdays">
          <span>आइत</span>
          <span>सोम</span>
          <span>मंगल</span>
          <span>बुध</span>
          <span>बिही</span>
          <span>शुक्र</span>
          <span>शनि</span>
        </div>

        <div className="calendar-days">
          {Array.from({ length: info.startWeekday }).map((_, i) => (
            <div key={`empty-${i}`} className="cal-day empty" />
          ))}

          {Array.from({ length: info.days }).map((_, i) => {
            const d = i + 1;
            const fullDate = `${calendarMonth}-${String(d).padStart(2, '0')}`;
            const count = dayCounts[d] || 0;
            const isSelected = selectedDate === fullDate;

            return (
              <button
                key={fullDate}
                type="button"
                className={`cal-day ${count > 0 ? 'has-classes' : ''} ${isSelected ? 'selected' : ''}`}
                disabled={count === 0}
                title={count > 0 ? `${formatBSDateNepali(fullDate)} — ${count} कक्षा` : undefined}
                onClick={() => count > 0 && onSelectDate(fullDate, calendarMonth)}
              >
                <span>{toNepaliDigits(d)}</span>
                {count > 0 && <span className="day-badge">{count}</span>}
              </button>
            );
          })}
        </div>

        <div className="calendar-legend">
          <span className="legend-dot" /> कक्षा भएको दिन · अंक = कक्षा संख्या
        </div>
      </div>
    </div>
  );
}
