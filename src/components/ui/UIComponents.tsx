"use client";
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export const Card = ({ children, className, delay = 0 }: { children: React.ReactNode, className?: string, delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    className={cn("bg-card text-card-foreground rounded-[18px] border border-border p-4 shadow-sm", className)}
  >
    {children}
  </motion.div>
);

export const Button = ({ 
  children, 
  onClick, 
  className, 
  variant = 'primary',
  disabled = false,
  loading = false
}: { 
  children: React.ReactNode, 
  onClick?: () => void, 
  className?: string, 
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'outline',
  disabled?: boolean,
  loading?: boolean
}) => {
  const variants = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90",
    secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
    accent: "bg-accent text-accent-foreground hover:bg-accent/90",
    ghost: "bg-transparent hover:bg-muted text-foreground",
    outline: "bg-transparent border border-primary text-primary hover:bg-primary/10"
  };

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "px-4 py-2 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2",
        variants[variant],
        className
      )}
    >
      {loading ? (
        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : children}
    </motion.button>
  );
};

export const Badge = ({ children, variant = 'primary' }: { children: React.ReactNode, variant?: string }) => (
  <span className={cn(
    "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
    variant === 'High' ? "bg-red-500/10 text-red-500" :
    variant === 'Medium' ? "bg-orange-500/10 text-orange-500" :
    "bg-green-500/10 text-green-500"
  )}>
    {children}
  </span>
);

export const Progress = ({ value, className, color = 'primary' }: { value: number, className?: string, color?: string }) => (
  <div className={cn("w-full h-2 bg-muted rounded-full overflow-hidden", className)}>
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${value}%` }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className={cn("h-full", `bg-${color}`)}
    />
  </div>
);

export const IconButton = ({ icon: Icon, onClick, className }: { icon: any, onClick?: () => void, className?: string }) => (
  <motion.button
    whileTap={{ scale: 0.9 }}
    onClick={onClick}
    className={cn("p-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground transition-colors", className)}
  >
    <Icon size={20} />
  </motion.button>
);
