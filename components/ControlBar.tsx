import React from 'react';

interface ControlBarProps {
  isConnected: boolean;
  onDisconnect: () => void;
  scenarioTitle: string;
}

export const ControlBar: React.FC<ControlBarProps> = ({ isConnected, onDisconnect, scenarioTitle }) => {
  return (
    <div className="fixed bottom-8 left-0 right-0 flex justify-center items-end pointer-events-none z-50">
        <div className="pointer-events-auto bg-stone-900/90 backdrop-blur-xl border border-stone-800 rounded-full pl-6 pr-2 py-2 flex items-center gap-6 shadow-2xl shadow-black/40">
            
            <div className="flex flex-col min-w-[120px]">
                <span className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">Active</span>
                <span className="text-stone-200 font-semibold text-sm truncate max-w-[150px]">{scenarioTitle}</span>
            </div>

            <button 
                onClick={onDisconnect}
                className="bg-red-500/90 hover:bg-red-600 text-white rounded-full p-3 transition-all hover:scale-105 active:scale-95 focus:outline-none shadow-lg shadow-red-500/20"
                aria-label="End Call"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                </svg>
            </button>
        </div>
    </div>
  );
};