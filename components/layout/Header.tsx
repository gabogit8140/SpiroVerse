
import React from 'react';
import { Play, Pause, RotateCcw, Menu, X } from 'lucide-react';
import { AppIcon } from '../icons/AppIcon';

interface HeaderProps {
    isSidebarOpen: boolean;
    isPlaying: boolean;
    onToggleSidebar: () => void;
    onTogglePause: () => void;
    onPlay: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
    isSidebarOpen, 
    isPlaying,
    onToggleSidebar, 
    onTogglePause,
    onPlay 
}) => {
    return (
        <header className="md:hidden flex items-center justify-between px-3 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] bg-slate-900 border-b border-slate-800 shrink-0 z-30">
            <div className="flex items-center gap-2.5 min-w-0">
                <AppIcon className="w-7 h-7 shrink-0" />
                <h1 className="text-base font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-400 truncate">
                    SpiroVerse
                </h1>
            </div>
            <div className="flex gap-2 items-center shrink-0">
                <button
                    type="button"
                    onClick={onTogglePause}
                    className={`p-2 rounded-lg bg-slate-800/80 ${isPlaying ? "text-amber-400" : "text-emerald-400"}`}
                    title={isPlaying ? "Pause" : "Resume"}
                    aria-label={isPlaying ? "Pause" : "Resume"}
                >
                    {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                </button>
                <button
                    type="button"
                    onClick={onPlay}
                    className="p-2 rounded-lg bg-slate-800/80 text-slate-300"
                    title="Restart Pattern"
                    aria-label="Restart Pattern"
                >
                    <RotateCcw size={18} />
                </button>
                <button
                    type="button"
                    onClick={onToggleSidebar}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        isSidebarOpen
                            ? "bg-slate-700 text-white"
                            : "bg-indigo-600 text-white"
                    }`}
                    aria-label={isSidebarOpen ? "Close Menu" : "Open Menu"}
                >
                    {isSidebarOpen ? <X size={18} /> : <Menu size={18} />}
                    <span>{isSidebarOpen ? "Close" : "Menu"}</span>
                </button>
            </div>
        </header>
    );
};
