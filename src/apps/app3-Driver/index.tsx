import React from 'react';
import { Header } from '../../core/ui/Header';
import { Truck } from 'lucide-react';

export const App3Driver: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="flex flex-col h-full w-full bg-[#F8FAFC]">
      <Header title="iB - Driver App" showBack onBack={onBack} />
      <main className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mb-4 text-[#3B82F6]">
          <Truck className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-1">Driver Module</h2>
        <p className="text-xs text-slate-500 max-w-xs">
          GPS delivery routing, order loading, proof of delivery, and slide-to-deliver.
        </p>
      </main>
    </div>
  );
};
