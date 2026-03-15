import React from 'react';
import './AppStatus.css';

export default function AppStatus({ message }) {
  if (!message) return null;
  return (
    <div className="app-status" role="status" aria-live="polite">
      {message}
    </div>
  );
}
