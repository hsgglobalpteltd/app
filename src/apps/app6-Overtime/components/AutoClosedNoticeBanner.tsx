import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface AutoClosedNoticeBannerProps {
  message?: string;
  onDismiss: () => void;
}

export const AutoClosedNoticeBanner: React.FC<AutoClosedNoticeBannerProps> = ({
  message = "yesterday ot not clock out. it record 1 hours only.",
  onDismiss,
}) => {
  return (
    <div className="w-full bg-amber-50 border border-amber-300/80 rounded-2xl p-4 shadow-xs flex items-start gap-3 relative animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
        <AlertTriangle className="w-4 h-4" />
      </div>

      <div className="flex-1 pr-6">
        <h4 className="text-xs font-bold text-amber-950 capitalize">
          Overtime Notice
        </h4>
        <p className="text-xs font-semibold text-amber-900 mt-0.5 leading-snug">
          {message}
        </p>
        <p className="text-[11px] text-amber-700/90 mt-1">
          Your previous unclosed session has been automatically recorded. You can now start today's overtime clock-in.
        </p>
      </div>

      <button
        onClick={onDismiss}
        className="absolute top-3 right-3 p-1.5 text-amber-700 hover:text-amber-950 hover:bg-amber-100 rounded-lg transition-all"
        title="Dismiss notice"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
