import React from 'react';
import { Header } from '../../core/ui/Header';
import { ShoppingBag } from 'lucide-react';

export const App1Merch: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="flex flex-col h-full w-full bg-[#F8FAFC]">
      <Header title="iB - Merchandiser App" showBack onBack={onBack} />
      <main className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-cyan-50 flex items-center justify-center mb-4 text-[#06B6D4]">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-1">Merchandiser Module</h2>
        <p className="text-xs text-slate-500 max-w-xs">
          Store audits, display photos, and shelf stock checks module.
        </p>
      </main>
    </div>
  );
};
