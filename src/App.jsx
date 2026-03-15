import React from 'react';
import { isOverlayMode } from './lib/overlay';
import MainFlow from './components/MainFlow';
import OverlayView from './components/OverlayView';
import './App.css';

export default function App() {
  if (isOverlayMode()) {
    return <OverlayView />;
  }
  return <MainFlow />;
}
