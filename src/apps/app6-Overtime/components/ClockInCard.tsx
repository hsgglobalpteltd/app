import React, { useState } from 'react';
import { Clock, CheckCircle, Camera, AlertTriangle } from 'lucide-react';
import { PhotoCaptureButton } from './PhotoCaptureButton';
import type { AdminUser } from '../api';

interface ClockInCardProps {
  staffName: string;
  employeeId: string;
  admins: AdminUser[];
  onClockIn: (data: {
    task_description: string;
    work_mode: 'alone' | 'team';
    approved_by: string;
    photo_base64: string;
  }) => Promise<void>;
  isLoading: boolean;
}

export const ClockInCard: React.FC<ClockInCardProps> = ({
  staffName,
  employeeId,
  admins,
  onClockIn,
  isLoading,
}) => {
  const [taskDescription, setTaskDescription] = useState<string>('');
  const [workMode, setWorkMode] = useState<'alone' | 'team'>('alone');
  const [approvedBy, setApprovedBy] = useState<string>('');
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!taskDescription.trim()) {
      setErrorMsg('Please describe what you are doing for overtime.');
      return;
    }
    if (!approvedBy.trim()) {
      setErrorMsg('Please select who approved your overtime.');
      return;
    }
    if (!photoBase64) {
      setErrorMsg('Please snap a clock-in photo proof.');
      return;
    }

    await onClockIn({
      task_description: taskDescription.trim(),
      work_mode: workMode,
      approved_by: approvedBy.trim(),
      photo_base64: photoBase64,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex-1 flex flex-col justify-between w-full min-h-full text-slate-900"
    >
      <div className="flex flex-col gap-4 pb-4">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Start Overtime</h2>
              <p className="text-[11px] text-slate-500">Record overtime clock-in with photo proof</p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            Clock In
          </span>
        </div>

        {/* Staff Name badge (Employee ID hidden) */}
        <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200/60 text-xs">
          <span className="text-slate-500 font-medium">Logged in staff:</span>
          <span className="font-bold text-slate-800">{staffName}</span>
        </div>

        {/* Field 1: Overtime Doing What (Task Description) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-800">
            Overtime doing what <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={3}
            value={taskDescription}
            onChange={(e) => setTaskDescription(e.target.value)}
            placeholder="e.g. Stock replenishment, late deliveries, packing TikTok orders..."
            className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none transition-all"
            disabled={isLoading}
          />
        </div>

        {/* Field 2 & 3: Working Mode & Approved By Side-by-Side Dropdowns */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Working Mode Dropdown */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-800">
              Working Mode <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as 'alone' | 'team')}
                disabled={isLoading}
                className="w-full text-xs py-2.5 px-3 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all appearance-none cursor-pointer pr-7"
              >
                <option value="alone">Alone</option>
                <option value="team">With Team</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Approved By Dropdown */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-800">
              Approved By <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                disabled={isLoading}
                className="w-full text-xs py-2.5 px-3 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all appearance-none cursor-pointer pr-7"
              >
                <option value="">-- Select --</option>
                {admins.map((adm) => (
                  <option key={adm.email} value={adm.name}>
                    {adm.name}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Photo Clock In & Clock Out Side by Side (No 'Photo Proof' label) */}
        <div className="grid grid-cols-2 gap-2.5 mt-1">
          {/* Left: Clock In (Active) */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-bold text-slate-700">Clock In</span>
            <PhotoCaptureButton
              label="Snap Clock-In"
              sublabel="Tap to take photo"
              type="CLOCK IN"
              staffName={staffName}
              employeeId={employeeId}
              photoUrl={photoBase64}
              onPhotoCaptured={(url) => setPhotoBase64(url)}
              onClearPhoto={() => setPhotoBase64(null)}
              disabled={isLoading}
              compact
            />
          </div>

          {/* Right: Clock Out (Disabled, but displayed) */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-bold text-slate-400">Clock Out</span>
            <div className="w-full py-4 px-2 min-h-[140px] rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-2 cursor-not-allowed text-center opacity-60">
              <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <div className="text-center">
                <p className="text-xs font-bold text-slate-500">Clock Out</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Disabled (At Clock Out)</p>
              </div>
            </div>
          </div>
        </div>

        {/* Warning: Text Only, No Container */}
        <p className="text-[11px] font-medium text-amber-600 flex items-center gap-1.5 px-0.5 mt-1">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>
            <span className="font-bold text-amber-700">Warning:</span> Failed to clock out will be counted as 1 hour only.
          </span>
        </p>

        {/* Error message */}
        {errorMsg && (
          <div className="p-2.5 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Sticky Bottom Action Bar (Pinned to Screen Bottom with iOS Safe Area) */}
      <div className="sticky bottom-0 -mx-5 px-5 pt-3 pb-[max(24px,calc(16px+env(safe-area-inset-bottom,0px)))] bg-white border-t border-slate-200 mt-auto shrink-0 z-20 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <button
          type="submit"
          disabled={isLoading || !photoBase64 || !taskDescription.trim() || !approvedBy}
          className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all duration-200 shadow-md ${
            isLoading || !photoBase64 || !taskDescription.trim() || !approvedBy
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              : 'bg-blue-600 hover:bg-blue-700 text-white active:scale-98 cursor-pointer shadow-blue-600/25'
          }`}
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <CheckCircle className="w-4 h-4" />
              <span>Clock In Now</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
