import React from 'react';

interface LoadingSpinnerProps {
  show: boolean;
  message?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ show, message = 'Loading...' }) => {
  if (!show) return null;

  return (
    <div className={`loading ${show ? 'show' : ''}`}>
      {/* The CSS will handle the spinner animation */}
    </div>
  );
};

export default LoadingSpinner;