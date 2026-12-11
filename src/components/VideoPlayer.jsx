import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatBSDateNepali, formatVideoTime, toNepaliDigits } from '../utils/nepaliDate';
import { TOPIC_BY_ID } from '../data/syllabus';
import Icon from './Icon';

const STORAGE_KEY_RESUME = 'ntc4_resume_v1';
const STORAGE_KEY_AUTONEXT = 'ntc4_autonext_v1';

function readResume() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_RESUME) || '{}') || {};
  } catch {
    return {};
  }
}

function saveResume(id, sec, dur) {
  try {
    const all = readResume();
    if (!dur || sec < 15 || sec > dur - 20) delete all[id];
    else all[id] = Math.floor(sec);
    localStorage.setItem(STORAGE_KEY_RESUME, JSON.stringify(all));
  } catch {}
}

export function topicLabel(v) {
  const tid = v?.topicIds?.[0];
  const t = tid && TOPIC_BY_ID[tid];
  if (!t) return null;
  if (tid === 'extra') return { short: '★ अभ्यास', text: t.text, id: tid };
  return {
    short: `${t.paperId === 'p1' ? 'प्रथम पत्र' : 'द्वितीय पत्र'} · ${toNepaliDigits(t.code)}`,
    text: t.text,
    id: tid,
  };
}

/**
 * Modal video player. Opens over the page (no scrolling), shows the lesson list
 * of the current playlist beside the video, remembers where you stopped.
 */
export default function VideoPlayer({
  video,
  playlist,
  groupBy = 'topic',
  isWatched,
  watchedSet,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onSelect,
  onToggleWatched,
  onAutoMarkWatched,
  onClose,
}) {
  const stageRef = useRef(null);
  const iframeRef = useRef(null);
  const playerRef = useRef(null);
  const isSeekingRef = useRef(false);
  const listRef = useRef(null);
  const dialogRef = useRef(null);
  const lastFocusRef = useRef(null);
  const markedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [resumedFrom, setResumedFrom] = useState(0);
  const [showList, setShowList] = useState(true);
  const [autoNext, setAutoNext] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_AUTONEXT) === '1';
    } catch {
      return false;
    }
  });

  // Latest callbacks/values for use inside YouTube event handlers.
  const latest = useRef({});
  latest.current = { autoNext, hasNext, onNext, onAutoMarkWatched, speed, volume };

  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
  const open = Boolean(video);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_AUTONEXT, autoNext ? '1' : '0');
    } catch {}
  }, [autoNext]);

  // Lock page scroll while open (page stays exactly where it was), restore focus on close.
  useEffect(() => {
    if (!open) return;
    lastFocusRef.current = document.activeElement;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPad = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPad;
      lastFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // Load YouTube IFrame API once
  useEffect(() => {
    if (!window.YT && !document.getElementById('yt-iframe-api-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
  }, []);

  // Keep the active lesson visible inside the side list (scrolls the list only, never the page).
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !video) return;
    const el = list.querySelector('[data-active="true"]');
    if (!el) return;
    const top = el.offsetTop - list.offsetTop;
    if (top < list.scrollTop || top + el.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top - list.clientHeight / 2 + el.offsetHeight / 2;
    }
  }, [video?.id, showList]);

  // Attach YT.Player to the iframe
  useEffect(() => {
    if (!video || !video.ytId) return;

    setErrorMsg('');
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setResumedFrom(0);
    markedRef.current = false;

    if (isFileProtocol) {
      setErrorMsg(
        'YouTube ले file:// बाट सिधै खोल्दा सुरक्षा कारणले (Error 153) इम्बेड प्लेयर रोक्छ। कृपया localhost मा खोल्नुहोस् वा YouTube मा हेर्नुहोस्।'
      );
      return;
    }

    let cancelled = false;
    let pollTimer = null;
    let retryTimer = null;
    let lastSaved = 0;

    function startPolling() {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(() => {
        const p = playerRef.current;
        if (!p || typeof p.getCurrentTime !== 'function' || isSeekingRef.current) return;
        const t = p.getCurrentTime() || 0;
        const d = p.getDuration() || 0;
        setCurrentTime(t);
        setDuration(d);
        if (Math.abs(t - lastSaved) >= 5) {
          lastSaved = t;
          saveResume(video.id, t, d);
        }
        // Count as watched once 90% is done.
        if (!markedRef.current && d > 0 && t / d >= 0.9) {
          markedRef.current = true;
          latest.current.onAutoMarkWatched(video.id);
        }
      }, 500);
    }

    function attachPlayer() {
      if (cancelled || !iframeRef.current) return;
      if (window.YT && window.YT.Player) {
        if (playerRef.current?.destroy) {
          try {
            playerRef.current.destroy();
          } catch {}
          playerRef.current = null;
        }
        playerRef.current = new window.YT.Player(iframeRef.current, {
          events: {
            onReady: (e) => {
              if (cancelled) return;
              const { speed: sp, volume: vol } = latest.current;
              e.target.setPlaybackRate?.(sp);
              e.target.setVolume?.(vol);
              const resume = readResume()[video.id];
              if (resume) {
                e.target.seekTo(resume, true);
                setResumedFrom(resume);
              }
              startPolling();
            },
            onStateChange: (e) => {
              if (cancelled || !window.YT) return;
              setIsPlaying(e.data === window.YT.PlayerState.PLAYING);
              if (e.data === window.YT.PlayerState.ENDED) {
                saveResume(video.id, 0, 0);
                latest.current.onAutoMarkWatched(video.id);
                if (latest.current.autoNext && latest.current.hasNext) latest.current.onNext();
              }
            },
            onError: (e) => {
              if (cancelled) return;
              setErrorMsg(`YouTube इम्बेड त्रुटि (Code ${e.data})। यो भिडियो सिधै YouTube मा खोलेर हेर्न सकिन्छ।`);
            },
          },
        });
        startPolling();
      } else {
        retryTimer = setTimeout(attachPlayer, 200);
      }
    }

    attachPlayer();

    return () => {
      cancelled = true;
      const p = playerRef.current;
      if (p?.getCurrentTime) {
        try {
          saveResume(video.id, p.getCurrentTime(), p.getDuration());
        } catch {}
      }
      if (pollTimer) clearInterval(pollTimer);
      if (retryTimer) clearTimeout(retryTimer);
      if (p?.destroy) {
        try {
          p.destroy();
        } catch {}
        playerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id, isFileProtocol]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!video) return;
    function onKeyDown(e) {
      const tag = e.target?.tagName;
      if (e.key === 'Escape') {
        if (document.fullscreenElement) return;
        e.preventDefault();
        onClose();
        return;
      }
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') {
        if (e.key === ' ') return;
      }
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (e.key === ' ' || k === 'k') {
        e.preventDefault();
        handlePlayPause();
      } else if (e.key === 'ArrowLeft' || k === 'j') {
        e.preventDefault();
        handleSeekBy(-10);
      } else if (e.key === 'ArrowRight' || k === 'l') {
        e.preventDefault();
        handleSeekBy(10);
      } else if (k === 'm') {
        e.preventDefault();
        handleToggleMute();
      } else if (k === 'f') {
        e.preventDefault();
        handleFullscreen();
      } else if (k === 'n' && hasNext) {
        e.preventDefault();
        onNext();
      } else if (k === 'p' && hasPrev) {
        e.preventDefault();
        onPrev();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function handlePlayPause() {
    const p = playerRef.current;
    if (!p || typeof p.getPlayerState !== 'function') return;
    if (window.YT && p.getPlayerState() === window.YT.PlayerState.PLAYING) p.pauseVideo();
    else p.playVideo();
  }

  function handleSeekBy(deltaSec) {
    const p = playerRef.current;
    if (!p || typeof p.getCurrentTime !== 'function') return;
    const dur = p.getDuration() || 0;
    const next = Math.max(0, Math.min(dur || p.getCurrentTime() + deltaSec, p.getCurrentTime() + deltaSec));
    p.seekTo(next, true);
    setCurrentTime(next);
  }

  function handleSeekInput(e) {
    isSeekingRef.current = true;
    setCurrentTime(parseFloat(e.target.value));
  }

  function handleSeekCommit(e) {
    isSeekingRef.current = false;
    playerRef.current?.seekTo?.(parseFloat(e.target.value), true);
  }

  function handleToggleMute() {
    const p = playerRef.current;
    if (!p || typeof p.isMuted !== 'function') return;
    if (p.isMuted()) {
      p.unMute();
      setIsMuted(false);
    } else {
      p.mute();
      setIsMuted(true);
    }
  }

  function handleVolumeChange(e) {
    const vol = parseInt(e.target.value, 10);
    setVolume(vol);
    const p = playerRef.current;
    if (p && typeof p.setVolume === 'function') {
      p.setVolume(vol);
      if (vol > 0 && p.isMuted?.()) {
        p.unMute();
        setIsMuted(false);
      } else if (vol === 0) setIsMuted(true);
    }
  }

  function handleSpeedChange(e) {
    const rate = parseFloat(e.target.value);
    setSpeed(rate);
    playerRef.current?.setPlaybackRate?.(rate);
  }

  function handleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else stageRef.current?.requestFullscreen?.();
  }

  if (!video) return null;

  const originParam =
    typeof window !== 'undefined' && window.location.protocol !== 'file:'
      ? `&origin=${encodeURIComponent(window.location.origin)}&widget_referrer=${encodeURIComponent(window.location.href)}`
      : '';
  const embedSrc = `https://www.youtube.com/embed/${video.ytId}?enablejsapi=1&autoplay=1&controls=0&modestbranding=1&rel=0&playsinline=1${originParam}`;

  const label = topicLabel(video);
  const index = playlist.findIndex((v) => v.id === video.id);
  const pct = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Lesson list with a heading whenever the syllabus line (or date) changes.
  let lastGroup = null;
  const listItems = [];
  playlist.forEach((v, i) => {
    const tl = topicLabel(v);
    const groupKey = groupBy === 'date' ? v.bsDate : tl?.id;
    if (groupKey && groupKey !== lastGroup) {
      lastGroup = groupKey;
      listItems.push(
        <li key={`h-${groupKey}-${i}`} className="pl-heading">
          {groupBy === 'date' ? (
            <span className="pl-heading-code">{formatBSDateNepali(v.bsDate)}</span>
          ) : (
            <>
              <span className="pl-heading-code">{tl.short}</span>
              <span className="pl-heading-text">{tl.text}</span>
            </>
          )}
        </li>
      );
    }
    const active = v.id === video.id;
    const done = watchedSet.has(v.id);
    listItems.push(
      <li key={v.id}>
        <button
          type="button"
          className={`pl-item ${active ? 'active' : ''} ${done ? 'done' : ''}`}
          data-active={active}
          onClick={() => onSelect(v)}
        >
          <span className="pl-index">
            {active && isPlaying ? (
              <span className="eq" aria-hidden>
                <i />
                <i />
                <i />
              </span>
            ) : done ? (
              <Icon name="check" size={13} strokeWidth={2.4} />
            ) : (
              toNepaliDigits(i + 1)
            )}
          </span>
          <span className="pl-body">
            <span className="pl-title">{v.title}</span>
            <span className="pl-meta">
              {formatBSDateNepali(v.bsDate)} · {v.instructor}
            </span>
          </span>
        </button>
      </li>
    );
  });

  return (
    <div className="modal-root" role="presentation">
      <div className="modal-scrim" onClick={onClose} />
      <div
        ref={dialogRef}
        className={`player-dialog ${showList ? 'with-list' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={video.title}
        tabIndex={-1}
      >
        <div className="player-main">
          <div className="player-top">
          <header className="player-head">
            <div className="player-head-info">
              <div className="player-kicker">
                {label && <span className="chip chip-primary">{label.short}</span>}
                {index >= 0 && (
                  <span className="player-count">
                    पाठ {toNepaliDigits(index + 1)} / {toNepaliDigits(playlist.length)}
                  </span>
                )}
              </div>
              <h2 className="player-title">{video.title}</h2>
              <div className="player-sub">
                <span>
                  <Icon name="calendar" size={14} /> {formatBSDateNepali(video.bsDate)}
                </span>
                {video.time && (
                  <span>
                    <Icon name="clock" size={14} /> {video.time}
                  </span>
                )}
                <span>
                  <Icon name="user" size={14} /> {video.instructor}
                </span>
              </div>
            </div>
            <div className="player-head-actions">
              <button
                type="button"
                className={`icon-btn ${showList ? 'is-on' : ''}`}
                onClick={() => setShowList((s) => !s)}
                title="पाठ सूची देखाउनुहोस् / लुकाउनुहोस्"
                aria-pressed={showList}
              >
                <Icon name="list" size={18} />
              </button>
              <button type="button" className="icon-btn" onClick={onClose} title="बन्द गर्नुहोस् (Esc)" aria-label="बन्द गर्नुहोस्">
                <Icon name="close" size={18} />
              </button>
            </div>
          </header>

          <div ref={stageRef} className="video-stage">
            {!isFileProtocol && (
              <iframe
                key={video.ytId}
                ref={iframeRef}
                className="yt-player-mount"
                src={embedSrc}
                title={video.title}
                frameBorder="0"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            )}
            {resumedFrom > 0 && currentTime - resumedFrom < 6 && (
              <div className="resume-toast">
                {formatVideoTime(resumedFrom)} बाट जारी राखियो
                <button
                  type="button"
                  onClick={() => {
                    playerRef.current?.seekTo?.(0, true);
                    setResumedFrom(0);
                  }}
                >
                  सुरुबाट
                </button>
              </div>
            )}
            {errorMsg && (
              <div className="player-error-overlay">
                <div className="player-error-box">
                  <div className="player-error-title">भिडियो प्लेयर त्रुटि</div>
                  <p className="player-error-msg">{errorMsg}</p>
                  <a className="btn btn-primary" href={video.url} target="_blank" rel="noopener noreferrer">
                    YouTube मा खोल्नुहोस् <Icon name="external" size={14} />
                  </a>
                </div>
              </div>
            )}
          </div>
          </div>

          <div className="player-controls">
            <div className="seek-row">
              <span className="time-label">{formatVideoTime(currentTime)}</span>
              <input
                className="seek-slider"
                type="range"
                min={0}
                max={duration > 0 ? duration : 100}
                value={currentTime}
                step={0.5}
                style={{ '--pct': `${pct}%` }}
                onChange={handleSeekInput}
                onMouseUp={handleSeekCommit}
                onTouchEnd={handleSeekCommit}
                onKeyUp={handleSeekCommit}
                aria-label="भिडियो समय"
              />
              <span className="time-label">{formatVideoTime(duration)}</span>
            </div>

            <div className="controls-row">
              <div className="controls-group">
                <button className="ctrl-btn" type="button" disabled={!hasPrev} onClick={onPrev} title="अघिल्लो पाठ (P)">
                  <Icon name="prev" size={16} />
                </button>
                <button className="ctrl-btn" type="button" onClick={() => handleSeekBy(-10)} title="१० सेकेन्ड पछाडि (J / ←)">
                  <Icon name="back10" size={17} />
                </button>
                <button className="ctrl-btn ctrl-play" type="button" onClick={handlePlayPause} title="चलाउनुहोस् / रोक्नुहोस् (Space)">
                  <Icon name={isPlaying ? 'pause' : 'play'} size={18} />
                </button>
                <button className="ctrl-btn" type="button" onClick={() => handleSeekBy(10)} title="१० सेकेन्ड अगाडि (L / →)">
                  <Icon name="fwd10" size={17} />
                </button>
                <button className="ctrl-btn" type="button" disabled={!hasNext} onClick={onNext} title="अर्को पाठ (N)">
                  <Icon name="next" size={16} />
                </button>
                <div className="volume-wrap">
                  <button className="ctrl-btn" type="button" onClick={handleToggleMute} title="आवाज (M)">
                    <Icon name={isMuted || volume === 0 ? 'mute' : 'volume'} size={17} />
                  </button>
                  <input
                    className="volume-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    style={{ '--pct': `${isMuted ? 0 : volume}%` }}
                    onChange={handleVolumeChange}
                    aria-label="आवाज"
                  />
                </div>
              </div>

              <div className="controls-group">
                <label className="switch" title="पाठ सकिएपछि अर्को पाठ आफैं चलाउने">
                  <input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} />
                  <span className="switch-track" />
                  <span>अटो-अर्को</span>
                </label>
                <select className="speed-select" value={speed} onChange={handleSpeedChange} aria-label="गति">
                  {[0.75, 1, 1.25, 1.5, 1.75, 2].map((r) => (
                    <option key={r} value={r}>
                      {r}x
                    </option>
                  ))}
                </select>
                <button className="ctrl-btn" type="button" onClick={handleFullscreen} title="फुलस्क्रिन (F)">
                  <Icon name="fullscreen" size={16} />
                </button>
              </div>
            </div>
          </div>

          <footer className="player-foot">
            <button
              className={`btn ${isWatched ? 'btn-success' : 'btn-secondary'}`}
              type="button"
              onClick={() => onToggleWatched(video.id)}
            >
              <Icon name="check" size={15} strokeWidth={2.2} />
              {isWatched ? 'हेरिसकियो' : 'हेरिसकेको चिन्ह लगाउनुहोस्'}
            </button>
            <div className="player-foot-right">
              <a className="btn btn-ghost" href={video.url} target="_blank" rel="noopener noreferrer">
                YouTube <Icon name="external" size={14} />
              </a>
              <button className="btn btn-primary" type="button" disabled={!hasNext} onClick={onNext}>
                अर्को पाठ <Icon name="chevronRight" size={15} />
              </button>
            </div>
          </footer>
        </div>

        {showList && (
          <aside className="player-list" aria-label="पाठ सूची">
            <div className="player-list-head">
              <span>पाठ सूची</span>
              <span className="muted">
                {toNepaliDigits(playlist.filter((v) => watchedSet.has(v.id)).length)} / {toNepaliDigits(playlist.length)} हेरियो
              </span>
            </div>
            <ol ref={listRef} className="pl-list">
              {listItems}
            </ol>
          </aside>
        )}
      </div>
    </div>
  );
}
