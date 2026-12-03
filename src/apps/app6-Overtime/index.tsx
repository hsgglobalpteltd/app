import React, { useState, useEffect, useCallback } from 'react';
import { Header } from '../../core/ui/Header';
import { useAuth } from '../../core/context/AuthContext';
import { useToast } from '../../core/ui/Toast';
import { CheckCircle2, Clock, History } from 'lucide-react';
import {
  fetchAdmins,
  fetchActiveSession,
  clockIn,
  clockOut,
  fetchHistory,
  type AdminUser,
  type OvertimeRecord,
} from './api';
import { ClockInCard } from './components/ClockInCard';
import { ActiveSessionCard } from './components/ActiveSessionCard';
import { AutoClosedNoticeBanner } from './components/AutoClosedNoticeBanner';
import { HistoryList } from './components/HistoryList';

interface App6OvertimeProps {
  onBack: () => void;
}

export const App6Overtime: React.FC<App6OvertimeProps> = ({ onBack }) => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current');
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [activeSession, setActiveSession] = useState<OvertimeRecord | null>(null);
  const [autoClosedNotice, setAutoClosedNotice] = useState<string | null>(null);
  const [history, setHistory] = useState<OvertimeRecord[]>([]);

  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [justCompletedRecord, setJustCompletedRecord] = useState<OvertimeRecord | null>(null);

  const staffName = currentUser?.name || 'Staff Member';
  const employeeId = currentUser?.id || 'EMP-UNKNOWN';

  // Load initial data
  const loadData = useCallback(async () => {
    if (!employeeId) return;
    setIsLoadingSession(true);
    try {
      const [adminsData, activeData, historyData] = await Promise.all([
        fetchAdmins(),
        fetchActiveSession(employeeId),
        fetchHistory(employeeId),
      ]);

      setAdmins(adminsData);
      setActiveSession(activeData.active);
      setHistory(historyData);

      if (activeData.auto_closed_notice) {
        setAutoClosedNotice(activeData.auto_closed_notice);
      }
    } catch (err) {
      console.error('Failed to load overtime data:', err);
      showToast('Failed to load overtime details', 'error');
    } finally {
      setIsLoadingSession(false);
    }
  }, [employeeId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Clock In
  const handleClockIn = async (formData: {
    task_description: string;
    work_mode: 'alone' | 'team';
    approved_by: string;
    photo_base64: string;
  }) => {
    setIsSubmitting(true);
    try {
      const res = await clockIn({
        employee_id: employeeId,
        ...formData,
      });

      if (!res.success || !res.record) {
        showToast(res.error || 'Failed to clock in', 'error');
        return;
      }

      setActiveSession(res.record);
      setAutoClosedNotice(null);
      setJustCompletedRecord(null);
      showToast('Overtime Clock-In recorded successfully!', 'success');
      // Refresh history in background
      fetchHistory(employeeId).then(setHistory);
    } catch (err: any) {
      showToast(err.message || 'Error recording clock-in', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Clock Out
  const handleConfirmClockOut = async (photoBase64: string) => {
    if (!activeSession) return;
    setIsSubmitting(true);
    try {
      const res = await clockOut({
        id: activeSession.id,
        photo_base64: photoBase64,
      });

      if (!res.success || !res.record) {
        showToast(res.error || 'Failed to clock out', 'error');
        return;
      }

      const completed = res.record;
      setActiveSession(null);
      setJustCompletedRecord(completed);
      showToast('Overtime Clock-Out recorded successfully!', 'success');

      // Refresh history
      fetchHistory(employeeId).then(setHistory);
    } catch (err: any) {
      showToast(err.message || 'Error recording clock-out', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-white select-none">
      <Header title="iB - Overtime" showBack onBack={onBack} onRefresh={loadData} />

      {/* Subheader Navigation Tabs (Clock | History) */}
      <div className="w-full bg-white border-b border-slate-200 px-5 py-2.5 sticky top-[44px] z-40 shrink-0">
        <div className="max-w-[480px] mx-auto grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('current')}
            className={`py-1.5 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'current'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Clock</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-1.5 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>
        </div>
      </div>

      <main className="flex-1 flex flex-col px-5 pt-3.5 pb-0 w-full max-w-[480px] mx-auto overflow-y-auto min-h-0">
        {/* Auto Closed Notice Banner (Forgot Clock Out > 8 hours policy) */}
        {autoClosedNotice && (
          <AutoClosedNoticeBanner
            message={autoClosedNotice}
            onDismiss={() => setAutoClosedNotice(null)}
          />
        )}

        {/* Tab 1: Current Clock In / Active OT */}
        {activeTab === 'current' && (
          <>
            {isLoadingSession ? (
              <div className="w-full py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
                <div className="w-8 h-8 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
                <span className="text-xs font-semibold">Checking overtime session...</span>
              </div>
            ) : justCompletedRecord ? (
              /* Completion Success Summary */
              <div className="flex-1 flex flex-col justify-between w-full min-h-full py-4 text-center animate-in zoom-in-95 duration-200">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-xs">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Overtime Recorded!</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Your overtime hours have been logged and verified.
                    </p>
                  </div>

                  <div className="w-full bg-slate-50 rounded-xl p-3.5 border border-slate-200/70 flex flex-col gap-2 text-xs text-left">
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Task:</span>
                      <span className="font-bold text-slate-900 truncate max-w-[200px]">
                        {justCompletedRecord.task_description}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Total Duration:</span>
                      <span className="font-extrabold text-emerald-600 text-sm">
                        {justCompletedRecord.session_data?.total_minutes || 0} minutes
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Approved By:</span>
                      <span className="font-bold text-slate-900">
                        {justCompletedRecord.approved_by}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sticky Bottom Action Bar with iOS Safe Area */}
                <div className="sticky bottom-0 -mx-5 px-5 pt-3 pb-[max(24px,calc(16px+env(safe-area-inset-bottom,0px)))] bg-white border-t border-slate-200 mt-auto shrink-0 z-20 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] w-full">
                  <button
                    onClick={() => setJustCompletedRecord(null)}
                    className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-98 cursor-pointer shadow-blue-600/25"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : activeSession ? (
              /* Active In-Progress Overtime Card */
              <ActiveSessionCard
                session={activeSession}
                staffName={staffName}
                employeeId={employeeId}
                onClockOut={handleConfirmClockOut}
                isLoading={isSubmitting}
              />
            ) : (
              /* Clock In Form Card */
              <ClockInCard
                staffName={staffName}
                employeeId={employeeId}
                admins={admins}
                onClockIn={handleClockIn}
                isLoading={isSubmitting}
              />
            )}
          </>
        )}

        {/* Tab 2: Overtime History List */}
        {activeTab === 'history' && (
          <HistoryList
            history={history}
            isLoading={isLoadingSession}
            onRefresh={() => {
              setIsLoadingSession(true);
              fetchHistory(employeeId).then((data) => {
                setHistory(data);
                setIsLoadingSession(false);
              });
            }}
          />
        )}
      </main>
    </div>
  );
};
