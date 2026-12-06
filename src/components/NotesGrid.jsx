import React from 'react';
import { formatBSDateNepali } from '../utils/nepaliDate';

export default function NotesGrid({ notes }) {
  return (
    <section className="view-section active">
      <div className="results-bar">
        <div className="results-summary">{notes.length} अध्ययन सामग्री (PDF Notes)</div>
      </div>

      {notes.length === 0 ? (
        <div className="empty-state">कुनै नोट फेला परेन।</div>
      ) : (
        <div className="notes-grid">
          {notes.map((n) => (
            <div key={n.id} className="note-card">
              <div>
                <div className="note-title">📄 {n.title}</div>
                <div className="note-meta">
                  {n.bsDate && (
                    <span className="tag-badge">
                      {formatBSDateNepali(n.bsDate)} ({n.bsDate})
                    </span>
                  )}
                  {n.sizeLabel && <span>{n.sizeLabel}</span>}
                  {n.updatedAt && <span>अपडेट: {n.updatedAt}</span>}
                </div>
              </div>
              <div className="note-actions">
                <a
                  className="btn-primary"
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  खोल्नुहोस् ↗
                </a>
                <a
                  className="btn-outline"
                  href={n.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  डाउनलोड ⬇
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
