
import React, { useState, useRef, useEffect } from 'react';
import { generateMeditationScript, speakMeditation } from '../services/geminiService';
import { MeditationSession } from '../types';
import { decode, decodeAudioData } from '../services/audioUtils';

const MeditationView: React.FC = () => {
  const [topic, setTopic] = useState('Inner Peace');
  const [loading, setLoading] = useState(false);
  const [loadingVoice, setLoadingVoice] = useState(false);
  const [session, setSession] = useState<MeditationSession | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [isSystemVoice, setIsSystemVoice] = useState(false);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const topics = [
    { name: 'Inner Peace', icon: '🕊️' },
    { name: 'Morning Focus', icon: '🎯' },
    { name: 'Gratitude', icon: '🙏' },
    { name: 'Confidence', icon: '🦁' },
    { name: 'Body Scan', icon: '✨' }
  ];

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      if (sourceNodeRef.current) sourceNodeRef.current.stop();
      if (audioContextRef.current) audioContextRef.current.close();
      window.speechSynthesis.cancel();
    };
  }, []);

  // Auto-play when buffer or system voice is ready
  useEffect(() => {
    if ((audioBuffer || isSystemVoice) && session && !isPlaying && offset === 0) {
      handleTogglePlay();
    }
  }, [audioBuffer, isSystemVoice]);

  const startMeditation = async (selectedTopic: string) => {
    setLoading(true);
    setLoadingVoice(false);
    setError(null);
    setSession(null);
    setAudioBuffer(null);
    setIsSystemVoice(false);
    setIsPlaying(false);
    setOffset(0);
    window.speechSynthesis.cancel();

    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch (e) { }
      sourceNodeRef.current = null;
    }

    try {
      const data = await generateMeditationScript(selectedTopic, 3);
      setSession(data);

      setLoadingVoice(true);
      const audioBase64 = await speakMeditation(data.script);
      setLoadingVoice(false);

      if (audioBase64) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const buffer = await decodeAudioData(decode(audioBase64), audioContextRef.current, 24000, 1);
        setAudioBuffer(buffer);
        setIsSystemVoice(false);
      } else {
        // Fallback to System Voice - MUCH BETTER SELECTION
        console.log("AuraMind: Using system voice fallback");
        setIsSystemVoice(true);

        // Let's find the most "peaceful" voice on this specific computer
        const voices = window.speechSynthesis.getVoices();
        // Priority: Natural/Premium voices, then female voices (often softer for meditation)
        const premiumVoice = voices.find(v => v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Aria') || v.name.includes('Google US English'));
        const femaleVoice = voices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('soft'));

        const utterance = new SpeechSynthesisUtterance(data.script);
        utterance.voice = premiumVoice || femaleVoice || voices[0];
        utterance.rate = 0.65; // Slow, deliberate pacing
        utterance.pitch = 0.85; // Lower, softer tone
        utterance.onend = () => setIsPlaying(false);
        utteranceRef.current = utterance;
      }
    } catch (err) {
      console.error("Failed to prepare meditation:", err);
      setError("The silence is deep today. Please try again in a moment.");
    } finally {
      setLoading(false);
      setLoadingVoice(false);
    }
  };

  const handleTogglePlay = () => {
    if (isSystemVoice) {
      if (isPlaying) {
        window.speechSynthesis.pause();
        setIsPlaying(false);
      } else {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        } else if (utteranceRef.current) {
          window.speechSynthesis.speak(utteranceRef.current);
        }
        setIsPlaying(true);
      }
      return;
    }

    if (!audioBuffer || !audioContextRef.current) return;
    const ctx = audioContextRef.current;

    if (isPlaying) {
      if (sourceNodeRef.current) {
        try { sourceNodeRef.current.stop(); } catch (e) { }
        sourceNodeRef.current = null;
      }
      const elapsed = ctx.currentTime - startTimeRef.current;
      setOffset(prev => prev + elapsed);
      setIsPlaying(false);
    } else {
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => {
        if (sourceNodeRef.current === source) {
          setIsPlaying(false);
          setOffset(0);
          sourceNodeRef.current = null;
        }
      };
      const startAt = offset % audioBuffer.duration;
      source.start(0, startAt);
      startTimeRef.current = ctx.currentTime;
      sourceNodeRef.current = source;
      setIsPlaying(true);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 flex flex-col items-center">
      <div className="text-center mb-12">
        <h2 className="serif text-5xl text-gray-800 mb-4 pt-6 italic uppercase tracking-tighter">Stillness</h2>
        <p className="text-gray-500 font-medium opacity-60 serif text-xl italic tracking-tight">Whisper into the void, and let it answer.</p>
      </div>

      {!session && !loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
          {topics.map((t) => (
            <button
              key={t.name}
              onClick={() => startMeditation(t.name)}
              className="glass p-10 rounded-[50px] flex flex-col items-center gap-4 text-gray-700 font-bold hover:bg-orange-50/50 hover:scale-[1.02] active:scale-95 transition-all border border-white/50 shadow-sm"
            >
              <span className="text-5xl mb-2">{t.icon}</span>
              <span className="text-xl tracking-tight serif italic">{t.name}</span>
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center gap-8 mt-24">
          <div className="relative">
            <div className="w-24 h-24 border-[1px] border-orange-200 border-t-orange-500 rounded-full animate-spin"></div>
            <div className="absolute inset-0 bg-orange-400/5 rounded-full animate-ping"></div>
          </div>
          <p className="text-gray-400 font-medium text-xl animate-pulse serif italic tracking-widest">Weaving the silence...</p>
        </div>
      )}

      {session && (
        <div className="glass w-full p-12 rounded-[60px] text-center shadow-2xl border border-white/60 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-orange-200 to-transparent opacity-50"></div>

          <h3 className="serif text-5xl mb-3 text-gray-850 italic">{session.title}</h3>
          <p className="text-orange-400 font-bold tracking-[0.4em] text-[10px] uppercase mb-12">{session.duration} of clarity</p>

          <div className="relative mb-14 flex justify-center">
            <div className={`absolute inset-0 bg-orange-200/20 rounded-full scale-[2] blur-3xl transition-all duration-[3000ms] ${isPlaying ? 'opacity-100' : 'opacity-0'}`}></div>
            <button
              onClick={handleTogglePlay}
              disabled={!audioBuffer && !isSystemVoice}
              className={`relative z-10 w-32 h-32 rounded-full flex items-center justify-center transition-all duration-700 ${isPlaying
                ? 'bg-white text-orange-400 border border-orange-100 shadow-inner'
                : 'bg-orange-400 text-white shadow-[0_20px_50px_rgba(251,146,60,0.3)] hover:scale-105 active:scale-95'
                } disabled:opacity-30 disabled:cursor-not-allowed`}
              aria-label={isPlaying ? "Pause meditation" : "Play meditation"}
            >
              <div className={`absolute inset-0 rounded-full border-2 border-orange-200/50 animate-ping opacity-20 ${isPlaying ? 'block' : 'hidden'}`}></div>
              {isPlaying ? (
                <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                </svg>
              ) : (
                <svg className="w-10 h-10 ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
          </div>

          {isSystemVoice && !audioBuffer && !loadingVoice && (
            <div className="mb-8 py-2 px-6 bg-white/40 backdrop-blur-md rounded-full inline-block text-[9px] text-orange-500 font-black uppercase tracking-[0.3em] border border-white/60">
              Guidance via System Voice
            </div>
          )}

          <div className="bg-white/30 backdrop-blur-sm p-10 rounded-[40px] text-left max-h-64 overflow-y-auto italic text-gray-700 border border-white/40 mb-10 leading-relaxed serif text-xl shadow-inner scrollbar-hide">
            {session.script}
          </div>

          <div className="text-[9px] text-gray-400 uppercase tracking-[0.5em] font-black mb-8 opacity-50">
            {loadingVoice ? "Summoning the guide..." : isPlaying ? "The music of silence" : (audioBuffer || isSystemVoice) ? "The threshold is open" : "Preparing the path..."}
          </div>

          <button
            onClick={() => {
              if (sourceNodeRef.current) try { sourceNodeRef.current.stop(); } catch (e) { }
              window.speechSynthesis.cancel();
              setSession(null);
            }}
            className="mt-4 px-6 py-2 rounded-full border border-gray-200 text-sm text-gray-500 hover:text-orange-500 hover:border-orange-200 transition-all font-medium"
          >
            Start a different session
          </button>
        </div>
      )}
    </div>
  );
};

export default MeditationView;
