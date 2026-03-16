import React, { useState, useCallback, useEffect } from 'react';
import ConsentScreen from './ConsentScreen';
import GoalScreen from './GoalScreen';
import StepsScreen from './StepsScreen';
import MonitoringView from './MonitoringView';
import AppStatus from './AppStatus';
import './MainFlow.css';

const SCREENS = { goal: 'goal', steps: 'steps', consent: 'consent', monitoring: 'monitoring' };

export default function MainFlow() {
  const [appReady, setAppReady] = useState(typeof window !== 'undefined' && !!window.rta);
  const [screen, setScreen] = useState(SCREENS.goal);
  const [mediaStream, setMediaStream] = useState(null);
  const [sharedSourceName, setSharedSourceName] = useState('');
  const [goal, setGoal] = useState('');
  const [steps, setSteps] = useState([]);
  const [loadingSteps, setLoadingSteps] = useState(false);
  const [stepsError, setStepsError] = useState('');
  const [floatingTransparentMode, setFloatingTransparentMode] = useState(false);

  useEffect(() => {
    if (window.rta) {
      setAppReady(true);
      return;
    }
    const t = setInterval(() => {
      if (window.rta) {
        setAppReady(true);
        clearInterval(t);
      }
    }, 100);
    return () => clearInterval(t);
  }, []);

  const onGetSteps = useCallback(async (goalText) => {
    const g = (goalText ?? goal).trim();
    if (!g) return;
    setGoal(g);
    setLoadingSteps(true);
    setStepsError('');
    try {
      if (typeof window.rta?.generateSteps !== 'function') {
        setStepsError('App not ready. Please close the app and run again: npm run electron');
        return;
      }
      const result = await window.rta.generateSteps(g);
      if (result.error) {
        setStepsError(result.error);
        setSteps([]);
      } else {
        setSteps(result.steps || []);
        setScreen(SCREENS.steps);
      }
    } catch (e) {
      setStepsError(e.message || 'Something went wrong');
      setSteps([]);
    } finally {
      setLoadingSteps(false);
    }
  }, [goal]);

  const onStartExecuting = useCallback((useFloatingTransparent = false) => {
    setFloatingTransparentMode(!!useFloatingTransparent);
    setScreen(SCREENS.consent);
  }, []);

  const onConsent = useCallback((stream, sourceName) => {
    setMediaStream(stream);
    setSharedSourceName(sourceName || 'Your screen');
    setScreen(SCREENS.monitoring);
  }, []);

  const onBackToGoal = useCallback(() => {
    setScreen(SCREENS.goal);
    setSteps([]);
    setStepsError('');
  }, []);

  const onBackToSteps = useCallback(() => {
    setScreen(SCREENS.steps);
  }, []);

  const handleStopAndRestart = useCallback(() => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      setMediaStream(null);
    }
    setSharedSourceName('');
    setScreen(SCREENS.goal);
  }, [mediaStream]);

  const handleResetGoal = useCallback(() => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      setMediaStream(null);
    }
    setSharedSourceName('');
    setGoal('');
    setSteps([]);
    setStepsError('');
    setScreen(SCREENS.goal);
  }, [mediaStream]);

  const statusMessage =
    !appReady
      ? 'Starting app…'
      : screen === SCREENS.goal
        ? loadingSteps
          ? 'Getting steps from AI…'
          : 'Enter your question and click Get steps'
        : screen === SCREENS.steps
          ? 'Review the steps, then click to choose your screen'
          : screen === SCREENS.consent
            ? 'Choose which screen or window to share'
            : 'Watching your screen and giving live feedback';

  if (!appReady) {
    return (
      <div className="main-flow-wrapper">
        <div className="main-flow-content">
          <div className="main-flow main-flow--centered">
            <div className="card" style={{ textAlign: 'center' }}>
              <p className="feedback-text">Starting app…</p>
              <p className="goal-hint" style={{ marginTop: 8 }}>If this doesn’t change, close and run: npm run electron</p>
            </div>
          </div>
        </div>
        <AppStatus message={statusMessage} />
      </div>
    );
  }

  const content =
    screen === SCREENS.goal ? (
      <GoalScreen
        goal={goal}
        onGoalChange={setGoal}
        onGetSteps={onGetSteps}
        loading={loadingSteps}
        error={stepsError}
      />
    ) : screen === SCREENS.steps ? (
      <StepsScreen
        goal={goal}
        steps={steps}
        onStart={onStartExecuting}
        onBack={onBackToGoal}
        onResetGoal={handleResetGoal}
      />
    ) : screen === SCREENS.consent ? (
      <ConsentScreen
        onConsent={onConsent}
        onBack={() => setScreen(SCREENS.steps)}
      />
    ) : (
      <MonitoringView
        goal={goal}
        steps={steps}
        mediaStream={mediaStream}
        sharedSourceName={sharedSourceName}
        floatingTransparentMode={floatingTransparentMode}
        onBack={onBackToSteps}
        onStopAndRestart={handleStopAndRestart}
        onResetGoal={handleResetGoal}
      />
    );

  return (
    <div className="main-flow-wrapper">
      <div className="main-flow-content">{content}</div>
      <AppStatus message={statusMessage} />
    </div>
  );
}
