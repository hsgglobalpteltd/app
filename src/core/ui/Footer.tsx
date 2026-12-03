import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface FooterProps {
  showWelcome?: boolean;
  showLogout?: boolean;
}

export const Footer: React.FC<FooterProps> = ({
  showWelcome = true,
  showLogout = true
}) => {
  const { currentUser, logout } = useAuth();

  return (
    <footer className="pt-4 pb-[max(32px,calc(16px+env(safe-area-inset-bottom,0px)))] px-4 text-center mt-auto border-t border-slate-200/50 bg-[#F8FAFC]">
      {showWelcome && currentUser && (
        <div className="text-[11.5px] font-medium text-slate-500 mb-2 tracking-wide">
          Welcome, <span className="font-bold text-slate-800">{currentUser.name || 'User'}</span>
        </div>
      )}

      {showLogout && currentUser && (
        <button
          onClick={logout}
          className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3.5 rounded-lg border border-slate-200 bg-white text-red-500 text-[11px] font-bold cursor-pointer mb-3 shadow-xs active:bg-red-50 active:border-red-200 active:scale-95 transition-all"
        >
          <LogOut className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Logout</span>
        </button>
      )}

      <div className="text-[9.5px] font-medium text-slate-500 leading-normal tracking-wider">
        HSG Global Apps
        <span className="block font-medium text-[8.5px] tracking-wider mt-1 text-slate-700">
          Copyright &copy; 2026 HSG Global. All rights reserved.
        </span>
        <span className="text-[10px] opacity-50 mt-1 block font-mono">
          v1.3.2
        </span>
      </div>
    </footer>
  );
};
