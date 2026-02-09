
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { decode, decodeAudioData, encode } from '../services/audioUtils';

const CoachView: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState('Ready to talk');
  const [transcriptions, setTranscriptions] = useState<{ text: string; isUser: boolean }[]>([]);

  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<any>(null);

  // @ts-ignore - Vite env
  const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";

  const startSession = async () => {
    if (!API_KEY || API_KEY === "PLACEHOLDER_API_KEY") {
      setStatus('API Key missing');
      return;
    }

    try {
      setStatus('Connecting...');
      setIsActive(true);

      const ai = new GoogleGenAI({ apiKey: API_KEY });

      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.0-flash',
        callbacks: {
          onopen: () => {
            setStatus('Listening...');
            const source = audioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);

            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };

              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextRef.current!.destination);
          },
          onmessage: async (message) => {
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              setTranscriptions(prev => {
                const last = prev[prev.length - 1];
                if (last && !last.isUser) {
                  return [...prev.slice(0, -1), { text: last.text + text, isUser: false }];
                }
                return [...prev, { text, isUser: false }];
              });
            }

            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              setTranscriptions(prev => {
                const last = prev[prev.length - 1];
                if (last && last.isUser) {
                  return [...prev.slice(0, -1), { text: last.text + text, isUser: true }];
                }
                return [...prev, { text, isUser: true }];
              });
            }

            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              const ctx = outputAudioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error('Live Error', e);
            setStatus('Connection error');
            stopSession();
          },
          onclose: () => {
            console.log('Live Session Closed');
            stopSession();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: "You are a warm, supportive Morning Mindfulness Coach. Keep your responses short (under 2 sentences) and encouraging. Ask the user how they want to feel today or what their intention is.",
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error(err);
      setStatus('Failed to start');
      setIsActive(false);
    }
  };

  const stopSession = () => {
    setIsActive(false);
    setStatus('Ready to talk');
    if (sessionRef.current) {
      // Typically session closure is handled internally by the API
    }
    if (audioContextRef.current) audioContextRef.current.close();
    if (outputAudioContextRef.current) outputAudioContextRef.current.close();
  };

  return (
    <div className="flex flex-col h-full max-w-xl mx-auto p-6">
      <div className="text-center mb-8">
        <h2 className="serif text-3xl text-gray-800 mb-2">Morning Reflection</h2>
        <p className="text-gray-500">Share your intentions for the day with your guide.</p>
      </div>

      <div className="flex-1 glass rounded-3xl p-6 overflow-y-auto mb-6 flex flex-col gap-4 min-h-[300px]">
        {transcriptions.length === 0 && (
          <div className="flex-1 flex items-center justify-center text-gray-400 italic">
            Tap the button to start your guided morning check-in.
          </div>
        )}
        {transcriptions.map((t, i) => (
          <div key={i} className={`flex ${t.isUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] px-4 py-2 rounded-2xl ${t.isUser ? 'bg-orange-100 text-orange-800 rounded-tr-none' : 'bg-white text-gray-700 rounded-tl-none border border-gray-100'
              }`}>
              {t.text}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-4">
        <button
          onClick={isActive ? stopSession : startSession}
          className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-xl ${isActive ? 'bg-red-500 animate-pulse' : 'bg-orange-400 hover:bg-orange-500'
            }`}
        >
          {isActive ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
              <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
            </svg>
          )}
        </button>
        <span className="text-sm font-medium text-gray-500">{status}</span>
      </div>
    </div>
  );
};

export default CoachView;

