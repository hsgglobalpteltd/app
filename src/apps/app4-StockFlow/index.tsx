import React from 'react';
import { Header } from '../../core/ui/Header';
import { Boxes } from 'lucide-react';

export const App4StockFlow: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="flex flex-col h-full w-full bg-[#F8FAFC]">
      <Header title="iB - Stock Flow App" showBack onBack={onBack} />
      <main className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-4 text-[#0B57D0]">
          <Boxes className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-1">Stock Flow Module</h2>
        <p className="text-xs text-slate-500 max-w-xs">
          Warehouse inbound receipts, outbound transfers, and inventory movements.
        </p>
      </main>
    </div>
  );
};
