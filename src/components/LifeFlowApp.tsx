'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { ThemeProvider, useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles as SparklesIcon } from 'lucide-react';

import { AuthScreen } from './AuthScreen';
import { AppLayout } from './AppLayout';
import { VoiceAssistant } from './VoiceAssistant';
import { useNotifications } from '@/hooks/useNotifications';
import { Dashboard } from './screens/Dashboard';
import { TaskManager } from './screens/TaskManager';
import { HabitTracker } from './screens/HabitTracker';
import { Notes } from './screens/Notes';
import { AIDailyPlanner } from './screens/AIDailyPlanner';
import { AIInsights } from './screens/AIInsights';
import { WeeklyReview } from './screens/WeeklyReview';
import { Automation } from './screens/Automation';
import { Settings } from './screens/Settings';

function SplashScreen() {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="h-20 w-20 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-6"
        >
          <SparklesIcon className="h-10 w-10 text-white" />
        </motion.div>
        <h1 className="text-3xl font-bold mb-2">LifeFlow AI</h1>
        <p className="text-muted-foreground">Your AI-Powered Life Operating System</p>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: '100%' }}
          transition={{ duration: 1.5, ease: 'easeInOut' }}
          className="h-1 bg-gradient-to-r from-primary to-secondary rounded-full mt-6 max-w-[200px] mx-auto"
        />
      </motion.div>
    </motion.div>
  );
}

function AppContent() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [showSplash, setShowSplash] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const setUser = useStore((state) => state.setUser);
  const settings = useStore((state) => state.user?.settings);
  const { setTheme } = useTheme();

  useNotifications();

  useEffect(() => {
    if (settings?.theme) {
      setTheme(settings.theme);
    }
  }, [settings?.theme, setTheme]);

  useEffect(() => {
    setMounted(true);
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2000);

const checkAuth = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          let avatarUrl: string | undefined;
          try {
            const profileRes = await fetch(`/api/profile?userId=${session.user.id}`);
            const profileData = await profileRes.json();
            avatarUrl = profileData.profile?.avatar_url;
          } catch (e) {}
          
            setUser({
              id: session.user.id,
              email: session.user.email || '',
              name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
              avatar: avatarUrl,
              createdAt: session.user.created_at,
                settings: {
                  theme: (session.user.user_metadata?.theme as any) || 'system',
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
        setAuthChecked(true);
      };

    checkAuth();

const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        let avatarUrl: string | undefined;
        try {
          const profileRes = await fetch(`/api/profile?userId=${session.user.id}`);
          const profileData = await profileRes.json();
          avatarUrl = profileData.profile?.avatar_url;
        } catch (e) {}
        
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
            avatar: avatarUrl,
            createdAt: session.user.created_at,
              settings: {
                theme: (session.user.user_metadata?.theme as any) || 'system',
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
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [setUser]);

  if (!mounted || !authChecked) {
    return null;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentPage} />;
      case 'tasks':
        return <TaskManager />;
      case 'habits':
        return <HabitTracker />;
      case 'notes':
        return <Notes />;
      case 'planner':
        return <AIDailyPlanner />;
      case 'insights':
        return <AIInsights />;
      case 'review':
        return <WeeklyReview />;
      case 'automation':
        return <Automation />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <>
      <AnimatePresence>{showSplash && <SplashScreen />}</AnimatePresence>

      {!showSplash && (
        <>
          {!isAuthenticated ? (
            <AuthScreen />
          ) : (
            <>
              <AppLayout currentPage={currentPage} onNavigate={setCurrentPage}>
                {renderPage()}
              </AppLayout>
              {settings?.voiceAssistant !== false && <VoiceAssistant />}
            </>
          )}
        </>
      )}
    </>
  );
}

export function LifeFlowApp() {
  return <AppContent />;
}
