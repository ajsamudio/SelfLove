
import React, { useState, useEffect } from 'react';
import { AppView, Affirmation } from './types';
import { getAffirmations } from './services/geminiService';
import Navigation from './components/Navigation';
import AffirmationCard from './components/AffirmationCard';
import MeditationView from './components/MeditationView';
import CoachView from './components/CoachView';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.HOME);
  const [affirmations, setAffirmations] = useState<Affirmation[]>([]);
  const [loading, setLoading] = useState(false);
  const [focus, setFocus] = useState('Self-Love');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const data = await getAffirmations(focus);
      setAffirmations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const renderHome = () => {
    const today = new Date();
    const hour = today.getHours();
    let greeting = "Good morning";
    if (hour >= 12 && hour < 17) greeting = "Good afternoon";
    else if (hour >= 17) greeting = "Good evening";

    const formattedDate = today.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });

    const currentTheme = affirmations.length > 0 ? affirmations[0].theme : focus;

    return (
      <div className="flex flex-col gap-10 pb-24">
        <header className="text-center pt-12">
          <h1 className="serif text-5xl md:text-7xl text-gray-800 mb-2">{greeting}</h1>
          <div className="text-orange-400 font-bold uppercase tracking-[0.3em] text-[11px] mb-4">
            {formattedDate}
          </div>
          <p className="text-gray-500 font-medium italic opacity-70 serif text-lg tracking-tight">The world wakes with you. Breathe into the space you've created.</p>
        </header>

        <section className="px-2">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-xs font-black uppercase tracking-widest text-gray-400">Daily Affirmations</h2>
            <button
              onClick={fetchInitialData}
              className="text-xs text-orange-400 font-bold hover:underline"
            >
              Refresh
            </button>
          </div>

          <div className="text-[10px] font-bold text-orange-300 uppercase tracking-[0.2em] mb-6">
            Current Focus: {currentTheme}
          </div>

          {loading ? (
            <div className="h-64 glass rounded-[40px] animate-pulse flex items-center justify-center text-gray-400 border border-white/50">
              Drawing inspiration...
            </div>
          ) : (
            <div className="flex flex-col gap-8">
              {affirmations.slice(0, 3).map((aff, i) => (
                <AffirmationCard key={i} affirmation={aff} />
              ))}
            </div>
          )}
        </section>

        <section className="glass p-10 rounded-[50px] sunrise-gradient text-white shadow-2xl relative overflow-hidden group">
          <div className="relative z-10">
            <h3 className="serif text-4xl mb-3">Begin Your Journey</h3>
            <p className="mb-8 opacity-95 font-medium text-xl leading-relaxed serif italic">
              Step into the stillness. <br />
              A sanctuary for your thoughts to settle and bloom.
            </p>
            <button
              onClick={() => setView(AppView.MEDITATION)}
              className="bg-white/90 backdrop-blur-sm text-orange-500 px-10 py-5 rounded-full font-bold shadow-xl hover:bg-white hover:scale-105 active:scale-95 transition-all"
            >
              Start Guided Meditation
            </button>
          </div>
          <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700"></div>
        </section>
      </div>
    );
  };

  return (
    <div className="min-h-screen pb-20 md:pb-0 md:pt-24 bg-transparent text-gray-900 selection:bg-orange-100">
      <div className="max-w-3xl mx-auto px-6">
        {view === AppView.HOME && renderHome()}
        {view === AppView.AFFIRMATIONS && (
          <div className="flex flex-col gap-8 pt-12 pb-24">
            <div className="mb-8 text-center md:text-left">
              <h2 className="serif text-5xl mb-2">Morning Words</h2>
              <div className="text-orange-400 font-bold uppercase tracking-[0.2em] text-[11px]">
                Theme: {affirmations.length > 0 ? affirmations[0].theme : focus}
              </div>
            </div>
            {affirmations.map((aff, i) => (
              <AffirmationCard key={i} affirmation={aff} />
            ))}
          </div>
        )}
        {view === AppView.MEDITATION && <MeditationView />}
        {view === AppView.COACH && <CoachView />}
      </div>

      <Navigation currentView={view} setView={setView} />
    </div>
  );
};

export default App;
