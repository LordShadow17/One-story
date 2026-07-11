import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface LoginProps {
  onJoin: (username: string) => void;
}

export function Login({ onJoin }: LoginProps) {
  const [username, setUsername] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      onJoin(username.trim());
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-8 sm:p-10 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-900/80 to-slate-900 rounded-2xl flex items-center justify-center mb-6 text-blue-400 shadow-inner border border-blue-800/30">
            <BookOpen size={40} strokeWidth={1.5} />
          </div>
          <h1 className="text-3xl font-serif font-bold text-white tracking-tight mb-2">One-Word Story</h1>
          <p className="text-slate-400 text-center text-sm font-medium leading-relaxed max-w-[250px]">
            A chaotic, cooperative writing experiment.
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="username" className="block text-xs font-mono tracking-wider text-slate-400 uppercase mb-2 ml-1">
              Choose your pen name
            </label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-slate-950/50 border border-slate-700/80 rounded-xl px-5 py-4 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-lg shadow-inner"
              placeholder="e.g. Shakespeare2000"
              autoFocus
              maxLength={20}
              required
            />
          </div>
          <button
            type="submit"
            disabled={!username.trim()}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-4 px-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(37,99,235,0.2)] hover:shadow-[0_0_20px_rgba(37,99,235,0.4)] active:scale-95"
          >
            Enter the Library
          </button>
        </form>
      </div>
    </div>
  );
}
