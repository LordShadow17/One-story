import React from 'react';
import { Book, Loader2 } from 'lucide-react';
import { GameState } from '../types';

interface LibraryProps {
  archives: GameState['archives'];
}

export function Library({ archives }: LibraryProps) {
  return (
    <div className="bg-slate-900 sm:border border-slate-800 sm:rounded-xl overflow-hidden flex flex-col h-full shadow-xl">
      <div className="p-4 bg-slate-800/50 border-b border-slate-800 flex items-center gap-2">
        <Book size={18} className="text-emerald-400" />
        <h3 className="font-semibold text-slate-200">The Library</h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
        {archives.length === 0 ? (
          <div className="col-span-full text-center p-8 text-slate-500 text-sm">
            No completed chapters yet.
          </div>
        ) : (
          archives.map((chapter) => (
            <div key={chapter.chapter} className="group relative overflow-hidden rounded-xl border border-slate-700 hover:border-slate-500 transition-colors bg-slate-950 flex flex-col shadow-lg">
              <div className={`relative w-full aspect-[3/4] ${chapter.coverImage ? 'bg-black' : chapter.coverColor} flex items-center justify-center overflow-hidden border-b border-slate-800`}>
                {chapter.coverImage ? (
                  <img src={chapter.coverImage} alt={chapter.title || `Chapter ${chapter.chapter}`} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" referrerPolicy="no-referrer" />
                ) : (
                  <span className="font-serif text-white/90 font-medium text-2xl text-center px-4">
                    {chapter.title || `Chapter ${chapter.chapter}`}
                  </span>
                )}
                
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent opacity-80" />
                
                <div className="absolute bottom-3 left-4 right-4">
                  <h4 className="font-serif font-bold text-white leading-tight drop-shadow-md line-clamp-2">
                    {chapter.title || `Chapter ${chapter.chapter}`}
                  </h4>
                  <p className="text-xs font-mono text-white/70 tracking-wider uppercase mt-1">
                    Chapter {chapter.chapter}
                  </p>
                </div>
                
                {chapter.isLoading && (
                  <div className="absolute top-3 right-3 bg-black/60 p-1.5 rounded-full backdrop-blur-sm">
                    <Loader2 size={14} className="text-white animate-spin" />
                  </div>
                )}
              </div>
              <div className="p-4 bg-slate-900/50">
                <p className="text-sm text-slate-400 font-serif leading-relaxed line-clamp-4 group-hover:line-clamp-none transition-all">
                  {chapter.text}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
