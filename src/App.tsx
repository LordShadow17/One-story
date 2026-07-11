/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { StoryBoard } from './components/StoryBoard';
import { Leaderboard } from './components/Leaderboard';
import { Library } from './components/Library';
import { useGameWebSocket } from './hooks/useGameWebSocket';
import { BookOpen, Trophy, PenTool, Library as LibraryIcon } from 'lucide-react';

export default function App() {
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'story' | 'leaderboard' | 'library'>('story');

  const { gameState, sendWord, useItem, error, event } = useGameWebSocket(userId, username);

  useEffect(() => {
    const storedId = localStorage.getItem('ows_userid');
    const storedName = localStorage.getItem('ows_username');
    if (storedId && storedName) {
      setUserId(storedId);
      setUsername(storedName);
    }
  }, []);

  const handleJoin = (name: string) => {
    let id = localStorage.getItem('ows_userid');
    if (!id) {
      id = Math.random().toString(36).substring(2, 9);
      localStorage.setItem('ows_userid', id);
    }
    localStorage.setItem('ows_username', name);
    setUserId(id);
    setUsername(name);
  };

  if (!userId || !username) {
    return <Login onJoin={handleJoin} />;
  }

  if (!gameState) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 gap-3">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        Connecting to the library...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans">
      <header className="px-4 sm:px-6 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-900/50 rounded flex items-center justify-center text-blue-400">
            <BookOpen size={18} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">One-Word Story</h1>
        </div>
        
        <div className="text-sm font-medium text-slate-400 bg-slate-900 px-3 py-1.5 rounded-full border border-slate-800">
          {username}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-0 sm:p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-0 sm:gap-6 h-[calc(100svh-73px-60px)] sm:h-[calc(100svh-73px)] pb-[60px] sm:pb-0">
        
        {/* Left Sidebar: Leaderboard */}
        <div className={`${activeTab === 'leaderboard' ? 'block' : 'hidden'} sm:block lg:col-span-3 h-full overflow-hidden`}>
          <div className="h-full sm:h-auto sm:max-h-full">
            <Leaderboard gameState={gameState} currentUserId={userId} />
          </div>
        </div>

        {/* Center: Story Board */}
        <div className={`${activeTab === 'story' ? 'block' : 'hidden'} sm:block col-span-1 lg:col-span-6 h-full sm:rounded-xl overflow-hidden sm:ring-1 ring-slate-800`}>
          <StoryBoard 
            gameState={gameState} 
            userId={userId} 
            onSendWord={sendWord}
            onUseItem={useItem}
            error={error}
            event={event}
          />
        </div>

        {/* Right Sidebar: Library */}
        <div className={`${activeTab === 'library' ? 'block' : 'hidden'} sm:block lg:col-span-3 h-full overflow-hidden`}>
          <div className="h-full sm:h-auto sm:max-h-full">
            <Library archives={gameState.archives} />
          </div>
        </div>

      </main>

      {/* Mobile Bottom Navigation */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 h-[calc(60px+env(safe-area-inset-bottom))] bg-slate-950 border-t border-slate-800 flex items-center justify-around z-30 pb-[env(safe-area-inset-bottom)]">
         <button onClick={() => setActiveTab('leaderboard')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'leaderboard' ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'}`}>
           <Trophy size={20} />
           <span className="text-[10px] font-medium">Rankings</span>
         </button>
         <button onClick={() => setActiveTab('story')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'story' ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}>
           <PenTool size={20} />
           <span className="text-[10px] font-medium">Write</span>
         </button>
         <button onClick={() => setActiveTab('library')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${activeTab === 'library' ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'}`}>
           <LibraryIcon size={20} />
           <span className="text-[10px] font-medium">Library</span>
         </button>
      </div>
    </div>
  );
}

