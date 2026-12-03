import React, { useState, useEffect, useRef } from 'react';
import { User, Users, ShieldCheck, Eye, Camera, RefreshCw, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { OvertimeRecord } from '../api';
import { stampWatermarkOnPhoto } from '../utils/watermark';
import { SlideToConfirm } from './SlideToConfirm';

interface ActiveSessionCardProps {
  session: OvertimeRecord;
  staffName: string;
  employeeId: string;
  onClockOut: (photoBase64: string) => Promise<void>;
  isLoading: boolean;
}

export const ActiveSessionCard: React.FC<ActiveSessionCardProps> = ({
  session,
  staffName,
  employeeId,
  onClockOut,
  isLoading,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [clockOutPhoto, setClockOutPhoto] = useState<string | null>(null);
  const [isCapturingOut, setIsCapturingOut] = useState<boolean>(false);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Timer: Run live UNTIL Clock Out photo is submitted, then STOP!
  useEffect(() => {
    if (clockOutPhoto) {
      // Overtime clock is STOPPED once clock out image is submitted!
      return;
    }

    const startTime = Number(session.created_at);

    const updateTimer = () => {
      const now = Date.now();
      const diffSec = Math.max(0, Math.floor((now - startTime) / 1000));
      setElapsedSeconds(diffSec);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [session.created_at, clockOutPhoto]);

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const clockInDate = new Date(Number(session.created_at));
  const clockInDateStr = clockInDate.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const clockInTimeStr = clockInDate.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const clockInPhoto = session.session_data?.clock_in?.photo_url;

  // Handle immediate camera capture for Clock Out
  const handlePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsCapturingOut(true);
      const watermarked = await stampWatermarkOnPhoto(file, {
        staffName,
        employeeId,
        type: 'CLOCK OUT',
        timestamp: Date.now(),
      });
      setClockOutPhoto(watermarked);
    } catch (err) {
      console.error('Error stamping photo watermark:', err);
      alert('Failed to stamp clock-out photo watermark. Please try again.');
    } finally {
      setIsCapturingOut(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSlideSubmit = async () => {
    if (!clockOutPhoto) return;
    await onClockOut(clockOutPhoto);
  };

  return (
    <div className="flex-1 flex flex-col justify-between w-full min-h-full text-slate-900">
      {/* Hidden Native Camera Input for instant launch */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePhotoCapture}
        className="hidden"
        disabled={isLoading || isCapturingOut}
      />

      <div className="flex flex-col gap-4 pb-4">
        {/* Top Status Bar */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              {!clockOutPhoto ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </>
              ) : (
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
              )}
            </span>
            <span className="text-xs font-bold text-slate-900">
              {!clockOutPhoto ? 'Overtime In Progress' : 'Overtime Stopped (Ready to Submit)'}
            </span>
          </div>
          <span
            className={`text-xs font-bold ${
              !clockOutPhoto ? 'text-emerald-600' : 'text-amber-600'
            }`}
          >
            {!clockOutPhoto ? 'Active' : 'Photo Captured'}
          </span>
        </div>

        {/* Live Running Timer Display */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 flex flex-col items-center justify-center shadow-md text-center relative overflow-hidden">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            {!clockOutPhoto ? 'Elapsed Overtime' : 'Final Elapsed Overtime (Stopped)'}
          </span>
          <div
            className={`text-3xl font-extrabold tracking-tight font-mono transition-colors ${
              !clockOutPhoto ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {formatTimer(elapsedSeconds)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Started at {clockInTimeStr} ({clockInDateStr})
          </p>
        </div>

        {/* 1. Photo Clock In & Clock Out Side by Side (No "Photo Proof" label) */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Left: Clock In Photo (Captured) */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-bold text-slate-700">Clock In</span>
            {clockInPhoto ? (
              <div
                onClick={() => setPreviewPhotoUrl(clockInPhoto)}
                className="relative w-full h-[120px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900 cursor-pointer shadow-xs group"
              >
                <img
                  src={clockInPhoto}
                  alt="Clock In Proof"
                  className="w-full h-full object-cover object-bottom"
                />
                <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 flex items-center justify-center transition-all">
                  <span className="text-[10px] font-bold text-white bg-black/60 px-2 py-0.5 rounded-md flex items-center gap-1 backdrop-blur-xs">
                    <Eye className="w-3 h-3" /> View
                  </span>
                </div>
              </div>
            ) : (
              <div className="h-[120px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-400">
                No photo
              </div>
            )}
          </div>

          {/* Right: Clock Out Photo (Click opens camera right away) */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-bold text-slate-700">Clock Out</span>
            {!clockOutPhoto ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isCapturingOut || isLoading}
                className="w-full h-[120px] rounded-xl border-2 border-dashed border-red-300 bg-red-50/50 hover:bg-red-100/50 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer active:scale-98 transition-all p-2"
              >
                {isCapturingOut ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin text-red-600" />
                    <span className="text-[10px] font-bold text-red-600">Processing...</span>
                  </>
                ) : (
                  <>
                    <div className="w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xs">
                      <Camera className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-red-700">Snap on Exit</span>
                    <span className="text-[9.5px] text-red-500 font-medium">Tap to open camera</span>
                  </>
                )}
              </button>
            ) : (
              /* Clock Out Photo Captured Preview */
              <div className="relative w-full h-[120px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-xs">
                <img
                  src={clockOutPhoto}
                  alt="Clock Out Proof"
                  className="w-full h-full object-cover object-bottom"
                />
                <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewPhotoUrl(clockOutPhoto)}
                    className="p-1 bg-black/60 hover:bg-black/80 text-white rounded-md backdrop-blur-xs transition-all cursor-pointer"
                    title="View photo"
                  >
                    <Eye className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setClockOutPhoto(null)}
                    className="p-1 bg-black/60 hover:bg-black/80 text-white rounded-md backdrop-blur-xs transition-all cursor-pointer"
                    title="Retake photo"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                </div>
                <div className="absolute bottom-0 inset-x-0 p-1 bg-emerald-600 text-white flex items-center justify-between text-[9px] font-bold px-2">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5" /> Captured
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="underline text-white cursor-pointer"
                  >
                    Retake
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. Warning: Text Only, No Container */}
        <p className="text-[11px] font-medium text-amber-600 flex items-center gap-1.5 px-0.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>
            <span className="font-bold text-amber-700">Warning:</span> Failed to clock out will be counted as 1 hour only.
          </span>
        </p>

        {/* 3. Task Description and Other Details (Flat layout, no container-in-container) */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Task Description
            </span>
            <p className="text-xs font-bold text-slate-800 mt-0.5">
              {session.task_description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Working Mode
              </span>
              <div className="flex items-center gap-1.5 mt-0.5 text-xs font-bold text-slate-800">
                {session.work_mode === 'team' ? (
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
                <span className="truncate">{session.approved_by}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar with Slide to Clock Out */}
      <div className="sticky bottom-0 -mx-5 px-5 pt-3 pb-[max(24px,calc(16px+env(safe-area-inset-bottom,0px)))] bg-white border-t border-slate-200 mt-auto shrink-0 z-20 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <SlideToConfirm
          onConfirm={handleSlideSubmit}
          disabled={!clockOutPhoto}
          disabledText="Snap Exit Photo to Unlock"
          activeText="Slide to Clock Out"
          loadingText="Clocking Out..."
          isLoading={isLoading}
        />
      </div>

      {/* Full Photo Modal */}
      {previewPhotoUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4">
          <button
            onClick={() => setPreviewPhotoUrl(null)}
            className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={previewPhotoUrl}
            alt="Proof"
            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
