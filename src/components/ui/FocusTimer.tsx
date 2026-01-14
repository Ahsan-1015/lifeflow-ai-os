'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, RotateCcw, X, CheckCircle2, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

interface FocusTimerProps {
  taskId?: string;
  taskTitle?: string;
  onClose: () => void;
}

export function FocusTimer({ taskId, taskTitle, onClose }: FocusTimerProps) {
  const { addFocusSession } = useStore();
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [initialSeconds, setInitialSeconds] = useState(25 * 60);

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isActive && totalSeconds > 0) {
      interval = setInterval(() => {
        setTotalSeconds((prev) => prev - 1);
      }, 1000);
    } else if (totalSeconds === 0 && isActive) {
      handleComplete();
    }

    return () => clearInterval(interval);
  }, [isActive, totalSeconds]);

  useEffect(() => {
    setMinutes(Math.floor(totalSeconds / 60));
    setSeconds(totalSeconds % 60);
  }, [totalSeconds]);

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setTotalSeconds(initialSeconds);
  };

  const handleComplete = useCallback(async () => {
    setIsActive(false);
    setIsCompleted(true);
    
    // Save session
    await addFocusSession({
      taskId,
      durationSeconds: initialSeconds - totalSeconds,
    });
  }, [taskId, initialSeconds, totalSeconds, addFocusSession]);

  const handleClose = () => {
    if (isActive && !isCompleted && totalSeconds < initialSeconds) {
       // Save partial session if user closes early but had started
       addFocusSession({
         taskId,
         durationSeconds: initialSeconds - totalSeconds,
       });
    }
    onClose();
  };

  const progress = ((initialSeconds - totalSeconds) / initialSeconds) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border border-border rounded-[24px] p-8 w-full max-w-md shadow-2xl relative"
      >
        <button 
          onClick={handleClose}
          className="absolute top-6 right-6 p-2 rounded-full hover:bg-muted transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center space-y-6">
          <div className="flex flex-col items-center">
            <div className="p-3 rounded-2xl bg-accent/20 text-accent mb-4">
              <Timer className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold">Focus Session</h2>
            {taskTitle && (
              <p className="text-muted-foreground mt-1 line-clamp-1">Working on: <span className="text-foreground font-medium">{taskTitle}</span></p>
            )}
          </div>

          <div className="relative flex items-center justify-center py-8">
            <div className="text-7xl font-mono font-bold tracking-tighter">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
          </div>

          <div className="space-y-2">
            <Progress value={progress} className="h-2 rounded-full" />
            <div className="flex justify-between text-xs text-muted-foreground font-medium">
              <span>{Math.round(progress)}% complete</span>
              <span>{Math.floor(initialSeconds / 60)}:00 total</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 pt-4">
            {!isCompleted ? (
              <>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={resetTimer}
                  className="h-14 w-14 rounded-2xl"
                >
                  <RotateCcw className="h-6 w-6" />
                </Button>
                <Button 
                  size="icon" 
                  onClick={toggleTimer}
                  className={cn(
                    "h-20 w-20 rounded-3xl shadow-lg transition-all duration-300",
                    isActive ? "bg-destructive hover:bg-destructive/90" : "bg-primary hover:bg-primary/90"
                  )}
                >
                  {isActive ? <Pause className="h-10 w-10 fill-current" /> : <Play className="h-10 w-10 fill-current ml-1" />}
                </Button>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={handleComplete}
                  className="h-14 w-14 rounded-2xl"
                >
                  <CheckCircle2 className="h-6 w-6" />
                </Button>
              </>
            ) : (
              <div className="text-center py-4">
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="flex flex-col items-center gap-4"
                >
                  <div className="h-20 w-20 rounded-full bg-secondary/20 text-secondary flex items-center justify-center">
                    <CheckCircle2 className="h-12 w-12" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">Session Complete!</h3>
                    <p className="text-muted-foreground">Great job focusing on your task.</p>
                  </div>
                  <Button onClick={handleClose} className="mt-2 w-full">Done</Button>
                </motion.div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
