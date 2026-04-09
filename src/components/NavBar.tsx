import { useState, useRef, useEffect } from 'react';
import type { FormEvent } from 'react';
import type { Priority } from './TaskBubble';
import type { User } from 'firebase/auth';
import { Howler, Howl } from 'howler';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { Cloud, LogOut, Clock, Music, Trash2, Lock } from 'lucide-react';
import type { SoundTheme } from '../hooks/SoundEngine';

interface NavBarProps {
  onAdd: (text: string, priority: Priority) => void;
  user: User | null;
  isSyncing: boolean;
  theme: SoundTheme;
  onToggleTheme: () => void;
  onOpenArchive: () => void;
  onClearAll: () => void;
  currentSpaceId?: string | null;
  onJoinSpace?: (code: string) => void;
  onLeaveSpace?: () => void;
  onCreateSpace?: () => void;
}

export const NavBar = ({ onAdd, user, isSyncing, theme, onToggleTheme, onOpenArchive, onClearAll, currentSpaceId, onJoinSpace, onLeaveSpace, onCreateSpace }: NavBarProps) => {
  const [value, setValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [priority, setPriority] = useState<Priority>('normal');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      onAdd(value.trim(), priority);
      setValue('');
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Sign in failed", error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setIsDropdownOpen(false);
    } catch (error) {
      console.error("Sign out failed", error);
    }
  };

  const priorityBorders = {
    high: 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.3)] bg-white/10',
    normal: 'border-white/40 shadow-[0_0_15px_rgba(255,255,255,0.15)] bg-white/10',
    low: 'border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.3)] bg-white/10'
  };

  return (
    <div className="fixed top-0 left-0 w-full z-40 backdrop-blur-md py-4 px-8 flex items-center justify-between shadow-black/50 bg-[#181b33]/80 border-b border-white/10">
      <div className="flex-1 flex items-center gap-4 select-none">
        <div className="text-2xl font-light tracking-[0.3em] uppercase text-white/90">
          Echo
        </div>
        {currentSpaceId && (
          <div className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-medium tracking-widest flex items-center gap-2" title="Collaborative Space Active">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
            SPACE: {currentSpaceId}
          </div>
        )}
      </div>

      <div className="flex-[2] max-w-lg relative flex items-center justify-center">
        <form onSubmit={handleSubmit} className="w-full relative flex items-center">
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="What's floating on your mind?"
              className={`
                w-full bg-white/5 backdrop-blur-md rounded-full outline-none text-center
                text-white/90 text-sm py-3 pl-8 pr-[160px] placeholder:text-white/30
                transition-all duration-300 ease-out border border-white/10
                ${(isFocused || value.length > 0) ? priorityBorders[priority] : 'hover:bg-white/10 hover:border-white/20'}
              `}
            />
            
            <div className="absolute right-3 flex items-center">
              <Cloud 
                className={`w-4 h-4 mx-3 text-indigo-400 transition-all duration-300 ${isSyncing ? 'opacity-100 animate-pulse drop-shadow-[0_0_8px_rgba(129,140,248,0.8)]' : 'opacity-0 scale-50'}`} 
              />
              <div className="flex gap-2 items-center bg-black/20 rounded-full px-3 py-1.5 border border-white/5">
                <button 
                  type="button"
                  onClick={() => setPriority('high')}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${priority === 'high' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] scale-110' : 'bg-red-500/30 hover:bg-red-500/60'}`}
                  title="High Priority"
                />
                <button 
                  type="button"
                  onClick={() => setPriority('normal')}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${priority === 'normal' ? 'bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.8)] scale-110' : 'bg-yellow-400/30 hover:bg-yellow-400/60'}`}
                  title="Normal Priority"
                />
                <button 
                  type="button"
                  onClick={() => setPriority('low')}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${priority === 'low' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] scale-110' : 'bg-emerald-500/30 hover:bg-emerald-500/60'}`}
                  title="Low Priority"
                />
              </div>
              {user && (
                <>
                  <div className="w-px h-6 bg-white/10 mx-3" />
                  <button 
                    type="button" 
                    onClick={onClearAll} 
                    className="transition-all duration-300 group flex items-center justify-center w-8 h-8 rounded-full border border-red-500/20 hover:border-red-500/50 hover:bg-red-500/10"
                    title="The Void (Clear All)"
                  >
                    <Trash2 className="w-4 h-4 stroke-red-500/80 group-hover:stroke-red-400 stroke-[1.2]" />
                  </button>
                </>
              )}
            </div>
          </form>
      </div>

      <div className="flex-1 flex justify-end items-center gap-6 text-sm font-medium tracking-wide">
        {!user ? (
          <div className="flex items-center gap-6">
            <button onClick={handleSignIn} className="flex items-center gap-1.5 text-white/40 hover:text-white/80 transition-colors" title="Sign in to unlock Focus Harmonics">
              <Music className="w-4 h-4" />
              <Lock className="w-3 h-3 text-indigo-400" />
            </button>
            <button onClick={handleSignIn} className="flex items-center gap-1.5 text-white/40 hover:text-white/80 transition-colors" title="Sign in to unlock Collaborative Space">
               <Cloud className="w-4 h-4" />
               <Lock className="w-3 h-3 text-indigo-400" />
            </button>
            <button 
              onClick={handleSignIn}
              className="px-5 py-2 rounded-full border border-white/20 text-white hover:bg-white hover:text-black hover:shadow-[0_0_15px_rgba(255,255,255,0.4)] transition-all duration-300 ml-2"
            >
              Sign In
            </button>
          </div>
        ) : (
          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity focus:outline-none"
            >
              <div className="flex flex-col items-end">
                <span className="text-white/90 text-sm">{user.displayName || 'Astronaut'}</span>
                <span className="text-white/40 text-[10px] uppercase tracking-wider">Online</span>
              </div>
              {user.photoURL ? (
                <img src={user.photoURL} alt="Profile" className="w-10 h-10 rounded-full border-2 border-white/10 shadow-[0_0_10px_rgba(255,255,255,0.1)]" />
              ) : (
                <div className="w-10 h-10 rounded-full border-2 border-white/10 bg-indigo-500/30 flex items-center justify-center">
                  <span className="text-white font-bold">{user.displayName?.charAt(0) || 'A'}</span>
                </div>
              )}
            </button>

            {isDropdownOpen && (
              <div className="absolute top-full right-0 mt-4 w-56 rounded-2xl glass-morphism border border-white/10 shadow-2xl bg-[#0a0a0a]/90 backdrop-blur-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="p-2 flex flex-col">
                  <button 
                    onClick={() => {
                      onToggleTheme();
                      setIsDropdownOpen(false);
                    }}
                    className="flex items-center gap-3 px-4 py-3 text-left text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                  >
                    <Music className="w-4 h-4 text-indigo-400" />
                    <div className="flex flex-col">
                      <span className="text-sm">Soundscape</span>
                      <span className="text-[10px] text-white/40">{theme === 'zen' ? 'Zen Note' : theme === 'nature' ? 'Nature Drops' : 'Lo-Fi Vinyl'}</span>
                    </div>
                  </button>
                  
                  <button 
                    onClick={() => {
                      onOpenArchive();
                      setIsDropdownOpen(false);
                    }}
                    className="flex items-center gap-3 px-4 py-3 text-left text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                  >
                    <Clock className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm">Echo Archive</span>
                  </button>

                  <div className="h-px w-full bg-white/10 my-1" />

                  {currentSpaceId ? (
                    <button 
                      onClick={() => {
                        onLeaveSpace?.();
                        setIsDropdownOpen(false);
                      }}
                      className="flex items-center gap-3 px-4 py-3 text-left text-white/80 hover:text-white hover:bg-white/10 rounded-[12px] transition-colors"
                    >
                      <Cloud className="w-4 h-4 text-indigo-400" />
                      <div className="flex flex-col">
                        <span className="text-sm">Leave Universe</span>
                        <span className="text-[10px] text-white/40 uppercase">Code: {currentSpaceId}</span>
                      </div>
                    </button>
                  ) : (
                    <>
                      <button 
                        onClick={() => {
                          onCreateSpace?.();
                          setIsDropdownOpen(false);
                        }}
                        className="flex items-center gap-3 px-4 py-3 text-left text-white/80 hover:text-white hover:bg-white/10 rounded-[12px] transition-colors"
                      >
                        <Cloud className="w-4 h-4 text-emerald-400" />
                        <span className="text-sm">Create Universe</span>
                      </button>
                      <button 
                        onClick={() => {
                          const code = window.prompt("Enter 6-digit Space Code:");
                          if (code && code.trim().length > 0) {
                            onJoinSpace?.(code.trim());
                          }
                          setIsDropdownOpen(false);
                        }}
                        className="flex items-center gap-3 px-4 py-3 text-left text-white/80 hover:text-white hover:bg-white/10 rounded-[12px] transition-colors"
                      >
                        <Cloud className="w-4 h-4 text-indigo-400" />
                        <span className="text-sm">Join Universe</span>
                      </button>
                    </>
                  )}

                  <div className="h-px w-full bg-white/10 my-1" />

                  <button 
                    onClick={handleSignOut}
                    className="flex items-center gap-3 px-4 py-3 text-left text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="text-sm">Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
