export const BS_MONTHS = {
  1: { ne: 'बैशाख', en: 'Baisakh' },
  2: { ne: 'जेठ', en: 'Jestha' },
  3: { ne: 'असार', en: 'Ashadh' },
  4: { ne: 'साउन', en: 'Shrawan' },
  5: { ne: 'भदौ', en: 'Bhadra' },
  6: { ne: 'असोज', en: 'Ashwin' },
  7: { ne: 'कार्तिक', en: 'Kartik' },
  8: { ne: 'मंसिर', en: 'Mangsir' },
  9: { ne: 'पुस', en: 'Poush' },
  10: { ne: 'माघ', en: 'Magh' },
  11: { ne: 'फाल्गुन', en: 'Falgun' },
  12: { ne: 'चैत', en: 'Chaitra' },
};

// Exact BS month lengths and starting weekday (0=Sun..6=Sat) for 2082-09..2083-04
export const BS_CALENDAR_INFO = {
  '2082-09': { days: 30, startWeekday: 2 },
  '2082-10': { days: 29, startWeekday: 4 },
  '2082-11': { days: 30, startWeekday: 5 },
  '2082-12': { days: 30, startWeekday: 0 },
  '2083-01': { days: 31, startWeekday: 2 },
  '2083-02': { days: 31, startWeekday: 5 },
  '2083-03': { days: 32, startWeekday: 1 },
  '2083-04': { days: 31, startWeekday: 5 },
};

export const WEEKDAYS_NE = [
  'आइतबार',
  'सोमबार',
  'मंगलबार',
  'बुधबार',
  'बिहीबार',
  'शुक्रबार',
  'शनिबार',
];

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toNepaliDigits(val) {
  return String(val).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);
}

export function formatBSDateNepali(bsDate) {
  if (!bsDate) return 'मिति नखुलेको';
  const [y, m, d] = bsDate.split('-').map(Number);
  const monthName = BS_MONTHS[m] ? BS_MONTHS[m].ne : String(m);
  return `${toNepaliDigits(y)} ${monthName} ${toNepaliDigits(d)}`;
}

export function formatBSMonthNepali(ym) {
  const [y, m] = ym.split('-').map(Number);
  const monthName = BS_MONTHS[m] ? BS_MONTHS[m].ne : String(m);
  return `${toNepaliDigits(y)} ${monthName}`;
}

export function getBSWeekday(bsDate) {
  if (!bsDate) return '';
  const [y, m, d] = bsDate.split('-').map(Number);
  const ym = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
  const info = BS_CALENDAR_INFO[ym];
  if (!info) return '';
  const idx = (info.startWeekday + (d - 1)) % 7;
  return WEEKDAYS_NE[idx];
}

export function formatVideoTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}
