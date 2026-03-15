import React, { useState, useRef, useEffect } from 'react';
import './MonitoringView.css';

const VIDEO_WIDTH = 960;
const VIDEO_HEIGHT = 540;
const JPEG_QUALITY = 0.55;

export default function MonitoringView({ goal, steps, mediaStream, sharedSourceName, onBack, onStopAndRestart, onResetGoal }) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [feedbackHistory, setFeedbackHistory] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [copiedAction, setCopiedAction] = useState(false);
  const [streamEnded, setStreamEnded] = useState(false);
  const [userInstructionInput, setUserInstructionInput] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const historyScrollRef = useRef(null);
  const feedbackHistoryRef = useRef([]);
  const lastSentScreenshotHashRef = useRef(null);
  const hashCanvasRef = useRef(null);
  feedbackHistoryRef.current = feedbackHistory;

  const hashScreenshotFromCanvas = (sourceCanvas) => {
    const w = 24;
    const h = 24;
    let hashCanvas = hashCanvasRef.current;
    if (!hashCanvas) {
      hashCanvas = document.createElement('canvas');
      hashCanvas.width = w;
      hashCanvas.height = h;
      hashCanvasRef.current = hashCanvas;
    }
    const ctx = hashCanvas.getContext('2d');
    if (!ctx) return 0;
    ctx.drawImage(sourceCanvas, 0, 0, sourceCanvas.width, sourceCanvas.height, 0, 0, w, h);
    let data;
    try {
      data = ctx.getImageData(0, 0, w, h).data;
    } catch {
      return 0;
    }
    let hash = 5381;
    for (let i = 0; i < data.length; i += 10) {
      const v = (data[i] >> 4) + (data[i + 1] >> 4) + (data[i + 2] >> 4);
      hash = ((hash << 5) + hash) + (v & 0xff);
      hash |= 0;
    }
    return hash;
  };

  useEffect(() => {
    if (!mediaStream || !videoRef.current) return;
    videoRef.current.srcObject = mediaStream;
    const track = mediaStream.getVideoTracks()[0];
    const onEnded = () => setStreamEnded(true);
    if (track) track.addEventListener('ended', onEnded);
    return () => {
      if (track) track.removeEventListener('ended', onEnded);
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [mediaStream]);

  const captureFrameBase64 = React.useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !mediaStream || video.readyState < 2) return null;
    const ctx = canvas.getContext('2d');
    canvas.width = VIDEO_WIDTH;
    canvas.height = VIDEO_HEIGHT;
    ctx.drawImage(video, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
      return dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    } catch {
      return null;
    }
  }, [mediaStream]);

  const runAnalysis = React.useCallback(async (base64, options = {}) => {
    const { userInstruction = null, updateHash = true } = options;
    if (!base64) return;
    setAnalyzing(true);
    setError('');
    try {
      const historyForApi = feedbackHistoryRef.current.slice(-5).map((h) => ({ stepIndex: h.stepIndex, feedback: h.feedback }));
      const result = await window.rta.analyzeScreen({
        imageBase64: base64,
        goal,
        steps,
        currentStepIndex,
        feedbackHistory: historyForApi,
        userInstruction: userInstruction && userInstruction.trim() ? userInstruction.trim() : undefined,
      });
      if (result.error) {
        setError(result.error);
      } else {
        if (updateHash) {
          const canvas = canvasRef.current;
          if (canvas) lastSentScreenshotHashRef.current = hashScreenshotFromCanvas(canvas);
        }
        const newFeedback = result.feedback || '';
        const newCopyable = result.copyableAction && result.copyableAction.trim() ? result.copyableAction.trim() : null;
        setFeedback(newFeedback);
        setFeedbackHistory((prev) => [...prev, { stepIndex: currentStepIndex, feedback: newFeedback, copyableAction: newCopyable, at: Date.now() }]);
        let nextIndex = currentStepIndex;
        if (result.suggestedStepIndex != null && Number.isFinite(result.suggestedStepIndex)) {
          nextIndex = Math.max(0, Math.min(result.suggestedStepIndex, steps.length - 1));
          setCurrentStepIndex(nextIndex);
        } else if (result.stepComplete && currentStepIndex < steps.length - 1) {
          nextIndex = currentStepIndex + 1;
          setCurrentStepIndex(nextIndex);
        }
        if (overlayVisible && window.rta.overlaySend) {
          const stepForOverlay = steps[nextIndex];
          const stepDisplay = typeof stepForOverlay === 'string' ? stepForOverlay : (stepForOverlay?.instruction ?? stepForOverlay);
          window.rta.overlaySend({
            currentStepIndex: nextIndex,
            currentStep: stepDisplay,
            feedback: result.feedback,
            totalSteps: steps.length,
          });
        }
      }
    } catch (e) {
      setError(e.message || 'Could not get feedback');
    } finally {
      setAnalyzing(false);
    }
  }, [goal, steps, currentStepIndex, overlayVisible]);

  const handleSendScreenshotForHelp = React.useCallback(() => {
    if (analyzing) return;
    const base64 = captureFrameBase64();
    if (!base64) {
      setError('Could not capture screen. Try again.');
      return;
    }
    const instruction = userInstructionInput.trim() || null;
    setUserInstructionInput('');
    runAnalysis(base64, { userInstruction: instruction, updateHash: true });
  }, [userInstructionInput, analyzing, captureFrameBase64, runAnalysis]);

  useEffect(() => {
    if (historyScrollRef.current && feedbackHistory.length > 0) {
      historyScrollRef.current.scrollTop = 0;
    }
  }, [feedbackHistory.length]);

  const showOverlay = () => {
    if (window.rta?.showOverlay) window.rta.showOverlay();
    setOverlayVisible(true);
    if (window.rta?.overlaySend) {
      const step = steps[currentStepIndex];
      window.rta.overlaySend({
        currentStepIndex,
        currentStep: typeof step === 'string' ? step : (step?.instruction ?? step),
        feedback,
        totalSteps: steps.length,
      });
    }
  };

  const hideOverlay = () => {
    if (window.rta?.hideOverlay) window.rta.hideOverlay();
    setOverlayVisible(false);
  };

  const copyStep = (text, index) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  const handleStopSharing = () => {
    setStreamEnded(true);
    try {
      mediaStream?.getTracks().forEach((t) => t.stop());
    } catch (_) {}
  };

  const getStepDisplay = (step) => (typeof step === 'string' ? step : (step?.instruction ?? step));
  const getStepCopy = (step) => {
    if (typeof step === 'string') return step;
    const cmd = step?.command?.trim();
    return cmd ? cmd : (step?.instruction ?? step);
  };
  const currentStep = steps[currentStepIndex];
  const currentStepDisplay = getStepDisplay(currentStep);
  const currentStepCopyText = getStepCopy(currentStep);
  const isLastStep = currentStepIndex >= steps.length - 1;

  if (!mediaStream) {
    return (
      <div className="monitoring-view main-flow">
        <div className="card">
          <p className="feedback-text">Screen access is needed to guide you.</p>
          <button type="button" className="goal-button" onClick={onStopAndRestart}>
            Allow screen share
          </button>
        </div>
      </div>
    );
  }

  if (streamEnded) {
    return (
      <div className="monitoring-view main-flow">
        <div className="card">
          <p className="feedback-text">Screen share was stopped. To continue, share your screen again.</p>
          <button type="button" className="goal-button" onClick={onStopAndRestart}>
            Share screen again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="monitoring-view monitoring-view--twocol">
      <video ref={videoRef} autoPlay playsInline muted className="monitoring-video" />
      <canvas ref={canvasRef} className="monitoring-canvas" aria-hidden="true" />

      {/* Left: Goal + Steps (always visible) */}
      <div className="monitoring-left">
        <div className="monitoring-goal-block">
          <span className="monitoring-goal-label">Your goal</span>
          <p className="monitoring-goal-text">{goal}</p>
        </div>
        <div className="monitoring-steps-block">
          <span className="monitoring-steps-title">Steps to follow</span>
          <ol className="monitoring-steps-list">
            {steps.map((step, i) => (
              <li
                key={i}
                className={`monitoring-steps-item ${i === currentStepIndex ? 'monitoring-steps-item--current' : ''} ${i < currentStepIndex ? 'monitoring-steps-item--done' : ''}`}
              >
                <span className="monitoring-steps-num">{i + 1}</span>
                <div className="monitoring-steps-content">
                  <span className="monitoring-steps-text">{getStepDisplay(step)}</span>
                  <button
                    type="button"
                    className="monitoring-steps-copy"
                    onClick={() => copyStep(getStepCopy(step), i)}
                    title={getStepCopy(step) !== getStepDisplay(step) ? 'Copy command for CMD' : 'Copy to clipboard'}
                  >
                    {copiedIndex === i ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Right: Real-time feedback */}
      <div className="monitoring-right">
        <div className="monitoring-right-inner">
          <div className="monitoring-header">
            <span className="monitoring-badge" title={sharedSourceName || undefined}>
              {analyzing ? 'Sending screenshot…' : 'Ready — send when you need help'}
              {sharedSourceName && (
                <span className="monitoring-source"> · {sharedSourceName}</span>
              )}
            </span>
            <div className="monitoring-header-actions">
              <button
                type="button"
                className="monitoring-btn-stop-share"
                onClick={handleStopSharing}
                title="Stop sharing your screen"
              >
                Stop sharing screen
              </button>
              {window.rta && (
                <span className="overlay-toggle">
                {overlayVisible ? (
                  <button type="button" className="link-button" onClick={hideOverlay}>Hide floating panel</button>
                ) : (
                  <button type="button" className="link-button" onClick={showOverlay}>Show floating panel</button>
                )}
              </span>
              )}
            </div>
          </div>

          <div className="monitoring-ask-block">
            <label className="feedback-label" htmlFor="user-instruction">
              Get AI help when you need it (you send the screenshot)
            </label>
            <div className="monitoring-ask-row">
              <textarea
                id="user-instruction"
                className="monitoring-ask-input"
                placeholder="Optional: describe an error or ask something. Leave blank for “what’s the next step?”"
                value={userInstructionInput}
                onChange={(e) => setUserInstructionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendScreenshotForHelp();
                  }
                }}
                rows={2}
                disabled={analyzing}
              />
              <button
                type="button"
                className="monitoring-ask-send"
                onClick={handleSendScreenshotForHelp}
                disabled={analyzing}
                title="Capture current screen and get next step or help"
              >
                {analyzing ? 'Sending…' : 'Check screen & get help'}
              </button>
            </div>
          </div>

          <div className="monitoring-feedback-block">
            <span className="feedback-label">Real-time assistance (latest on top)</span>
            {error && <p className="feedback-error">{error}</p>}
            <div className="monitoring-feedback-history" ref={historyScrollRef}>
              {feedbackHistory.length === 0 && !analyzing && <p className="feedback-text monitoring-feedback-body">—</p>}
              {analyzing && (
                <div className="monitoring-feedback-entry monitoring-feedback-entry--current">
                  <span className="monitoring-feedback-entry-step">…</span>
                  <p className="feedback-text">Looking at your screen…</p>
                </div>
              )}
              {[...feedbackHistory].reverse().map((entry, idx) => (
                <div key={entry.at ?? idx} className="monitoring-feedback-entry">
                  <span className="monitoring-feedback-entry-step">Step {entry.stepIndex + 1}</span>
                  <p className="feedback-text">{entry.feedback}</p>
                  {entry.copyableAction && (
                    <p className="monitoring-feedback-copyable">
                      Do this: <code className="monitoring-copyable-code">{entry.copyableAction}</code>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {feedbackHistory.length > 0 && feedbackHistory[feedbackHistory.length - 1].copyableAction && (
            <div className="monitoring-copyable-box">
              <span className="monitoring-step-label">Do this next (copy & paste)</span>
              <div className="monitoring-copyable-row">
                <code className="monitoring-copyable-code">{feedbackHistory[feedbackHistory.length - 1].copyableAction}</code>
                <button
                  type="button"
                  className="monitoring-current-step-copy"
                  onClick={() => {
                    const text = feedbackHistory[feedbackHistory.length - 1].copyableAction;
                    if (text) {
                      navigator.clipboard.writeText(text);
                      setCopiedAction(true);
                      setTimeout(() => setCopiedAction(false), 2000);
                    }
                  }}
                  title="Copy to paste in CMD or browser"
                >
                  {copiedAction ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
          )}
          <div className="monitoring-current-step-box">
            <div className="monitoring-current-step-header">
              <span className="monitoring-step-label">Current step</span>
              <button
                type="button"
                className="monitoring-current-step-copy"
                onClick={() => {
                  if (currentStepCopyText) {
                    navigator.clipboard.writeText(currentStepCopyText);
                    setCopiedIndex(-1);
                    setTimeout(() => setCopiedIndex(null), 2000);
                  }
                }}
                title="Copy command (paste in CMD)"
                aria-label="Copy command"
              >
                {copiedIndex === -1 ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <p className="monitoring-step-text">{currentStepDisplay}</p>
          </div>

          <div className="monitoring-actions">
            <button type="button" className="monitoring-btn secondary" onClick={onBack}>
              Back to steps
            </button>
            {!isLastStep && (
              <button
                type="button"
                className="monitoring-btn primary"
                onClick={() => setCurrentStepIndex((i) => Math.min(i + 1, steps.length - 1))}
              >
                Next step
              </button>
            )}
            {isLastStep && (
              <span className="monitoring-done-label">You’re on the last step.</span>
            )}
          </div>

          <div className="monitoring-stop-row">
            <button type="button" className="monitoring-stop" onClick={onResetGoal}>
              Reset goal
            </button>
            <button type="button" className="monitoring-stop" onClick={onStopAndRestart}>
              Stop and start over
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
