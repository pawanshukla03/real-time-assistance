import React, { useState, useEffect } from 'react';
import './ConsentScreen.css';

export default function ConsentScreen({ onConsent, onBack }) {
  const [sources, setSources] = useState([]);
  const [loadingSources, setLoadingSources] = useState(true);
  const [loadingShare, setLoadingShare] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!window.rta?.getDisplaySources) {
      setSources([]);
      setLoadingSources(false);
      return;
    }
    window.rta.getDisplaySources().then((list) => {
      setSources(list || []);
      setLoadingSources(false);
    }).catch(() => {
      setSources([]);
      setLoadingSources(false);
    });
  }, []);

  const handleSelect = async (source) => {
    setError('');
    setLoadingShare(true);
    if (window.rta?.setSelectedSourceId) {
      window.rta.setSelectedSourceId(source.id);
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor' },
        audio: false,
        selfBrowserSurface: 'exclude',
        systemAudio: 'exclude',
      });
      stream.getVideoTracks()[0].onended = () => {
        setError('Screen share ended. Choose a screen again to continue.');
      };
      onConsent(stream, source.name);
    } catch (e) {
      if (e.name === 'NotAllowedError') {
        setError('Screen share was cancelled. Choose a screen below and try again.');
      } else if (e.message && e.message.toLowerCase().includes('not supported')) {
        setError('Screen sharing is not available. Please run the app with: npm run electron');
      } else {
        setError(e.message || 'Could not access screen. Please try again.');
      }
    } finally {
      setLoadingShare(false);
    }
  };

  const displayName = (source) => {
    const n = source.name || source.id || 'Unknown';
    if (n.startsWith('Screen ') || n.startsWith('Entire screen') || /^\d+:\d+/.test(n)) return n;
    if (source.id.startsWith('screen:')) return `Screen ${source.id.replace('screen:', '') || n}`;
    return n;
  };

  return (
    <div className="consent-screen">
      <div className="consent-card">
        <div className="consent-icon" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <line x1="8" y1="21" x2="16" y2="21" />
            <line x1="12" y1="17" x2="12" y2="21" />
          </svg>
        </div>
        <h1 className="consent-title">Choose what to share</h1>
        <p className="consent-text">
          The app will watch this screen and give you real-time feedback while you follow the steps. Pick the monitor or window where you’ll be working.
        </p>
        {error && <p className="consent-error" role="alert">{error}</p>}
        {loadingSources ? (
          <p className="consent-subtext">Loading screens…</p>
        ) : sources.length === 0 ? (
          <p className="consent-subtext">No screens or windows found. Try running the app with: npm run electron</p>
        ) : (
          <div className="source-list">
            {sources.map((source) => (
              <button
                key={source.id}
                type="button"
                className="source-item"
                onClick={() => handleSelect(source)}
                disabled={loadingShare}
              >
                {source.thumbnail && (
                  <img src={source.thumbnail} alt="" className="source-thumb" />
                )}
                <span className="source-name">{displayName(source)}</span>
              </button>
            ))}
          </div>
        )}
        <div className="consent-actions">
          {onBack && (
            <button type="button" className="consent-button secondary" onClick={onBack}>
              Back to steps
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
