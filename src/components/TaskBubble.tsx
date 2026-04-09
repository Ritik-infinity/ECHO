import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import type { PhysicsBubble } from '../App';

export type Priority = 'high' | 'normal' | 'low';

export interface TaskType {
  id: string;
  text: string;
  priority: Priority;
  radius: number;
  userId?: string;
}

interface TaskBubbleProps {
  task: TaskType;
  physicsBubble: PhysicsBubble;
  onComplete: (id: string) => void;
  onHum: () => void;
  onPositionUpdate: (id: string, x: number, y: number) => void;
  currentUserId: string | undefined;
  isVortex: boolean;
}

const PRIORITY_STYLES = {
  high: {
    size: 'w-48 h-48',
    glow: 'rgba(220, 38, 38, 0.6)',
    border: 'border-red-600',
    blur: 'backdrop-blur-[4px]',
    z: 'z-30 bg-[#2b0e0e]/80 text-red-50 border-4'
  },
  normal: {
    size: 'w-32 h-32',
    glow: 'rgba(251, 191, 36, 0.5)',
    border: 'border-amber-400',
    blur: 'backdrop-blur-[4px]',
    z: 'z-20 bg-[#2b1f0e]/80 text-amber-50 border-4'
  },
  low: {
    size: 'w-20 h-20',
    glow: 'rgba(16, 185, 129, 0.5)',
    border: 'border-emerald-500',
    blur: 'backdrop-blur-[4px]',
    z: 'z-10 bg-[#0c2b1f]/80 text-emerald-50 border-4 opacity-95'
  }
};

export const TaskBubble = ({ task, physicsBubble, onComplete, onHum, onPositionUpdate, currentUserId, isVortex }: TaskBubbleProps) => {
  const [isHumming, setIsHumming] = useState(false);
  const styles = PRIORITY_STYLES[task.priority];

  const handleSingleClick = () => {
    onHum();
    setIsHumming(true);
    setTimeout(() => setIsHumming(false), 600);
  };

  const displayX = useMemo(() => physicsBubble.x, [physicsBubble.x]);
  const displayY = useMemo(() => physicsBubble.y, [physicsBubble.y]);

  const isOtherUser = currentUserId && task.userId && task.userId !== currentUserId;

  return (
    <motion.div
      layout
      style={{ 
        x: displayX, 
        y: displayY,
        marginLeft: -task.radius, 
        marginTop: -task.radius,
        boxShadow: isHumming ? `0px 0px 40px ${styles.glow}` : isOtherUser ? `0px 0px 20px ${styles.glow}` : `0px 0px 15px ${styles.glow}`
      }}
      drag
      dragMomentum={false}
      onDragStart={() => {
        physicsBubble.isDragging = true;
      }}
      onDragEnd={(_, info) => {
        physicsBubble.isDragging = false;
        physicsBubble.vx = info.velocity.x * 0.05; 
        physicsBubble.vy = info.velocity.y * 0.05;
        onPositionUpdate(task.id, physicsBubble.x.get(), physicsBubble.y.get());
      }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ 
        scale: isVortex ? 0 : isHumming ? 1.05 : [1, 1.03, 1],
        opacity: isVortex ? 0 : 1, 
        boxShadow: isVortex ? 'none' : isHumming ? `0px 0px 40px ${styles.glow}` : isOtherUser ? `0px 0px 20px ${styles.glow}` : '0px 0px 0px rgba(255, 255, 255, 0)',
        rotate: isVortex ? 360 : 0
      }}
      exit={{ 
        scale: 1.5, 
        opacity: 0, 
        filter: "blur(12px)", 
        transition: { duration: 0.6, ease: "easeOut" } 
      }}
      transition={{
        scale: isHumming ? { duration: 0.1, type: "tween" } : isVortex ? { duration: 1, ease: 'backIn' } : { repeat: Infinity, duration: 4, ease: "easeInOut" },
        opacity: { duration: isVortex ? 1 : 0.3 },
        boxShadow: { duration: 0.2 },
        layout: { type: "spring", stiffness: 100 },
        rotate: isVortex ? { duration: 1, ease: 'backIn' } : {}
      }}
      whileTap={{ scale: 0.95, cursor: "grabbing" }}
      className={`
        absolute left-0 top-0 flex items-center justify-center p-3 cursor-grab overflow-hidden
        rounded-full aspect-square text-center font-bold tracking-widest
        ${styles.size} ${styles.blur} ${styles.border} ${styles.z}
        ${isOtherUser ? 'border-dashed border-opacity-60' : ''}
      `}
      onClick={handleSingleClick}
      onDoubleClick={() => onComplete(task.id)}
    >
      <span className={`select-none pointer-events-none line-clamp-3 leading-tight ${task.priority === 'low' ? 'text-xs' : task.priority === 'high' ? 'text-lg px-3' : 'px-1'}`}>
        {task.text}
      </span>
      {isOtherUser && (
         <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-white/40 animate-ping" />
      )}
    </motion.div>
  );
};
