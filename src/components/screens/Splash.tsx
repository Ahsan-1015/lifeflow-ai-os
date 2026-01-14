"use client";
import React from 'react';
import { motion } from 'framer-motion';
import { SparklesIcon } from 'lucide-react';

export const Splash = () => (
  <div className="fixed inset-0 bg-background flex flex-col items-center justify-center z-[100]">
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className="flex flex-col items-center gap-6"
    >
      <div className="w-24 h-24 rounded-3xl gradient-primary flex items-center justify-center shadow-2xl shadow-primary/40">
        <SparklesIcon size={48} className="text-white" />
      </div>
      <div className="flex flex-col items-center">
        <h1 className="text-4xl font-extrabold tracking-tighter">LifeFlow <span className="text-primary">AI</span></h1>
        <p className="text-muted-foreground font-medium mt-2">OS for Your Life</p>
      </div>
      <motion.div
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="w-48 h-1.5 bg-muted rounded-full overflow-hidden mt-8"
      >
        <motion.div
          animate={{ x: [-192, 192] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          className="w-24 h-full bg-primary"
        />
      </motion.div>
    </motion.div>
  </div>
);
