import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ message = 'Loading...', size = 32 }) => {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3"
      style={{ padding: '3rem 1rem' }}
    >
      <Loader2
        size={size}
        className="animate-spin"
        style={{
          color: 'var(--accent-primary)',
          filter: 'drop-shadow(0 0 8px rgba(239, 68, 68, 0.6))',
        }}
      />
      {message && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          {message}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;
