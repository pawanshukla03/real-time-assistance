import React, { useState, useRef, useEffect } from 'react';
import './GoalScreen.css';

const SpeechRecognitionAPI = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export default function GoalScreen({ goal, onGoalChange, onGetSteps, loading, error }) {
  const [value, setValue] = useState(goal);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!SpeechRecognitionAPI) return;
    const Recognition = SpeechRecognitionAPI;
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const transcript = event.results[i][0].transcript.trim();
          if (transcript) {
            setValue((prev) => (prev ? prev + ' ' + transcript : transcript).trim());
          }
        }
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        setSpeechError('Microphone access was denied. Allow the mic in your system settings to use speech.');
      } else if (event.error === 'network') {
        setSpeechError('Speech recognition uses an online service that couldn’t be reached. This can happen due to firewall, VPN, or the service being busy—your internet may still be fine. You can type your goal below instead.');
      } else if (event.error !== 'aborted') {
        setSpeechError(event.error ? `Speech error: ${event.error}. You can type your goal instead.` : 'Speech recognition failed. You can type your goal instead.');
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    return () => {
      try {
        recognition.stop();
      } catch (_) {}
    };
  }, []);

  const toggleListening = () => {
    if (!SpeechRecognitionAPI) {
      setSpeechError('Speech-to-text is not supported in this environment.');
      return;
    }
    setSpeechError('');
    const rec = recognitionRef.current;
    if (!rec) return;
    if (isListening) {
      try {
        rec.stop();
      } catch (_) {}
      setIsListening(false);
    } else {
      try {
        rec.start();
        setIsListening(true);
      } catch (e) {
        setSpeechError(e.message || 'Could not start microphone.');
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const g = value.trim();
    if (!g) return;
    onGoalChange(g);
    onGetSteps(g);
  };

  return (
    <div className="goal-screen main-flow">
      <div className="card goal-card">
        <h1 className="goal-title">What do you want to do?</h1>
        <p className="goal-hint">
          Type or use the mic to speak your goal. You'll get steps from the AI, then share your screen so the app can watch and guide you.
        </p>
        <form onSubmit={handleSubmit} className="goal-form">
          <div className="goal-input-wrap">
            <textarea
              className="goal-input"
              placeholder="e.g. Give me the steps to install OpenClaw on my system"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (speechError) setSpeechError('');
              }}
              rows={3}
              disabled={loading}
              autoFocus
            />
            {SpeechRecognitionAPI && (
              <button
                type="button"
                className={`goal-mic ${isListening ? 'goal-mic--active' : ''}`}
                onClick={toggleListening}
                disabled={loading}
                title={isListening ? 'Stop listening' : 'Speak your goal'}
                aria-label={isListening ? 'Stop listening' : 'Speak your goal'}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 1a3 3 0 0 1 3 3v8a3 3 0 0 1-6 0V4a3 3 0 0 1 3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              </button>
            )}
          </div>
          {(speechError || error) && (
            <div className="goal-error" role="alert">
              <span className="goal-error-icon" aria-hidden="true">!</span>
              <span className="goal-error-text">{speechError || error}</span>
              {speechError && (
                <button
                  type="button"
                  className="goal-error-dismiss"
                  onClick={() => setSpeechError('')}
                  aria-label="Dismiss"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}
          <button type="submit" className="goal-button" disabled={loading || !value.trim()}>
            {loading ? 'Getting steps…' : 'Get steps'}
          </button>
        </form>
      </div>
    </div>
  );
}
