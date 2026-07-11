import React, { useState, useEffect, useRef } from 'react';
import { Send, SkipForward, Undo2, Quote } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GameState } from '../types';

interface StoryBoardProps {
  gameState: GameState;
  userId: string;
  onSendWord: (word: string) => void;
  onUseItem: (item: string, extraParams?: any) => void;
  error: string | null;
  event: string | null;
}

export function StoryBoard({ gameState, userId, onSendWord, onUseItem, error, event }: StoryBoardProps) {
  const [word, setWord] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const endOfStoryRef = useRef<HTMLDivElement>(null);

  const isMyTurn = gameState.lastAuthor !== userId;
  const userStats = gameState.leaderboard[userId];
  const items = userStats?.items;

  useEffect(() => {
    // Scroll to bottom of story when it changes
    endOfStoryRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameState.story]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (word.trim()) {
      onSendWord(word.trim());
      setWord('');
      inputRef.current?.focus();
    }
  };

  const handlePunctuation = (mark: string) => {
    onUseItem('punctuation', { mark });
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 sm:border-l sm:border-r border-slate-800 shadow-2xl relative">
      
      {/* Header */}
      <div className="p-4 sm:p-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-100 tracking-tight flex items-center gap-2">
            Chapter {gameState.chapterCount}
          </h2>
          <p className="text-sm text-slate-400 font-mono mt-1">
            {gameState.story.length} / 50 words
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
           <div className={`text-xs px-3 py-1.5 rounded-full border w-full sm:w-auto text-center font-medium ${isMyTurn ? 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.1)]' : 'border-amber-500/30 text-amber-400 bg-amber-500/10'}`}>
              {isMyTurn ? 'Your Turn' : 'Waiting for others...'}
           </div>
        </div>
      </div>

      {/* Story Area (The Live Book) */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-10 bg-slate-950/80 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 font-serif text-lg sm:text-2xl leading-relaxed text-slate-300 relative shadow-inner">
        <AnimatePresence>
          {event && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 bg-blue-900/90 text-blue-100 px-5 py-2.5 rounded-full text-sm font-medium z-20 backdrop-blur-md border border-blue-700/50 shadow-[0_4px_20px_rgba(29,78,216,0.3)] text-center whitespace-nowrap"
            >
              {event}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="max-w-3xl mx-auto">
          {gameState.story.length === 0 ? (
             <div className="flex items-center justify-center h-full pt-12">
               <span className="text-slate-600/70 italic text-xl">Once upon a time...</span>
             </div>
          ) : (
            <motion.div layout className="flex flex-wrap gap-x-2 sm:gap-x-3 gap-y-1 sm:gap-y-2">
              <AnimatePresence mode="popLayout">
                {gameState.story.map((w, idx) => {
                  const isFirst = idx === 0;
                  return (
                  <motion.span
                    key={`${idx}-${w}`}
                    initial={{ opacity: 0, scale: 0.9, y: 5 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={`${idx === gameState.story.length - 1 ? 'text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]' : 'text-slate-300'} ${isFirst ? 'first-letter:text-5xl sm:first-letter:text-6xl first-letter:font-bold first-letter:text-blue-400 first-letter:mr-1 first-letter:float-left first-letter:leading-[0.8]' : ''}`}
                  >
                    {w}
                  </motion.span>
                  );
                })}
              </AnimatePresence>
              <div ref={endOfStoryRef} />
            </motion.div>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 sm:p-6 border-t border-slate-800 bg-slate-900 shadow-[0_-10px_30px_rgba(0,0,0,0.3)] z-10">
        
        {/* Error Toast */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute bottom-[100%] mb-4 left-1/2 -translate-x-1/2 bg-red-950/90 text-red-200 px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 border border-red-800 shadow-xl whitespace-nowrap z-50"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Plot Twist Cards */}
        {items && (
          <div className="flex flex-wrap gap-2 mb-4 justify-center sm:justify-start">
            <button
              onClick={() => onUseItem('skip')}
              disabled={items.skip === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-950/60 text-indigo-300 text-xs font-medium border border-indigo-800/60 hover:bg-indigo-900/80 hover:border-indigo-600 transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
              title="Add a random ellipsis and pass the turn"
            >
              <SkipForward size={14} /> Skip ({items.skip})
            </button>
            <button
              onClick={() => onUseItem('reverse')}
              disabled={items.reverse === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/60 text-rose-300 text-xs font-medium border border-rose-800/60 hover:bg-rose-900/80 hover:border-rose-600 transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
              title="Allow the last person to type again"
            >
              <Undo2 size={14} /> Reverse ({items.reverse})
            </button>
            <div className="flex bg-slate-950 rounded-lg border border-slate-700/60 divide-x divide-slate-800 shadow-sm overflow-hidden">
              <span className="px-3 py-1.5 text-xs text-slate-400 font-medium flex items-center gap-1.5 bg-slate-900/50">
                <Quote size={14} /> ({items.punctuation})
              </span>
              {['.', '!', '?'].map(mark => (
                <button
                  key={mark}
                  onClick={() => handlePunctuation(mark)}
                  disabled={items.punctuation === 0 || gameState.story.length === 0}
                  className="px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors font-mono disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  {mark}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2 relative">
          <input
            ref={inputRef}
            type="text"
            value={word}
            onChange={(e) => {
              // Ensure no spaces
              const val = e.target.value;
              if (!val.includes(' ')) {
                setWord(val);
              }
            }}
            disabled={!isMyTurn}
            placeholder={isMyTurn ? "Type one word..." : "Waiting..."}
            className="flex-1 bg-slate-950 border border-slate-700/80 rounded-xl px-4 sm:px-5 py-3 sm:py-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-base sm:text-lg disabled:opacity-50 disabled:bg-slate-900/80 shadow-inner"
            autoFocus
          />
          <button
            type="submit"
            disabled={!word || !isMyTurn}
            className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-5 sm:px-6 flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_20px_rgba(37,99,235,0.5)] active:scale-95"
          >
            <Send size={20} className={word && isMyTurn ? "opacity-100" : "opacity-50"} />
          </button>
        </form>
      </div>
    </div>
  );
}
