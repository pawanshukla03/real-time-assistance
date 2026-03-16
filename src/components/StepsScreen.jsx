import React, { useState } from 'react';
import './StepsScreen.css';

export default function StepsScreen({ goal, steps, onStart, onBack, onResetGoal }) {
  const [showReadyConfirm, setShowReadyConfirm] = useState(false);

  const handleStartClick = () => {
    setShowReadyConfirm(true);
  };

  const handleReadyYes = () => {
    setShowReadyConfirm(false);
    onStart(true);
  };

  const handleReadyNo = () => {
    setShowReadyConfirm(false);
  };

  return (
    <div className="steps-screen main-flow">
      <div className="card steps-card">
        <p className="steps-goal-label">Your goal</p>
        <p className="steps-goal">{goal}</p>
        <h2 className="steps-title">Steps to follow</h2>
        <p className="steps-intro">Do these in order: 1, 2, 3, and so on. Each step is one action.</p>
        <ol className="steps-list" start={1}>
          {steps.map((step, i) => (
            <li key={i} className="step-item">
              <span className="step-num" aria-hidden="true">{i + 1}</span>
              <span className="step-text">{typeof step === 'string' ? step : (step?.instruction ?? step)}</span>
            </li>
          ))}
        </ol>
        <div className="steps-actions">
          <button type="button" className="steps-button secondary" onClick={onBack}>
            Change goal
          </button>
          {onResetGoal && (
            <button type="button" className="steps-button secondary" onClick={onResetGoal}>
              Reset
            </button>
          )}
          <button type="button" className="steps-button primary" onClick={handleStartClick}>
            Choose screen & start
          </button>
        </div>
      </div>

      {showReadyConfirm && (
        <div className="steps-ready-overlay" role="dialog" aria-modal="true" aria-labelledby="ready-dialog-title">
          <div className="steps-ready-dialog">
            <h2 id="ready-dialog-title" className="steps-ready-title">Are you ready to follow steps?</h2>
            <p className="steps-ready-desc">
              The assistant window will become semi-transparent and float on top so you can see your work
              while reading instructions. You can still click and use the app when you need help.
            </p>
            <div className="steps-ready-actions">
              <button type="button" className="steps-button secondary" onClick={handleReadyNo}>
                Not yet
              </button>
              <button type="button" className="steps-button primary" onClick={handleReadyYes}>
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
