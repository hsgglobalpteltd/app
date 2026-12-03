import React, { useState } from 'react';
import { Header } from '../../core/ui/Header';
import { PackageCheck, Send, AlertCircle } from 'lucide-react';

export const App5Tiktok: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'packing' | 'fulfillment' | 'pending'>('packing');

  return (
    <div className="flex flex-col h-full w-full bg-[#F8FAFC]">
      <Header title="iB - TikTok Fulfillment Hub" showBack onBack={onBack} />

      {/* Segmented Tab Control */}
      <div className="p-3 bg-white border-b border-slate-200">
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('packing')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'packing'
                ? 'bg-pink-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5" />
            <span>Packing</span>
          </button>
          <button
            onClick={() => setActiveTab('fulfillment')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'fulfillment'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Handoff</span>
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'pending'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Pending</span>
          </button>
        </div>
      </div>

      <main className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-pink-50 flex items-center justify-center mb-4 text-[#EC4899]">
          <svg className="w-8 h-8 fill-[#EC4899]" viewBox="0 0 24 24">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.88 2.89 2.89 0 0 1-2.89-2.88 2.89 2.89 0 0 1 2.89-2.88c.32 0 .62.06.9.15V9.42a6.32 6.32 0 0 0-.9-.07A6.33 6.33 0 0 0 3 15.68 6.33 6.33 0 0 0 9.34 22a6.33 6.33 0 0 0 6.33-6.32V8.65a8.21 8.21 0 0 0 3.92 1.35V6.69z"/>
          </svg>
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-1">
          TikTok Hub — {activeTab === 'packing' ? 'Packing Proof' : activeTab === 'fulfillment' ? 'Dispatch Handoff' : 'Pending Exceptions'}
        </h2>
        <p className="text-xs text-slate-500 max-w-xs">
          {activeTab === 'packing' && 'Scan, verify, and capture packing proof photos for TikTok Shop orders.'}
          {activeTab === 'fulfillment' && 'Carrier handoff scanning and driver dispatch proof.'}
          {activeTab === 'pending' && 'Handle missing orders, delayed packages, and inventory exceptions.'}
        </p>
      </main>
    </div>
  );
};
