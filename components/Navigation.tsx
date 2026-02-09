
import React from 'react';
import { AppView } from '../types';

interface NavigationProps {
  currentView: AppView;
  setView: (view: AppView) => void;
}

const Navigation: React.FC<NavigationProps> = ({ currentView, setView }) => {
  const navItems = [
    { id: AppView.HOME, label: 'Today', icon: '☀️' },
    { id: AppView.AFFIRMATIONS, label: 'Mind', icon: '✨' },
    { id: AppView.MEDITATION, label: 'Stillness', icon: '🧘' },
    { id: AppView.COACH, label: 'Guide', icon: '🎙️' },
  ];

  return (
    <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 glass px-8 py-5 flex justify-center items-center rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.1)] z-50 gap-8 border border-white/60">
      {navItems.map((item) => {
        const isActive = currentView === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`flex flex-col items-center gap-1.5 transition-all relative ${isActive ? 'text-orange-500 scale-110' : 'text-gray-400 hover:text-gray-600'
              }`}
          >
            <span className="text-2xl filter drop-shadow-sm">{item.icon}</span>
            <span className={`text-[9px] uppercase tracking-[0.15em] font-black transition-all ${isActive ? 'opacity-100' : 'opacity-60'}`}>
              {item.label}
            </span>
            {isActive && (
              <div className="absolute -bottom-2 w-1 h-1 bg-orange-400 rounded-full"></div>
            )}
          </button>
        );
      })}
    </nav>
  );
};


export default Navigation;
