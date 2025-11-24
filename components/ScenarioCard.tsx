import React from 'react';
import { Scenario } from '../types';

interface ScenarioCardProps {
  scenario: Scenario;
  onSelect: (scenario: Scenario) => void;
}

export const ScenarioCard: React.FC<ScenarioCardProps> = ({ scenario, onSelect }) => {
  return (
    <div 
        onClick={() => onSelect(scenario)}
        className="group relative bg-stone-900 rounded-3xl p-8 cursor-pointer border border-stone-800 hover:border-orange-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-orange-500/5 hover:-translate-y-1"
    >
        <div className="absolute top-6 right-6 text-4xl grayscale group-hover:grayscale-0 transition-all duration-300 opacity-80">
            {scenario.emoji}
        </div>
        
        <div className="mb-5">
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold tracking-wide mb-3 uppercase
                ${scenario.difficulty === 'Beginner' ? 'bg-emerald-500/10 text-emerald-500' : ''}
                ${scenario.difficulty === 'Intermediate' ? 'bg-amber-500/10 text-amber-500' : ''}
                ${scenario.difficulty === 'Advanced' ? 'bg-rose-500/10 text-rose-500' : ''}
            `}>
                {scenario.difficulty}
            </span>
            <h3 className="text-2xl font-bold text-stone-100 mb-2">{scenario.title}</h3>
            <p className="text-stone-500 text-sm font-medium uppercase tracking-wider">{scenario.language}</p>
        </div>

        <p className="text-stone-400 text-base leading-relaxed mb-6 border-l-2 border-stone-800 pl-4 group-hover:border-orange-500/30 transition-colors">
            {scenario.description}
        </p>

        <div className="flex items-center text-orange-500 font-bold group-hover:text-orange-400 transition-colors">
            Start Conversation
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
        </div>
    </div>
  );
};