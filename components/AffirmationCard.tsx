
import React from 'react';
import { Affirmation } from '../types';

interface AffirmationCardProps {
  affirmation: Affirmation;
}

const AffirmationCard: React.FC<AffirmationCardProps> = ({ affirmation }) => {
  return (
    <div className="glass p-12 rounded-[50px] flex flex-col items-center text-center shadow-md transform transition-all duration-700 hover:shadow-2xl hover:-translate-y-2 cursor-default border border-white/60 relative overflow-hidden group">
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-orange-200 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>

      {affirmation.theme && (
        <span className="text-[9px] uppercase tracking-[0.5em] text-orange-400 font-black mb-10 opacity-40 group-hover:opacity-80 transition-opacity">
          {affirmation.theme}
        </span>
      )}

      <p className="serif text-3xl md:text-5xl text-gray-800 leading-[1.3] italic font-medium tracking-tight">
        "{affirmation.text}"
      </p>

      <div className="mt-12 flex gap-4 opacity-20 group-hover:opacity-60 transition-opacity duration-1000">
        <div className="w-1 h-1 rounded-full bg-orange-400"></div>
        <div className="w-1 h-1 rounded-full bg-orange-400 scale-150"></div>
        <div className="w-1 h-1 rounded-full bg-orange-400"></div>
      </div>
    </div>
  );
};


export default AffirmationCard;
