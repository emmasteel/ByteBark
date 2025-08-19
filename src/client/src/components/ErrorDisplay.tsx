import React from 'react';
import { AppError } from '../types';

interface ErrorDisplayProps {
  error: AppError | null;
  onClose: () => void;
  className?: string;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error, onClose, className = 'error-message' }) => {
  if (!error) return null;

  return (
    <div className={`${className} show`}>
      <h3>❌ Error</h3>
      <p>{error.message}</p>
      <button onClick={onClose} style={{ marginTop: '10px' }}>
        Dismiss
      </button>
    </div>
  );
};

export default ErrorDisplay;