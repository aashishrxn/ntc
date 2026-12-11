import React from 'react';
import { formatBSDateNepali } from '../utils/nepaliDate';
import Icon from './Icon';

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
                <div className="note-title">
                  <span className="note-icon"><Icon name="file" size={16} /></span>
                  {n.title}
                </div>
                <div className="note-meta">
                  {n.bsDate && (
                    <span className="chip">
                      {formatBSDateNepali(n.bsDate)}
                    </span>
                  )}
                  {n.sizeLabel && <span>{n.sizeLabel}</span>}
                  {n.updatedAt && <span>अपडेट: {n.updatedAt}</span>}
                </div>
              </div>
              <div className="note-actions">
                <a
                  className="btn btn-primary btn-sm"
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  खोल्नुहोस् <Icon name="external" size={13} />
                </a>
                <a
                  className="btn btn-outline btn-sm"
                  href={n.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="download" size={13} /> डाउनलोड
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
