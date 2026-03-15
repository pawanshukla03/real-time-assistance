import React from 'react';
import './StepsScreen.css';

export default function StepsScreen({ goal, steps, onStart, onBack, onResetGoal }) {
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
              Reset goal
            </button>
          )}
          <button type="button" className="steps-button primary" onClick={onStart}>
            I'm ready — choose my screen & start
          </button>
        </div>
      </div>
    </div>
  );
}
