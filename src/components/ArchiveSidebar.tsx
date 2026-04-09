import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { X, Clock } from 'lucide-react';

interface ArchiveSidebarProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
}

interface CompletedTask {
  id: string;
  text: string;
  priority: string;
  createdAt: number;
}

export const ArchiveSidebar = ({ user, isOpen, onClose }: ArchiveSidebarProps) => {
  const [tasks, setTasks] = useState<CompletedTask[]>([]);

  useEffect(() => {
    if (!isOpen || !user) return;

    const q = query(
      collection(db, 'completedTasks'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: CompletedTask[] = [];
      snapshot.forEach(doc => {
        data.push(doc.data() as CompletedTask);
      });
      // Sort locally to avoid needing Firestore composite indices for simple MVP
      data.sort((a, b) => b.createdAt - a.createdAt);
      setTasks(data);
    }, (err) => {
      console.error("Archive fetch failed", err);
    });

    return () => unsubscribe();
  }, [isOpen, user]);

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-50 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={onClose}
      />
      <div 
        className={`fixed top-0 right-0 h-full w-80 sm:w-96 glass-morphism z-50 border-l border-white/10 shadow-2xl transform transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-2 text-white/90 font-medium tracking-wide">
            <Clock className="w-5 h-5 text-indigo-400" />
            ECHO HISTORY
          </div>
          <button 
            onClick={onClose}
            className="p-2 -mr-2 text-white/50 hover:text-white rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {!user ? (
            <div className="text-center text-white/50 py-10">Sign in to view your history.</div>
          ) : tasks.length === 0 ? (
            <div className="text-center text-white/40 py-10 text-sm">
              Your archive is empty.<br />Pop bubbles to see them here!
            </div>
          ) : (
            tasks.map(task => (
              <div 
                key={task.id} 
                className="p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors group flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                    task.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                    task.priority === 'normal' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {task.priority}
                  </span>
                  <span className="text-xs text-white/30 group-hover:text-white/50 transition-colors">
                    {new Date(task.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-sm text-white/80 leading-relaxed">
                  {task.text}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
};
