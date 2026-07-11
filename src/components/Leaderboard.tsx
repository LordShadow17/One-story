import React from 'react';
import { Trophy, BookOpen, Crown } from 'lucide-react';
import { GameState } from '../types';

interface LeaderboardProps {
  gameState: GameState;
  currentUserId: string;
}

export function Leaderboard({ gameState, currentUserId }: LeaderboardProps) {
  const users = Object.entries(gameState.leaderboard).map(([id, stats]) => ({
    id,
    ...stats
  }));

  // Sort by words contributed
  const sortedUsers = [...users].sort((a, b) => b.wordsContributed - a.wordsContributed);

  return (
    <div className="bg-slate-900 sm:border border-slate-800 sm:rounded-xl overflow-hidden flex flex-col h-full shadow-xl">
      <div className="p-4 bg-slate-800/50 border-b border-slate-800 flex items-center gap-2">
        <Trophy size={18} className="text-amber-400" />
        <h3 className="font-semibold text-slate-200">Top Authors</h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {sortedUsers.length === 0 ? (
          <div className="text-center p-4 text-slate-500 text-sm">
            No authors yet.
          </div>
        ) : (
          sortedUsers.map((user, idx) => (
            <div 
              key={user.id} 
              className={`p-3 rounded-lg border ${user.id === currentUserId ? 'bg-blue-900/20 border-blue-800/50' : 'bg-slate-800/20 border-transparent'} flex flex-col gap-2`}
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  {idx === 0 && <Crown size={14} className="text-amber-400" />}
                  <span className={`font-medium ${user.id === currentUserId ? 'text-blue-300' : 'text-slate-300'}`}>
                    {user.username}
                  </span>
                </div>
                <span className="text-xs font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
                  {user.wordsContributed} words
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                <div className="flex items-center justify-between bg-slate-950/50 px-2 py-1 rounded">
                  <span>Enders</span>
                  <span className="text-slate-300">{user.sentenceEnders}</span>
                </div>
                <div className="flex items-center justify-between bg-slate-950/50 px-2 py-1 rounded">
                  <span>Vocab</span>
                  <span className="text-slate-300">{user.vocabularyScore}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
