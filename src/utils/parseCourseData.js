const BS_DATE_REGEX = /(208\d)[-/.|\s]+(\d{1,2})[-/.|\s]+(\d{1,2})/;

export function extractYouTubeId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|live\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 9999;
  const m = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return 9999;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const ampm = (m[3] || '').toUpperCase();
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60 + min;
}

function normalizeInstructor(raw) {
  let s = raw.replace(/\s+/g, ' ').trim().toUpperCase();
  if (s === 'AASHMAN SIR') s = 'ASHMAN SIR';
  return s;
}

export function parseVideoItem(item) {
  const raw = (item.file_name || '').trim();
  const dm = raw.match(BS_DATE_REGEX);
  let bsDate = null;
  let bsMonth = null;
  let bsDay = null;

  if (dm) {
    const y = dm[1];
    const m = String(parseInt(dm[2], 10)).padStart(2, '0');
    const d = String(parseInt(dm[3], 10)).padStart(2, '0');
    bsDate = `${y}-${m}-${d}`;
    bsMonth = `${y}-${m}`;
    bsDay = parseInt(dm[3], 10);
  }

  const parts = raw.split('||').map((p) => p.trim()).filter(Boolean);
  let time = '';
  let instructor = '';
  const remaining = [];

  for (const p of parts) {
    if (BS_DATE_REGEX.test(p) && p.replace(BS_DATE_REGEX, '').replace(/[|\-./\s]/g, '') === '') {
      continue;
    }
    if (/^\d{1,2}:\d{2}\s*(AM|PM)?$/i.test(p)) {
      if (!time) time = p.toUpperCase().replace(/\s+/g, ' ');
      continue;
    }
    if (/\b(SIR|MAM|MADAM)\b/i.test(p)) {
      if (!instructor) instructor = normalizeInstructor(p);
      continue;
    }
    remaining.push(p);
  }

  const uniqueRemaining = [];
  for (const seg of remaining) {
    if (!uniqueRemaining.includes(seg)) uniqueRemaining.push(seg);
  }

  const title = uniqueRemaining[0] || raw;
  let subject = uniqueRemaining[1] || '';
  if (!subject && /QAD/i.test(title)) subject = 'QAD';
  if (!subject && /ORIENTATION/i.test(title)) subject = 'ORIENTATION';
  if (!subject) subject = 'अन्य (General)';

  return {
    id: item.id,
    rawTitle: raw,
    title,
    subject,
    instructor: instructor || 'अन्य (Unspecified)',
    time,
    timeMinutes: parseTimeToMinutes(time),
    bsDate,
    bsMonth,
    bsDay,
    url: item.url || '',
    ytId: extractYouTubeId(item.url),
    updatedAt: item.updated_at || '',
  };
}

export function parseNoteItem(item) {
  const raw = (item.file_name || '').trim();
  const dm = raw.match(BS_DATE_REGEX);
  const bsDate = dm
    ? `${dm[1]}-${String(parseInt(dm[2], 10)).padStart(2, '0')}-${String(parseInt(dm[3], 10)).padStart(2, '0')}`
    : null;

  let sizeLabel = '';
  if (item.size) {
    sizeLabel =
      item.size >= 1024 * 1024
        ? `${(item.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(item.size / 1024).toFixed(0)} KB`;
  }

  return {
    id: item.id,
    title: raw,
    bsDate,
    sizeLabel,
    url: item.url || '',
    downloadUrl: item.download_url || item.url || '',
    updatedAt: item.updated_at ? item.updated_at.slice(0, 10) : '',
  };
}
