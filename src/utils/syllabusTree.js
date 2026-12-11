import { PAPERS, EXTRA_TOPIC, topicId } from '../data/syllabus';

const byDateTime = (a, b) =>
  (a.bsDate || '').localeCompare(b.bsDate || '') || a.timeMinutes - b.timeMinutes || a.id - b.id;

function statsOf(list, watchedSet) {
  const total = list.length;
  const watched = list.filter((v) => watchedSet.has(v.id)).length;
  return { total, watched, pct: total ? Math.round((watched / total) * 100) : 0 };
}

function dateSpan(list) {
  const dates = list.map((v) => v.bsDate).filter(Boolean).sort();
  return dates.length ? [dates[0], dates[dates.length - 1]] : null;
}

/**
 * Builds the syllabus (in official serial order) with the classes under each line.
 *
 * opts: {
 *   videos, watchedSet, topicDone,
 *   passVideo(v) -> bool        // date / instructor / status filter (not search)
 *   search                      // free text
 *   paper, section, topic, coverage
 * }
 */
export function buildSyllabusTree(opts) {
  const { videos, watchedSet, topicDone, passVideo, paper, section, topic, coverage } = opts;
  const q = (opts.search || '').trim().toLowerCase();
  const videoFilterActive = Boolean(opts.videoFilterActive) || q !== '';

  const byTopic = new Map();
  for (const v of videos) {
    for (const id of v.topicIds) {
      if (!byTopic.has(id)) byTopic.set(id, []);
      byTopic.get(id).push(v);
    }
  }
  for (const list of byTopic.values()) list.sort(byDateTime);

  const searchHay = (v) =>
    `${v.rawTitle} ${v.bsDate || ''} ${v.instructor} ${v.subject}`.toLowerCase();

  function makeRow(id, code, text, depth, paperId, parentId) {
    const all = byTopic.get(id) || [];
    const hit = q !== '' && `${code} ${text}`.toLowerCase().includes(q);
    const shown = all.filter((v) => passVideo(v) && (hit || !q || searchHay(v).includes(q)));
    return {
      id,
      code,
      text,
      depth,
      paperId,
      parentId,
      all,
      shown,
      textHit: hit,
      stats: statsOf(all, watchedSet),
      span: dateSpan(all),
      children: [],
    };
  }

  function isDone(row) {
    if (row.children.length) return row.children.every(isDone);
    if (topicDone.has(row.id)) return true;
    return row.stats.total > 0 && row.stats.watched === row.stats.total;
  }

  function rowMatches(row) {
    // Topic filter: show the chosen line plus its sub-lines.
    if (topic !== 'all' && row.id !== topic && row.parentId !== topic) return false;
    const done = isDone(row);
    if (coverage === 'with' && row.stats.total === 0) return false;
    if (coverage === 'without' && row.stats.total > 0) return false;
    if (coverage === 'done' && !done) return false;
    if (coverage === 'pending' && done) return false;
    if (videoFilterActive && row.shown.length === 0 && !row.textHit) return false;
    return true;
  }

  const playlist = [];
  const seen = new Set();
  const pushPlaylist = (list) => {
    for (const v of list) {
      if (v.ytId && !seen.has(v.id)) {
        seen.add(v.id);
        playlist.push(v);
      }
    }
  };

  const papers = [];
  for (const p of PAPERS) {
    if (paper !== 'all' && paper !== p.id) continue;
    const sections = [];
    const paperAll = [];
    for (const s of p.sections) {
      const sid = `${p.id}-s${s.code}`;
      if (section !== 'all' && section !== sid) continue;
      const rows = [];
      const secAll = [];
      for (const t of s.topics) {
        const row = makeRow(topicId(p.id, t.code), t.code, t.text, 0, p.id, null);
        for (const c of t.children || []) {
          row.children.push(makeRow(topicId(p.id, c.code), c.code, c.text, 1, p.id, row.id));
        }
        if (row.children.length) {
          // Parent line aggregates its sub-lines.
          const agg = row.children.flatMap((c) => c.all);
          row.stats = statsOf(agg, watchedSet);
          row.span = dateSpan(agg);
          row.all = agg;
          row.children = row.children.filter(rowMatches);
          const selfSelected = topic === 'all' || topic === row.id;
          const childSelected = row.children.some((c) => c.id === topic);
          if (!selfSelected && !childSelected) continue;
          if (row.children.length === 0) continue;
          for (const c of row.children) {
            c.done = isDone(c);
            pushPlaylist(c.shown);
          }
          row.done = row.children.every((c) => c.done);
        } else {
          if (!rowMatches(row)) continue;
          row.done = isDone(row);
          pushPlaylist(row.shown);
        }
        rows.push(row);
        secAll.push(...row.all);
      }
      if (rows.length === 0) continue;
      paperAll.push(...secAll);
      sections.push({
        id: sid,
        ...s,
        rows,
        stats: statsOf([...new Set(secAll)], watchedSet),
        lineCount: rows.reduce((n, r) => n + (r.children.length || 1), 0),
      });
    }
    if (sections.length === 0) continue;
    papers.push({ ...p, sections, stats: statsOf([...new Set(paperAll)], watchedSet) });
  }

  let extra = null;
  if (paper === 'all' && section === 'all' && (topic === 'all' || topic === 'extra')) {
    const row = makeRow('extra', EXTRA_TOPIC.code, EXTRA_TOPIC.text, 0, null, null);
    if (rowMatches(row)) {
      row.done = isDone(row);
      pushPlaylist(row.shown);
      extra = row;
    }
  }

  return { papers, extra, playlist };
}

// Overall coverage numbers for the header cards (ignores filters).
export function syllabusCoverage(videos, watchedSet, topicDone) {
  const lines = [];
  for (const p of PAPERS)
    for (const s of p.sections)
      for (const t of s.topics) {
        if (t.children?.length) for (const c of t.children) lines.push({ p: p.id, id: topicId(p.id, c.code) });
        else lines.push({ p: p.id, id: topicId(p.id, t.code) });
      }
  const counts = new Map();
  const watchedBy = new Map();
  for (const v of videos)
    for (const id of v.topicIds) {
      counts.set(id, (counts.get(id) || 0) + 1);
      if (watchedSet.has(v.id)) watchedBy.set(id, (watchedBy.get(id) || 0) + 1);
    }
  const out = {};
  for (const p of PAPERS) {
    const mine = lines.filter((l) => l.p === p.id);
    const taught = mine.filter((l) => counts.get(l.id)).length;
    const done = mine.filter(
      (l) => topicDone.has(l.id) || (counts.get(l.id) && watchedBy.get(l.id) === counts.get(l.id))
    ).length;
    out[p.id] = { lines: mine.length, taught, done };
  }
  return out;
}
