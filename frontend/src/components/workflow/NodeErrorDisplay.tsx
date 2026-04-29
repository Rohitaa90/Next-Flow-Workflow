import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface NodeErrorDisplayProps {
  error: string;
  onRetry: () => void;
  isRetrying?: boolean;
}

export const NodeErrorDisplay = ({ error, onRetry, isRetrying }: NodeErrorDisplayProps) => {
  return (
    <div className="mt-2 p-2 bg-red-900/20 border border-red-500/30 rounded space-y-2">
      <div className="flex items-start gap-2">
        <AlertCircle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
        <div className="text-[9px] text-red-100 flex-1">
          <p className="font-bold text-red-400 mb-1">ERROR:</p>
          <p className="line-clamp-3">{error}</p>
        </div>
      </div>
      <button
        onClick={onRetry}
        disabled={isRetrying}
        className="w-full px-2 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-[9px] font-bold text-white rounded uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
      >
        <RotateCcw size={10} />
        {isRetrying ? "Retrying..." : "Retry"}
      </button>
    </div>
  );
};
