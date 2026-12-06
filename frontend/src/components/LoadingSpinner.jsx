import React from 'react';

export default function LoadingSpinner({ message = 'Loading...', size = 'medium' }) {
  const sizeMap = {
    small: { width: '16px', height: '16px', borderWidth: '2px' },
    medium: { width: '28px', height: '28px', borderWidth: '3px' },
    large: { width: '42px', height: '42px', borderWidth: '4px' },
  };

  return (
    <div className="loading-container">
      <div className="spinner" style={sizeMap[size] || sizeMap.medium} />
      {message && <span style={{ fontSize: '13px' }}>{message}</span>}
    </div>
  );
}
