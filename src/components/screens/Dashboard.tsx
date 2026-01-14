'use client';

import { useStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { useState } from 'react';
import {
  CheckSquare,
  Repeat,
  Target,
  Flame,
  Brain,
  TrendingUp,
  Calendar,
  Clock,
  Sparkles as SparklesIcon,
  ArrowRight,
  Plus,
  RefreshCw,
  Lightbulb,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { generateCorrelationInsights } from '@/lib/ai';

interface DashboardProps {
  onNavigate: (page: string) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { user, tasks = [], habits = [], dailyPlans = [], insights = [], addInsight, clearInsights } = useStore();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const pendingTasks = (tasks || []).filter((t) => t.status === 'pending' || t.status === 'in_progress');
  const completedToday = (tasks || []).filter(
    (t) => t.status === 'completed' && t.completedAt && new Date(t.completedAt).toDateString() === new Date().toDateString()
  );
  const highPriorityTasks = pendingTasks.filter((t) => t.priority === 'high');
  const totalStreak = (habits || []).reduce((acc, h) => acc + (h.streak || 0), 0);
  const today = format(new Date(), 'yyyy-MM-dd');
  const habitsCompletedToday = (habits || []).filter((h) => h.completedDates?.includes(today));

  const latestInsight = insights.length > 0 ? insights[insights.length - 1] : null;

  const generateDashboardInsight = async () => {
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'analyze_data', 
          content: { tasks, habits, dailyPlans } 
        }),
      });
      const data = await response.json();
      
      if (data.error) throw new Error(data.error);

      await clearInsights();
      
      if (data.insights && data.insights.length > 0) {
        for (const insight of data.insights) {
          await addInsight(insight);
        }
      }

      const correlationInsights = generateCorrelationInsights(tasks, habits, dailyPlans);
      for (const insight of correlationInsights) {
        await addInsight(insight);
      }
    } catch (error) {
      console.error('Dashboard AI Error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl lg:text-3xl font-bold"
          >
            {greeting()}, {user?.name?.split(' ')[0] || 'there'}!
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-1"
          >
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </motion.p>
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-secondary px-3 py-1 text-xs font-semibold text-white"
        >
          <SparklesIcon className="h-3 w-3" />
          AI-Powered Dashboard
        </motion.div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Pending Tasks', value: pendingTasks.length, subtitle: `${highPriorityTasks.length} high priority`, icon: CheckSquare, color: 'primary' },
          { title: 'Completed Today', value: completedToday.length, subtitle: 'Great progress!', icon: Target, color: 'secondary' },
            { title: 'Habit Streak', value: `${totalStreak} days`, subtitle: `${habitsCompletedToday.length}/${(habits || []).length} today`, icon: Flame, color: 'accent' },
            { title: 'Active Habits', value: (habits || []).length, subtitle: 'Stay consistent!', icon: Repeat, color: 'primary' },
        ].map((stat, i) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`relative overflow-hidden rounded-[18px] border bg-gradient-to-br p-5 ${
              stat.color === 'primary' ? 'from-primary/20 to-primary/5 border-primary/20' :
              stat.color === 'secondary' ? 'from-secondary/20 to-secondary/5 border-secondary/20' :
              'from-accent/20 to-accent/5 border-accent/20'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                <p className="text-3xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.subtitle}</p>
              </div>
              <div className={`p-2 rounded-xl bg-background/50 ${
                stat.color === 'primary' ? 'text-primary' :
                stat.color === 'secondary' ? 'text-secondary' : 'text-accent'
              }`}>
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 bg-card rounded-[18px] border border-border p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-primary" />
              Today&apos;s Tasks
            </h2>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('tasks')} className="text-primary">
              View All <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="h-12 w-12 rounded-full bg-secondary/20 flex items-center justify-center mb-3">
                <CheckSquare className="h-6 w-6 text-secondary" />
              </div>
              <p className="text-muted-foreground mb-3">No tasks yet. Start by adding your first task!</p>
              <Button onClick={() => onNavigate('tasks')} size="sm">
                <Plus className="mr-1 h-4 w-4" /> Add Task
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingTasks.slice(0, 5).map((task, index) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
                >
                  <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                    <CheckSquare className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{task.title}</p>
                      {task.deadline && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {(() => {
                            const date = new Date(task.deadline);
                            return isNaN(date.getTime()) ? 'Invalid date' : format(date, 'MMM d, h:mm a');
                          })()}
                        </p>
                      )}
                  </div>
                  <span className={`inline-flex items-center rounded-full border font-medium capitalize text-xs px-2 py-0.5 ${
                    task.priority === 'high' ? 'bg-destructive/20 text-destructive border-destructive/30' :
                    task.priority === 'medium' ? 'bg-accent/20 text-accent border-accent/30' :
                    'bg-secondary/20 text-secondary border-secondary/30'
                  }`}>
                    {task.priority}
                  </span>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-card rounded-[18px] border border-border p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Flame className="h-5 w-5 text-accent" />
              Habit Streaks
            </h2>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('habits')} className="text-primary">
              View All
            </Button>
          </div>

          {(habits || []).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="h-12 w-12 rounded-full bg-accent/20 flex items-center justify-center mb-3">
                <Repeat className="h-6 w-6 text-accent" />
              </div>
              <p className="text-muted-foreground mb-3">No habits yet. Build your routine!</p>
              <Button onClick={() => onNavigate('habits')} size="sm">
                <Plus className="mr-1 h-4 w-4" /> Add Habit
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {(habits || []).slice(0, 4).map((habit, index) => (
                <motion.div
                  key={habit.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                >
                  <div
                    className="h-8 w-8 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${habit.color}20` }}
                  >
                    <Repeat className="h-4 w-4" style={{ color: habit.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{habit.title}</p>
                    <p className="text-xs text-muted-foreground">Best: {habit.bestStreak} days</p>
                  </div>
                  {habit.streak > 0 && (
                    <motion.div
                      animate={habit.streak >= 7 ? {
                        boxShadow: ['0 0 5px #FFB703, 0 0 10px #FFB703', '0 0 20px #FFB703, 0 0 30px #FFB703', '0 0 5px #FFB703, 0 0 10px #FFB703'],
                      } : {}}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold bg-gradient-to-r from-accent to-orange-500 text-black text-xs"
                    >
                      <Flame className="h-3 w-3" />
                      {habit.streak}d
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-gradient-to-r from-primary/20 via-secondary/20 to-accent/20 rounded-[18px] border border-primary/20 p-6 overflow-hidden relative"
      >
        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-4"
            >
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                >
                  <Brain className="h-7 w-7 text-white" />
                </motion.div>
              </div>
              <div>
                <h3 className="font-semibold">AI is analyzing your patterns...</h3>
                <p className="text-muted-foreground text-sm">Processing tasks, habits, and productivity data</p>
              </div>
            </motion.div>
          ) : latestInsight ? (
            <motion.div
              key="insight"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-4"
            >
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0">
                <Lightbulb className="h-7 w-7 text-white" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold">{latestInsight.title}</h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-secondary px-3 py-1 text-[10px] font-semibold text-white">
                    <SparklesIcon className="h-3 w-3" />
                    AI INSIGHT
                  </span>
                </div>
                <p className="text-muted-foreground text-sm line-clamp-2">
                  {latestInsight.description}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button variant="ghost" size="sm" onClick={generateDashboardInsight} className="h-9 w-9 rounded-xl p-0">
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button onClick={() => onNavigate('insights')} size="sm" className="rounded-xl">
                  View All
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-4"
            >
              <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center">
                <Brain className="h-7 w-7 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Get Your First AI Insight</h3>
                <p className="text-muted-foreground text-sm">Let AI analyze your productivity data to give you personalized advice.</p>
              </div>
              <Button onClick={generateDashboardInsight} size="sm" className="shrink-0 bg-primary">
                <SparklesIcon className="mr-2 h-4 w-4" />
                Analyze Now
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-card rounded-[18px] border border-border p-5"
        >
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5 text-primary" />
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Add Task', icon: Plus, page: 'tasks' },
              { label: 'New Habit', icon: Repeat, page: 'habits' },
              { label: 'AI Planner', icon: Calendar, page: 'planner' },
              { label: 'Weekly Review', icon: TrendingUp, page: 'review' },
            ].map((action) => (
              <motion.button
                key={action.label}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate(action.page)}
                className="flex items-center gap-3 p-3 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
              >
                <div className="h-9 w-9 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                  <action.icon className="h-5 w-5" />
                </div>
                <span className="font-medium text-sm">{action.label}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-card rounded-[18px] border border-border p-5"
        >
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-secondary" />
            Weekly Progress
          </h2>
          <div className="flex items-center justify-around">
            {[
              { label: 'Tasks', value: completedToday.length > 0 ? 75 : 0, color: '#5B5FFF' },
              { label: 'Habits', value: (habits || []).length > 0 ? Math.round((habitsCompletedToday.length / (habits || []).length) * 100) : 0, color: '#2ED3B7' },
              { label: 'Goals', value: 85, color: '#FFB703' },
            ].map((item) => (
              <div key={item.label} className="text-center">
                <div className="relative inline-flex items-center justify-center">
                  <svg width={80} height={80} className="-rotate-90">
                    <circle cx={40} cy={40} r={32} fill="none" stroke="currentColor" strokeWidth={8} className="text-muted/30" />
                    <motion.circle
                      cx={40} cy={40} r={32} fill="none" stroke={item.color} strokeWidth={8} strokeLinecap="round"
                      initial={{ strokeDashoffset: 201 }}
                      animate={{ strokeDashoffset: 201 - (item.value / 100) * 201 }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      style={{ strokeDasharray: 201 }}
                    />
                  </svg>
                  <span className="absolute text-lg font-bold">{item.value}%</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{item.label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
