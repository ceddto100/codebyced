import React from 'react';

// Shown when content couldn't be loaded right now (as opposed to not existing).
const LoadError = ({ children, onRetry }) => (
  <div role="alert" className="backdrop-blur-sm bg-gray-900/80 border border-gray-800 text-gray-200 p-6 rounded-lg text-center">
    <p className="mb-4">{children}</p>
    <button
      type="button"
      onClick={onRetry}
      className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors"
    >
      Try again
    </button>
  </div>
);

export default LoadError;
