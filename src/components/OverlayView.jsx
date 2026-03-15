import React, { useState, useEffect } from 'react';
import './OverlayView.css';

export default function OverlayView() {
  const [data, setData] = useState({
    currentStepIndex: 0,
    currentStep: '',
    feedback: '',
    totalSteps: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.rta?.onOverlayUpdate) return;
    window.rta.onOverlayUpdate((payload) => {
      setData((prev) => ({ ...prev, ...payload }));
    });
  }, []);

  useEffect(() => {
    document.body.classList.add('overlay-mode');
    return () => document.body.classList.remove('overlay-mode');
  }, []);

  const { currentStepIndex, currentStep, feedback, totalSteps } = data;

  return (
    <div className="overlay-view">
      <div className="overlay-card">
        <div className="overlay-header">
          <span className="overlay-title">Real Time Assistance</span>
          <span className="overlay-badge">Step {currentStepIndex + 1}{totalSteps ? ` of ${totalSteps}` : ''}</span>
        </div>
        {currentStep && (
          <p className="overlay-step">{currentStep}</p>
        )}
        <p className="overlay-feedback">{feedback || 'Watching your screen…'}</p>
      </div>
    </div>
  );
}
