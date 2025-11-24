import React, { useState, useEffect, useRef } from 'react';
import { SCENARIOS } from './constants';
import { Scenario } from './types';
import { ScenarioCard } from './components/ScenarioCard';
import { useLiveSession } from './hooks/useLiveSession';
import Visualizer from './components/Visualizer';
import { ControlBar } from './components/ControlBar';

export default function App() {
  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const apiKeyInputRef = useRef<HTMLInputElement>(null);

  const { 
    connect, 
    disconnect, 
    isConnected, 
    isError, 
    errorMessage, 
    volume 
  } = useLiveSession({
    onDisconnect: () => setActiveScenario(null)
  });

  const handleScenarioSelect = (scenario: Scenario) => {
    setActiveScenario(scenario);
    setHasInteracted(true);
    // Set 3 minute timer (180 seconds)
    setTimeLeft(180);
    connect(scenario);
  };

  const handleManualApiKey = () => {
    if (apiKeyInputRef.current && apiKeyInputRef.current.value) {
        // Set the key globally for the session
        (window as any).process.env.API_KEY = apiKeyInputRef.current.value.trim();
        if (activeScenario) {
            connect(activeScenario);
        }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
        handleManualApiKey();
    }
  };

  // Timer Logic
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (isConnected && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isConnected, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-50 selection:bg-orange-500/30">
        
        {/* Header */}
        <header className="px-6 py-6 border-b border-stone-800/50 flex items-center justify-between sticky top-0 bg-stone-950/90 backdrop-blur-md z-10">
            <div className="flex items-center gap-3">
                {/* Human/Conversation Logo */}
                <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-stone-950 shadow-lg shadow-orange-500/20">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                        <path fillRule="evenodd" d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 01-.814 1.686.75.75 0 00.44 1.223zM8.25 10.875a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25zM10.875 12a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0zm4.875-1.125a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25z" clipRule="evenodd" />
                    </svg>
                </div>
                <h1 className="text-xl font-bold tracking-tight text-stone-100">ManuelStackLive</h1>
            </div>
            {!activeScenario && (
                <div className="text-sm font-medium text-stone-500 hidden sm:block">
                    conversational_ai
                </div>
            )}
        </header>

        <main className="container mx-auto px-4 py-12">
            
            {/* Selection Screen */}
            {!activeScenario && (
                <div className="max-w-5xl mx-auto animation-fade-in">
                    <div className="text-center mb-16">
                        <h2 className="text-5xl font-bold mb-6 text-stone-100">
                            Find your voice.
                        </h2>
                        <p className="text-stone-400 text-xl max-w-2xl mx-auto leading-relaxed">
                            Connect with AI partners for natural, flowing conversations. 
                            No scripts, just real practice.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                        {SCENARIOS.map(scenario => (
                            <ScenarioCard 
                                key={scenario.id} 
                                scenario={scenario} 
                                onSelect={handleScenarioSelect} 
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Active Session Screen */}
            {activeScenario && (
                <div className="flex flex-col items-center justify-center min-h-[60vh] relative animation-scale-up">
                    
                    {isError ? (
                        <div className="text-center p-8 bg-red-500/10 border border-red-500/20 rounded-3xl max-w-md w-full shadow-2xl shadow-red-500/5 mx-4">
                            <div className="text-red-400 mb-4 text-3xl">⚠️</div>
                            <h3 className="text-stone-200 font-bold text-xl mb-2">Connection Error</h3>
                            <p className="text-stone-400 mb-6 leading-relaxed">
                                {errorMessage}
                            </p>
                            
                            {errorMessage.includes("API_KEY") ? (
                                <div className="text-stone-500 text-sm mb-6 bg-stone-900/50 p-4 rounded-xl text-left border border-stone-800">
                                    <p className="mb-3 font-bold text-stone-300">Enter API Key to Continue:</p>
                                    <input 
                                        ref={apiKeyInputRef}
                                        type="password" 
                                        placeholder="AIzaSy..." 
                                        onKeyDown={handleKeyDown}
                                        className="w-full bg-stone-950 border border-stone-700 rounded-lg px-3 py-2 text-stone-200 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 mb-3 font-mono text-sm"
                                    />
                                    <button 
                                        onClick={handleManualApiKey}
                                        className="w-full bg-orange-600 hover:bg-orange-500 text-white font-medium py-2 rounded-lg transition-colors shadow-lg shadow-orange-500/20"
                                    >
                                        Save & Retry
                                    </button>
                                    <p className="mt-3 text-xs text-stone-600">
                                        Key is stored temporarily in memory only.
                                    </p>
                                </div>
                            ) : (
                                <p className="text-stone-500 text-sm mb-6">
                                    Please ensure you have allowed microphone access in your browser settings.
                                </p>
                            )}
                            
                            <button 
                                onClick={() => setActiveScenario(null)}
                                className="px-6 py-3 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl transition-colors font-medium border border-stone-700"
                            >
                                Return to Menu
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Mission HUD */}
                            <div className="w-full max-w-lg mb-8">
                                <div className="bg-stone-900/50 border border-stone-800 rounded-2xl p-4 backdrop-blur-sm flex flex-col items-center text-center">
                                    <span className="text-orange-500 text-xs font-bold uppercase tracking-widest mb-1">Mission Objective</span>
                                    <p className="text-stone-200 font-medium text-lg leading-snug">{activeScenario.goal}</p>
                                    
                                    {/* Timer */}
                                    <div className={`mt-4 text-2xl font-mono font-bold tracking-wider ${timeLeft < 30 ? 'text-red-500 animate-pulse' : 'text-stone-400'}`}>
                                        {formatTime(timeLeft)}
                                    </div>
                                    
                                    {timeLeft === 0 && isConnected && (
                                        <div className="mt-2 text-red-400 text-sm font-bold uppercase">Time's Up - Wrap it up!</div>
                                    )}
                                </div>
                            </div>

                            {/* Visualizer Container */}
                            <div className="relative w-72 h-72 md:w-80 md:h-80 flex items-center justify-center mb-8">
                                {!isConnected && (
                                    <div className="absolute inset-0 flex items-center justify-center z-20">
                                        <div className="animate-pulse text-orange-400 font-medium tracking-wide uppercase text-sm bg-stone-900/50 px-4 py-2 rounded-full border border-orange-500/20">
                                            Connecting...
                                        </div>
                                    </div>
                                )}
                                
                                <Visualizer 
                                    volume={volume} 
                                    active={isConnected} 
                                    accentColor="#f97316" // orange-500
                                />
                            </div>

                            {/* Status Text */}
                            <div className="text-center space-y-3 mb-24">
                                <h2 className="text-2xl font-bold text-stone-100">
                                    {activeScenario.title}
                                </h2>
                                <p className="text-stone-500 text-base">
                                    Conversation in <span className="text-orange-400 font-medium">{activeScenario.language}</span>
                                </p>
                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900 border border-stone-800 text-xs text-stone-400 mt-4 shadow-sm">
                                    <div className={`w-2 h-2 rounded-full transition-all duration-500 ${isConnected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-stone-600'}`}></div>
                                    {isConnected ? 'Connected' : 'Waiting...'}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </main>

        {/* Floating Controls */}
        {activeScenario && !isError && (
            <ControlBar 
                isConnected={isConnected} 
                onDisconnect={disconnect}
                scenarioTitle={activeScenario.title}
            />
        )}
        
        {/* Footer */}
        <footer className="py-8 text-center text-stone-600 text-sm flex flex-col items-center gap-2">
            <span>ManuelStackLive</span>
            <a href="mailto:emmanueloni211@gmail.com" className="hover:text-orange-500 transition-colors">
                emmanueloni211@gmail.com
            </a>
        </footer>

    </div>
  );
}