import React, { useState } from 'react';
import { Clock, User, Users, ShieldCheck, Eye, X } from 'lucide-react';
import type { OvertimeRecord } from '../api';

interface HistoryListProps {
  history: OvertimeRecord[];
  isLoading: boolean;
  onRefresh?: () => void;
}

export const HistoryList: React.FC<HistoryListProps> = ({
  history,
  isLoading,
}) => {
  const [selectedPhoto, setSelectedPhoto] = useState<{ url: string; title: string } | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (isLoading && history.length === 0) {
    return (
      <div className="flex-1 w-full min-h-[55vh] flex flex-col items-center justify-center text-center p-6 gap-2 text-slate-400">
        <div className="w-8 h-8 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin mb-1" />
        <span className="text-xs font-semibold">Loading overtime history...</span>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="flex-1 w-full min-h-[55vh] flex flex-col items-center justify-center text-center p-6 gap-2">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-1">
          <Clock className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-slate-800">No Overtime Records</p>
        <p className="text-xs text-slate-400 max-w-xs">
          Your recorded overtime sessions will appear here.
        </p>
      </div>
    );
  }

  const formatDuration = (record: OvertimeRecord) => {
    const isAutoClosed = record.session_data?.auto_closed;
    const totalMinutes = record.session_data?.total_minutes || 0;

    if (isAutoClosed) {
      return (
        <span className="font-bold text-xs text-amber-700">
          1 hr (Auto-closed)
        </span>
      );
    }

    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const text = hrs > 0 ? `${hrs}h ${mins}m` : `${mins} mins`;

    return (
      <span className="font-bold text-xs text-emerald-600">
        {text}
      </span>
    );
  };

  return (
    <div className="w-full flex flex-col gap-1 pb-[max(32px,calc(20px+env(safe-area-inset-bottom,0px)))]">
      {/* History Items: Ultra-clean minimal rows */}
      <div className="divide-y divide-slate-100">
        {history.map((record) => {
          const isExpanded = expandedIds.has(record.id);
          const dateObj = new Date(Number(record.created_at));
          const dateStr = dateObj.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });
          const startTimeStr = dateObj.toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
          });

          const clockOutTime = record.session_data?.clock_out?.timestamp;
          const endTimeStr = clockOutTime
            ? new Date(Number(clockOutTime)).toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : '--:--';

          const clockInPhoto = record.session_data?.clock_in?.photo_url;
          const clockOutPhoto = record.session_data?.clock_out?.photo_url;

          return (
            <div key={record.id} className="py-2.5 flex flex-col">
              {/* Minimal Clean Row: date .......... time | time  ( icon ! ) */}
              <div
                onClick={() => toggleExpand(record.id)}
                className="w-full flex items-center justify-between cursor-pointer py-1 select-none active:opacity-70 transition-opacity"
              >
                {/* Left: Date */}
                <span className="text-xs font-bold text-slate-900">{dateStr}</span>

                {/* Right: time | time  ( icon ! ) */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    {startTimeStr} | {endTimeStr}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleExpand(record.id);
                    }}
                    className={`w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer text-[11px] font-black leading-none ${
                      isExpanded
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                    }`}
                    title="View details"
                  >
                    !
                  </button>
                </div>
              </div>

              {/* Expanded Details (Flat layout, no container-in-container) */}
              {isExpanded && (
                <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-2.5 text-xs animate-in fade-in duration-150">
                  {/* Task Description */}
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Task Description
                    </span>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">
                      {record.task_description}
                    </p>
                  </div>

                  {/* Working Mode & Approved By */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/50">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Working Mode
                      </span>
                      <div className="flex items-center gap-1.5 mt-0.5 text-xs font-bold text-slate-800">
                        {record.work_mode === 'team' ? (
                          <>
                            <Users className="w-3.5 h-3.5 text-blue-600" />
                            <span>With Team</span>
                          </>
                        ) : (
                          <>
                            <User className="w-3.5 h-3.5 text-blue-600" />
                            <span>Alone</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Approved By
                      </span>
                      <div className="flex items-center gap-1.5 mt-0.5 text-xs font-bold text-slate-800">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="truncate">{record.approved_by}</span>
                      </div>
                    </div>
                  </div>

                  {/* Total Duration / Auto Closed */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/50">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Total Duration
                    </span>
                    <div>{formatDuration(record)}</div>
                  </div>

                  {/* Photo In / Out Previews */}
                  {(clockInPhoto || clockOutPhoto) && (
                    <div className="pt-2 border-t border-slate-200/50 flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Photos (Clock In / Out)
                      </span>
                      <div className="grid grid-cols-2 gap-2.5">
                        {/* Clock In Photo */}
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-slate-600">Clock In</span>
                          {clockInPhoto ? (
                            <div
                              onClick={() =>
                                setSelectedPhoto({
                                  url: clockInPhoto,
                                  title: `Clock In Proof - ${dateStr}`,
                                })
                              }
                              className="relative w-full h-[100px] rounded-lg overflow-hidden border border-slate-200 bg-slate-900 cursor-pointer shadow-xs group"
                            >
                              <img
                                src={clockInPhoto}
                                alt="Clock In Proof"
                                className="w-full h-full object-cover object-bottom"
                              />
                              <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 flex items-center justify-center transition-all">
                                <span className="text-[9px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded flex items-center gap-1 backdrop-blur-xs">
                                  <Eye className="w-2.5 h-2.5" /> View
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="h-[100px] rounded-lg border border-slate-200 bg-white flex items-center justify-center text-[10px] text-slate-400">
                              No photo
                            </div>
                          )}
                        </div>

                        {/* Clock Out Photo */}
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-slate-600">Clock Out</span>
                          {clockOutPhoto ? (
                            <div
                              onClick={() =>
                                setSelectedPhoto({
                                  url: clockOutPhoto,
                                  title: `Clock Out Proof - ${dateStr}`,
                                })
                              }
                              className="relative w-full h-[100px] rounded-lg overflow-hidden border border-slate-200 bg-slate-900 cursor-pointer shadow-xs group"
                            >
                              <img
                                src={clockOutPhoto}
                                alt="Clock Out Proof"
                                className="w-full h-full object-cover object-bottom"
                              />
                              <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 flex items-center justify-center transition-all">
                                <span className="text-[9px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded flex items-center gap-1 backdrop-blur-xs">
                                  <Eye className="w-2.5 h-2.5" /> View
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="h-[100px] rounded-lg border border-slate-200 bg-white flex items-center justify-center text-[10px] text-slate-400">
                              No photo
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Full Lightbox Photo Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm flex items-center justify-between text-white mb-2">
            <span className="text-xs font-bold">{selectedPhoto.title}</span>
            <button
              onClick={() => setSelectedPhoto(null)}
              className="p-1.5 bg-white/20 hover:bg-white/30 text-white rounded-full transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={selectedPhoto.url}
            alt={selectedPhoto.title}
            className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
