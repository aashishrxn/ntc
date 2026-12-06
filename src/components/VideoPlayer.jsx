import React, { useEffect, useRef, useState } from 'react';
import { formatBSDateNepali, formatVideoTime } from '../utils/nepaliDate';

export default function VideoPlayer({
  video,
  isWatched,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onToggleWatched,
  onAutoMarkWatched,
  onClose,
}) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const iframeRef = useRef(null);
  const playerRef = useRef(null);
  const isSeekingRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');

  const isFileProtocol =
    typeof window !== 'undefined' && window.location.protocol === 'file:';

  // Load YouTube IFrame API once
  useEffect(() => {
    if (!window.YT && !document.getElementById('yt-iframe-api-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
  }, []);

  // Attach YT.Player to the existing iframe (which has explicit referrerPolicy & origin)
  useEffect(() => {
    if (!video || !video.ytId) return;

    setErrorMsg('');
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);

    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    if (isFileProtocol) {
      setErrorMsg(
        'YouTube ले file:// बाट सिधै खोल्दा सुरक्षा कारणले (Error 153) इम्बेड प्लेयर रोक्छ। कृपया start_website.bat बाट localhost मा खोल्नुहोस् वा तलको बटनबाट YouTube मा हेर्नुहोस्।'
      );
      return;
    }

    let cancelled = false;
    let pollTimer = null;
    let retryTimer = null;

    function startPolling() {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(() => {
        const p = playerRef.current;
        if (!p || typeof p.getCurrentTime !== 'function' || isSeekingRef.current) return;
        setCurrentTime(p.getCurrentTime() || 0);
        setDuration(p.getDuration() || 0);
      }, 500);
    }

    function attachPlayer() {
      if (cancelled || !iframeRef.current) return;

      if (window.YT && window.YT.Player) {
        if (playerRef.current && typeof playerRef.current.destroy === 'function') {
          try {
            playerRef.current.destroy();
          } catch {}
          playerRef.current = null;
        }

        playerRef.current = new window.YT.Player(iframeRef.current, {
          events: {
            onReady: (e) => {
              if (cancelled) return;
              if (e.target.setPlaybackRate) e.target.setPlaybackRate(speed);
              if (e.target.setVolume) e.target.setVolume(volume);
              startPolling();
            },
            onStateChange: (e) => {
              if (cancelled) return;
              const playing = window.YT && e.data === window.YT.PlayerState.PLAYING;
              setIsPlaying(Boolean(playing));
              if (window.YT && e.data === window.YT.PlayerState.ENDED) {
                onAutoMarkWatched(video.id);
              }
            },
            onError: (e) => {
              if (cancelled) return;
              setErrorMsg(
                `YouTube इम्बेड त्रुटि (Code ${e.data})। यो भिडियो सिधै YouTube मा खोलेर हेर्न सकिन्छ।`
              );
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
      if (pollTimer) clearInterval(pollTimer);
      if (retryTimer) clearTimeout(retryTimer);
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try {
          playerRef.current.destroy();
        } catch {}
        playerRef.current = null;
      }
    };
  }, [video?.id, isFileProtocol]);

  // Keyboard shortcuts for site controls
  useEffect(() => {
    if (!video) return;

    function onKeyDown(e) {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handlePlayPause();
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        handleSeekBy(-10);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'l') {
        e.preventDefault();
        handleSeekBy(10);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleFullscreen();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [video?.id]);

  function handlePlayPause() {
    const p = playerRef.current;
    if (!p || typeof p.getPlayerState !== 'function') return;
    if (window.YT && p.getPlayerState() === window.YT.PlayerState.PLAYING) {
      p.pauseVideo();
    } else {
      p.playVideo();
    }
  }

  function handleSeekBy(deltaSec) {
    const p = playerRef.current;
    if (!p || typeof p.getCurrentTime !== 'function') return;
    const dur = p.getDuration() || 0;
    const next = Math.max(
      0,
      Math.min(dur || p.getCurrentTime() + deltaSec, p.getCurrentTime() + deltaSec)
    );
    p.seekTo(next, true);
    setCurrentTime(next);
  }

  function handleSeekInput(e) {
    isSeekingRef.current = true;
    setCurrentTime(parseFloat(e.target.value));
  }

  function handleSeekCommit(e) {
    isSeekingRef.current = false;
    const val = parseFloat(e.target.value);
    const p = playerRef.current;
    if (p && typeof p.seekTo === 'function') {
      p.seekTo(val, true);
    }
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
      if (vol > 0 && p.isMuted && p.isMuted()) {
        p.unMute();
        setIsMuted(false);
      } else if (vol === 0) {
        setIsMuted(true);
      }
    }
  }

  function handleSpeedChange(e) {
    const rate = parseFloat(e.target.value);
    setSpeed(rate);
    const p = playerRef.current;
    if (p && typeof p.setPlaybackRate === 'function') {
      p.setPlaybackRate(rate);
    }
  }

  function handleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (stageRef.current?.requestFullscreen) {
      stageRef.current.requestFullscreen();
    }
  }

  if (!video) return null;

  const originParam =
    typeof window !== 'undefined' && window.location.protocol !== 'file:'
      ? `&origin=${encodeURIComponent(window.location.origin)}&widget_referrer=${encodeURIComponent(window.location.href)}`
      : '';

  const embedSrc = `https://www.youtube.com/embed/${video.ytId}?enablejsapi=1&autoplay=1&controls=0&modestbranding=1&rel=0&playsinline=1${originParam}`;

  return (
    <section ref={sectionRef} className="card player-card" aria-label="भिडियो प्लेयर">
      <div className="player-top-bar">
        <div className="player-info">
          <div className="player-badges">
            <span className="date-badge">
              {formatBSDateNepali(video.bsDate)} ({video.bsDate || ''})
            </span>
            <span className="player-meta-text">
              {video.subject} • {video.instructor}
              {video.time ? ` • ${video.time}` : ''}
            </span>
          </div>
          <h2 className="player-title">{video.title}</h2>
        </div>

        <button
          className="icon-btn"
          type="button"
          onClick={onClose}
          title="प्लेयर बन्द गर्नुहोस्"
          aria-label="प्लेयर बन्द गर्नुहोस्"
        >
          ✕
        </button>
      </div>

      <div ref={stageRef} className="video-player-wrap">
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

        {errorMsg && (
          <div className="player-error-overlay">
            <div className="player-error-box">
              <div className="player-error-title">भिडियो प्लेयर त्रुटि (YouTube Error)</div>
              <p className="player-error-msg">{errorMsg}</p>
              <a
                className="btn-primary"
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                YouTube मा खोल्नुहोस् ↗
              </a>
            </div>
          </div>
        )}
      </div>

      <div className="site-controls">
        <div className="seek-row">
          <span className="time-label">{formatVideoTime(currentTime)}</span>
          <input
            className="seek-slider"
            type="range"
            min={0}
            max={duration > 0 ? duration : 100}
            value={currentTime}
            step={0.5}
            onChange={handleSeekInput}
            onMouseUp={handleSeekCommit}
            onTouchEnd={handleSeekCommit}
            aria-label="भिडियो समय"
          />
          <span className="time-label">{formatVideoTime(duration)}</span>
        </div>

        <div className="controls-row">
          <div className="controls-left">
            <button
              className="ctrl-btn"
              type="button"
              disabled={!hasPrev}
              onClick={onPrev}
              title="अघिल्लो कक्षा"
            >
              ⏮
            </button>
            <button
              className="ctrl-btn"
              type="button"
              onClick={() => handleSeekBy(-10)}
              title="१० सेकेन्ड पछाडि (J / ←)"
            >
              -10s
            </button>
            <button
              className="ctrl-btn ctrl-play"
              type="button"
              onClick={handlePlayPause}
              title="चलाउनुहोस् / रोक्नुहोस् (Space / K)"
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
            <button
              className="ctrl-btn"
              type="button"
              onClick={() => handleSeekBy(10)}
              title="१० सेकेन्ड अगाडि (L / →)"
            >
              +10s
            </button>
            <button
              className="ctrl-btn"
              type="button"
              disabled={!hasNext}
              onClick={onNext}
              title="अर्को कक्षा"
            >
              ⏭
            </button>

            <div className="volume-wrap">
              <button
                className="ctrl-btn"
                type="button"
                onClick={handleToggleMute}
                title="आवाज बन्द / चालु (M)"
              >
                {isMuted || volume === 0 ? '🔇' : '🔊'}
              </button>
              <input
                className="volume-slider"
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="आवाज"
              />
            </div>
          </div>

          <div className="controls-right">
            <select
              className="speed-select"
              value={speed}
              onChange={handleSpeedChange}
              aria-label="गति"
            >
              <option value={0.75}>0.75x</option>
              <option value={1}>1x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
              <option value={1.75}>1.75x</option>
              <option value={2}>2x</option>
            </select>

            <button
              className="btn-primary btn-sm"
              type="button"
              onClick={() => onToggleWatched(video.id)}
            >
              {isWatched ? '✓ हेरिसकेको (हटाउनुहोस्)' : '✓ हेरियो'}
            </button>

            <button
              className="ctrl-btn"
              type="button"
              onClick={handleFullscreen}
              title="फुलस्क्रिन (F)"
            >
              ⛶
            </button>

            <a
              className="btn-outline btn-sm"
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              title="YouTube मा खोल्नुहोस्"
            >
              YouTube ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
