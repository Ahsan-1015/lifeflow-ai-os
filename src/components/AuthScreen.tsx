'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SparklesIcon, Mail, Lock, User, ArrowRight, Eye, EyeOff } from 'lucide-react';

export function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const setUser = useStore((state) => state.setUser);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (isLogin) {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) throw authError;
        if (data.user) {
          setUser({
            id: data.user.id,
            email: data.user.email || email,
            name: data.user.user_metadata?.name || email.split('@')[0],
            createdAt: data.user.created_at,
              settings: {
                theme: 'dark',
                notifications: true,
                reminderTime: '09:00',
                weekStartsOn: 'monday',
                aiSuggestions: true,
                voiceAssistant: true,
                defaultTaskDuration: 45,
                preferredStartTime: '09:00',
                timeSlotGap: 15,
              },
          });
        }
} else {
          const response = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, name: name || email.split('@')[0] }),
          });
          const result = await response.json();
          
          if (!response.ok) {
            throw new Error(result.error || 'Signup failed');
          }
          
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          
          if (signInError) throw signInError;
          
          if (signInData.user) {
            setUser({
              id: signInData.user.id,
              email: signInData.user.email || email,
              name: signInData.user.user_metadata?.name || email.split('@')[0],
              createdAt: signInData.user.created_at,
              settings: {
                theme: 'dark',
                notifications: true,
                reminderTime: '09:00',
                weekStartsOn: 'monday',
                aiSuggestions: true,
                voiceAssistant: true,
                defaultTaskDuration: 45,
                preferredStartTime: '09:00',
                timeSlotGap: 15,
              },
            });
          }
        }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <motion.div initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} className="lg:w-1/2 bg-gradient-to-br from-primary via-primary/90 to-secondary p-8 lg:p-16 flex flex-col justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-accent rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 max-w-md mx-auto lg:mx-0">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 }} className="flex items-center gap-3 mb-8">
            <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center"><SparklesIcon className="h-6 w-6 text-white" /></div>
            <span className="text-2xl font-bold text-white">LifeFlow AI</span>
          </motion.div>
          <motion.h1 initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight">Your AI-Powered Life Operating System</motion.h1>
          <motion.p initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="text-white/80 text-lg mb-8">Manage tasks, build habits, and achieve your goals with intelligent AI assistance.</motion.p>
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="grid grid-cols-2 gap-4">
            {[{ label: 'Smart Tasks', value: 'AI-optimized' }, { label: 'Habit Tracking', value: 'Streaks & Goals' }, { label: 'Daily Planning', value: 'Auto-generated' }, { label: 'Voice Control', value: 'Hands-free' }].map((item, i) => (
              <div key={i} className="bg-white/10 backdrop-blur rounded-xl p-4"><p className="text-white/60 text-sm">{item.label}</p><p className="text-white font-semibold">{item.value}</p></div>
            ))}
          </motion.div>
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} className="lg:w-1/2 bg-background p-8 lg:p-16 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-2">{isLogin ? 'Welcome Back' : 'Get Started'}</h2>
            <p className="text-muted-foreground">{isLogin ? 'Sign in to continue your journey' : 'Create your account to begin'}</p>
          </div>
{error && (
              <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-sm text-center">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-5">
              {!isLogin && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input id="name" type="text" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} className="pl-10 h-12 rounded-xl" />
                </div>
              </motion.div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 h-12 rounded-xl" required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 pr-10 h-12 rounded-xl" required />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <Button type="submit" disabled={isLoading} className="w-full h-12 rounded-xl bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-opacity text-white font-semibold">
              {isLoading ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="h-5 w-5 rounded-full border-2 border-white border-t-transparent" /> : <>{isLogin ? 'Sign In' : 'Create Account'}<ArrowRight className="ml-2 h-5 w-5" /></>}
            </Button>
          </form>
          <p className="mt-8 text-center text-sm text-muted-foreground">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}
            <button type="button" onClick={() => setIsLogin(!isLogin)} className="ml-1 text-primary font-medium hover:underline">{isLogin ? 'Sign up' : 'Sign in'}</button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
