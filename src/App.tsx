import { useState, useRef, useCallback, useEffect } from 'react';
import { AnimatePresence, useAnimationFrame, MotionValue, motionValue, useMotionValue, useSpring, useTransform, motion } from 'framer-motion';
import { TaskBubble } from './components/TaskBubble';
import type { Priority, TaskType } from './components/TaskBubble';
import { NavBar } from './components/NavBar';
import { useSoundEngine } from './hooks/SoundEngine';
import type { SoundTheme } from './hooks/SoundEngine';
import { ArchiveSidebar } from './components/ArchiveSidebar';
import { Howler, Howl } from 'howler';

// Firebase Database Global Listeners
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { collection, getDocs, setDoc, deleteDoc, doc, updateDoc, onSnapshot, query, where } from 'firebase/firestore';

export interface PhysicsBubble {
  id: string;
  x: MotionValue<number>;
  y: MotionValue<number>;
  vx: number;
  vy: number;
  radius: number;
  isDragging: boolean;
}

function App() {
  const [tasks, setTasks] = useState<TaskType[]>([]);
  const physicsRef = useRef<Map<string, PhysicsBubble>>(new Map());
  
  const [soundTheme, setSoundTheme] = useState<SoundTheme>('zen');
  const { playPing, playNote, playShimmer, playHum } = useSoundEngine(soundTheme);

  const [user, setUser] = useState<User | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isVortex, setIsVortex] = useState(false);
  const [currentSpaceId, setCurrentSpaceId] = useState<string | null>(null);

  useEffect(() => {
    const handlePopState = () => {
       const p = window.location.pathname;
       if (p.startsWith('/space/')) setCurrentSpaceId(p.split('/')[2] || null);
       else setCurrentSpaceId(null);
    };
    window.addEventListener('popstate', handlePopState);
    
    const initialPath = window.location.pathname;
    if (initialPath.startsWith('/space/')) {
       setCurrentSpaceId(initialPath.split('/')[2] || null);
    }
    
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const parallaxX1 = useSpring(mouseX, { damping: 25, stiffness: 150 });
  const parallaxY1 = useSpring(mouseY, { damping: 25, stiffness: 150 });
  const parallaxX2 = useSpring(mouseX, { damping: 25, stiffness: 100 });
  const parallaxY2 = useSpring(mouseY, { damping: 25, stiffness: 100 });
  
  const mX1 = useTransform(parallaxX1, [-0.5, 0.5], [-30, 30]);
  const mY1 = useTransform(parallaxY1, [-0.5, 0.5], [-30, 30]);
  const mX2 = useTransform(parallaxX2, [-0.5, 0.5], [-60, 60]);
  const mY2 = useTransform(parallaxY2, [-0.5, 0.5], [-60, 60]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set((e.clientX / window.innerWidth) - 0.5);
      mouseY.set((e.clientY / window.innerHeight) - 0.5);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  useEffect(() => {
    // Only pushState if the current path doesn't already reflect the space ID natively
    const targetPath = currentSpaceId ? `/space/${currentSpaceId}` : '/app';
    if (window.location.pathname !== targetPath && window.location.pathname !== '/') {
      window.history.pushState({}, '', targetPath);
    }
  }, [currentSpaceId]);

  // Auto-Wake Audio Context on first interaction
  useEffect(() => {
    const handleInitialInteraction = () => {
      if (Howler.ctx) {
        if (Howler.ctx.state !== 'running') {
          Howler.ctx.resume();
        }
        // Play a silent 0-volume sound to force mobile browsers to unlock audio
        const dummy = new Howl({ 
          src: ['data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'], 
          volume: 0 
        });
        dummy.play();
      }
      document.removeEventListener('click', handleInitialInteraction);
      document.removeEventListener('touchstart', handleInitialInteraction);
    };

    document.addEventListener('click', handleInitialInteraction);
    document.addEventListener('touchstart', handleInitialInteraction);

    return () => {
      document.removeEventListener('click', handleInitialInteraction);
      document.removeEventListener('touchstart', handleInitialInteraction);
    };
  }, []);

  const showSyncUI = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 1500);
  };

  const syncLocalGuestData = (latestTasks: TaskType[], currentMap: Map<string, PhysicsBubble>) => {
    const payload = latestTasks.map(t => {
      const p = currentMap.get(t.id);
      return { ...t, x: p ? p.x.get() : window.innerWidth / 2, y: p ? p.y.get() : window.innerHeight / 2 };
    });
    localStorage.setItem('echo_tasks', JSON.stringify(payload));
  };

  // Listen for User Sessions
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) setCurrentSpaceId(null);
      
      if (!currentUser) {
        physicsRef.current.clear();
        setTasks([]);
        const local = localStorage.getItem('echo_tasks');
        if (local) {
          const guestTasks = JSON.parse(local);
          const tasksList: TaskType[] = [];
          guestTasks.forEach((data: any) => {
            tasksList.push({ id: data.id, text: data.text, priority: data.priority, radius: data.radius });
            physicsRef.current.set(data.id, {
              id: data.id, x: motionValue(data.x), y: motionValue(data.y),
              vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, radius: data.radius, isDragging: false
            });
          });
          setTasks(tasksList);
        }
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Listen to Firestore Tasks based on context (User or Space)
  useEffect(() => {
    if (!user) return;

    // Reset physics on scope change
    physicsRef.current.clear();
    setTasks([]);
    showSyncUI();

    const q = currentSpaceId 
      ? query(collection(db, 'userTasks'), where('spaceId', '==', currentSpaceId))
      : query(collection(db, 'userTasks'), where('userId', '==', user.uid));

    const unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
      const cloudTasks: TaskType[] = [];
      
      snapshot.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        cloudTasks.push({ 
          id: data.id, 
          text: data.text, 
          priority: data.priority, 
          radius: data.radius,
          userId: data.userId
        });
        
        const existing = physicsRef.current.get(data.id);
        if (!existing) {
          physicsRef.current.set(data.id, {
            id: data.id, x: motionValue(data.x), y: motionValue(data.y),
            vx: 0, vy: 0, radius: data.radius, isDragging: false
          });
        } else if (!existing.isDragging && data.userId !== user.uid) {
           const dx = data.x - existing.x.get();
           const dy = data.y - existing.y.get();
           if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
             existing.vx += dx * 0.05;
             existing.vy += dy * 0.05;
           }
        }
      });

      const validIds = new Set(cloudTasks.map(t => t.id));
      for (const id of physicsRef.current.keys()) {
         if (!validIds.has(id)) physicsRef.current.delete(id);
      }

      setTasks(cloudTasks);
    }, (error) => {
      console.error("Cloud fetch failed:", error);
    });

    return () => unsubscribeSnapshot();
  }, [user, currentSpaceId]);

  const handleAddTask = useCallback(async (text: string, priority: Priority) => {
    let radius = 64; 
    if (priority === 'high') radius = 96; 
    if (priority === 'low') radius = 40; 

    const id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString();
    
    let spawnX = 0; let spawnY = 0;
    let attempts = 0; let overlap = true;
    
    while (overlap && attempts < 50) {
      const minX = window.innerWidth * 0.25; const maxX = window.innerWidth * 0.75;
      const minY = window.innerHeight * 0.35; const maxY = window.innerHeight * 0.75;
      
      spawnX = minX + Math.random() * (maxX - minX);
      spawnY = minY + Math.random() * (maxY - minY);
      
      overlap = false;
      for (const b of Array.from(physicsRef.current.values())) {
        const dx = b.x.get() - spawnX; const dy = b.y.get() - spawnY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < b.radius + radius + 10) { overlap = true; break; }
      }
      attempts++;
    }

    const newPhysicsBubble: PhysicsBubble = {
      id, x: motionValue(spawnX), y: motionValue(spawnY),
      vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, radius, isDragging: false
    };
    physicsRef.current.set(id, newPhysicsBubble);
    const newTask: TaskType = { id, text, priority, radius };
    
    setTasks(prev => {
      const updated = [...prev, newTask];
      if (!user) syncLocalGuestData(updated, physicsRef.current);
      return updated;
    });

    if (user) {
      showSyncUI();
      try {
        const docData: any = {
          userId: user.uid, id, text, priority, radius, x: spawnX, y: spawnY
        };
        if (currentSpaceId) docData.spaceId = currentSpaceId;
        await setDoc(doc(db, 'userTasks', id), docData);
      } catch (err) {
        console.error("Failed to sync new task", err);
      }
    }
    playPing(priority);
  }, [playPing, user]);

  const handleCompleteTask = useCallback(async (id: string) => {
    let completedTask: TaskType | undefined;

    setTasks(prev => {
      completedTask = prev.find(t => t.id === id);
      const updated = prev.filter(t => t.id !== id);
      if (!user) {
        const mapCopy = new Map(physicsRef.current);
        mapCopy.delete(id);
        syncLocalGuestData(updated, mapCopy);
      }
      return updated;
    });
    
    physicsRef.current.delete(id); 
    playShimmer();

    if (user && completedTask) {
      showSyncUI();
      try {
        await deleteDoc(doc(db, 'userTasks', id));
        await setDoc(doc(db, 'completedTasks', id), {
          id: completedTask.id,
          text: completedTask.text,
          priority: completedTask.priority,
          userId: user.uid,
          createdAt: Date.now()
        });
      } catch (err) {
        console.error("Failed to delete from cloud", err);
      }
    }
  }, [playShimmer, user]);

  const handlePositionUpdate = useCallback(async (id: string, x: number, y: number) => {
    if (user) {
      showSyncUI();
      try {
        await updateDoc(doc(db, 'userTasks', id), { x, y });
      } catch (err) {
        console.error("Failed to update position to cloud", err);
      }
    }
  }, [user]);

  const handleClearAll = async () => {
    if (!user) return;
    setIsVortex(true);
    
    setTimeout(async () => {
      try {
        const q = currentSpaceId 
          ? query(collection(db, 'userTasks'), where('spaceId', '==', currentSpaceId))
          : query(collection(db, 'userTasks'), where('userId', '==', user.uid));
        const snap = await getDocs(q);
        const deletePromises = snap.docs.map(docSnapshot => deleteDoc(docSnapshot.ref));
        await Promise.all(deletePromises);
      } catch (err) {
        console.error("Clear all failed", err);
      }
      setIsVortex(false);
    }, 1000);
  };

  const handleCreateSpace = async () => {
    if (!user) return;
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    try {
      await setDoc(doc(db, 'spaces', code), { createdBy: user.uid, createdAt: Date.now() });
      setCurrentSpaceId(code);
      window.alert(`Universe Created!\nYour 6-digit code is: ${code}\nYou can also share this directly via the URL.`);
    } catch (err) {
      console.error("Failed to create universe", err);
    }
  };

  useAnimationFrame((_time, delta) => {
    if (!physicsRef.current.size) return;
    
    const d = Math.min(delta, 32); 
    const bubbles = Array.from(physicsRef.current.values());
    const dampStep = 0.98;
    const springForce = 0.08;
    const maxVelocity = 20;

    for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) {
        const b1 = bubbles[i]; const b2 = bubbles[j];
        
        const dx = b2.x.get() - b1.x.get(); const dy = b2.y.get() - b1.y.get();
        const dist = Math.sqrt(dx * dx + dy * dy);
        const minDist = b1.radius + b2.radius;

        if (dist < minDist && dist > 0) {
          const overlap = minDist - dist;
          const forceX = (dx / dist) * overlap * springForce;
          const forceY = (dy / dist) * overlap * springForce;

          const relativeVx = b1.vx - b2.vx;
          const relativeVy = b1.vy - b2.vy;
          const dotProduct = (relativeVx * dx) + (relativeVy * dy);
          const impactVelocity = Math.sqrt(relativeVx * relativeVx + relativeVy * relativeVy);

          if (dotProduct > 0 && impactVelocity > 1.5) {
            playNote(Math.max(b1.radius, b2.radius), impactVelocity);
          }

          if (!b1.isDragging) { b1.vx -= forceX; b1.vy -= forceY; }
          if (!b2.isDragging) { b2.vx += forceX; b2.vy += forceY; }
        }
      }
    }

    const minX = 0; const maxX = window.innerWidth;
    const minY = 80; const maxY = window.innerHeight;

    for (const b of bubbles) {
      if (b.isDragging) continue;

      b.vx += (Math.random() - 0.5) * 0.1; b.vy += (Math.random() - 0.5) * 0.1;
      b.vx = Math.min(Math.max(b.vx, -maxVelocity), maxVelocity);
      b.vy = Math.min(Math.max(b.vy, -maxVelocity), maxVelocity);

      let nx = b.x.get() + b.vx * (d / 16); let ny = b.y.get() + b.vy * (d / 16);

      if (nx - b.radius < minX) { nx = minX + b.radius; b.vx *= -0.8; }
      if (nx + b.radius > maxX) { nx = maxX - b.radius; b.vx *= -0.8; }
      if (ny - b.radius < minY) { ny = minY + b.radius; b.vy *= -0.8; }
      if (ny + b.radius > maxY) { ny = maxY - b.radius; b.vy *= -0.8; }

      b.x.set(nx); b.y.set(ny);
      b.vx *= dampStep; b.vy *= dampStep;
    }
  });

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#18181b] bg-washi">
      <NavBar 
        onAdd={handleAddTask} 
        user={user} 
        isSyncing={isSyncing} 
        theme={soundTheme}
        onToggleTheme={() => setSoundTheme(t => t === 'zen' ? 'lofi' : t === 'lofi' ? 'nature' : 'zen')}
        onOpenArchive={() => setIsArchiveOpen(true)}
        onClearAll={handleClearAll}
        currentSpaceId={currentSpaceId}
        onJoinSpace={(code) => setCurrentSpaceId(code)}
        onLeaveSpace={() => setCurrentSpaceId(null)}
        onCreateSpace={handleCreateSpace}
      />
      <ArchiveSidebar 
        user={user}
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
      />
      
      {/* Static Background Image Layer (The Great Wave) */}
      <div 
        style={{ 
          backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Great_Wave_off_Kanagawa2.jpg/1200px-Great_Wave_off_Kanagawa2.jpg')",
          backgroundAttachment: 'fixed',
          backgroundSize: 'cover'
        }} 
        className="absolute inset-0 w-full h-full opacity-[0.15] pointer-events-none bg-center" 
      />

      {/* Dynamic Parallax Background Mountain/Mist Layers */}
      <motion.div style={{ x: mX2, y: mY2 }} className="absolute bottom-0 left-[-20%] w-[140%] h-1/2 opacity-[0.15] pointer-events-none flex items-end">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="w-full h-full fill-indigo-400">
          <path d="M0,256L48,229.3C96,203,192,149,288,149.3C384,149,480,203,576,224C672,245,768,235,864,197.3C960,160,1056,96,1152,90.7C1248,85,1344,139,1392,165.3L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        </svg>
      </motion.div>
      <motion.div style={{ x: mX1, y: mY1 }} className="absolute bottom-0 left-[-20%] w-[140%] h-1/3 opacity-[0.25] pointer-events-none flex items-end">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="w-full h-full fill-slate-500">
          <path d="M0,128L48,138.7C96,149,192,171,288,170.7C384,171,480,149,576,149.3C672,149,768,171,864,192C960,213,1056,235,1152,229.3C1248,224,1344,192,1392,176L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        </svg>
      </motion.div>

      <div className="absolute inset-0 pointer-events-none p-12 overflow-hidden">
        <div className="w-full h-full relative" />
      </div>
      <div className="absolute top-0 bottom-0 left-0 right-0 pointer-events-auto overflow-hidden">
        <AnimatePresence>
          {tasks.map(task => {
            const physicsData = physicsRef.current.get(task.id);
            if (!physicsData) return null;
            return (
              <TaskBubble
                key={task.id}
                task={task}
                physicsBubble={physicsData}
                onComplete={() => handleCompleteTask(task.id)}
                onHum={playHum}
                onPositionUpdate={handlePositionUpdate}
                currentUserId={user?.uid}
                isVortex={isVortex}
              />
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
