'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { motion } from 'framer-motion';
import { format, startOfWeek, endOfWeek, subWeeks, isWithinInterval } from 'date-fns';
import { BarChart3, TrendingUp, Target, Flame, CheckSquare, Clock, SparklesIcon, ChevronLeft, ChevronRight, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function WeeklyReview() {
  const { tasks = [], habits = [], focusSessions = [], addWeeklyReview } = useStore();
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);

  const weekStart = startOfWeek(subWeeks(new Date(), selectedWeek), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(subWeeks(new Date(), selectedWeek), { weekStartsOn: 1 });

  const completedTasks = (tasks || []).filter((t) => t.status === 'completed');
  const missedTasks = (tasks || []).filter((t) => t.status === 'missed');
  
  const weeklyFocusSessions = (focusSessions || []).filter(s => {
    const date = new Date(s.completedAt);
    return isWithinInterval(date, { start: weekStart, end: weekEnd });
  });

  const totalFocusSeconds = weeklyFocusSessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const totalFocusHours = totalFocusSeconds / 3600;

  const totalStreak = (habits || []).reduce((acc, h) => acc + (h.streak || 0), 0);
  const habitsCompleted = (habits || []).filter((h) => (h.completedDates?.length || 0) > 0).length;

  const productivity = Math.min(100, Math.round((completedTasks.length / Math.max(1, (tasks || []).length)) * 60 + (habitsCompleted / Math.max(1, (habits || []).length)) * 40));

  const generateReview = async () => {
    setIsGenerating(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    addWeeklyReview({
      weekStart: weekStart.toISOString(),
      weekEnd: weekEnd.toISOString(),
      tasksCompleted: completedTasks.length,
      tasksMissed: missedTasks.length,
      habitsCompleted,
      habitsMissed: (habits || []).length - habitsCompleted,
      totalFocusTime: Math.round(totalFocusSeconds / 60), // in minutes
      productivity,
      insights: [
        completedTasks.length > 5 ? 'Great task completion rate this week!' : 'Focus on completing more tasks next week.',
        totalStreak > 3 ? 'Excellent habit consistency maintained.' : 'Try to build longer habit streaks.',
        totalFocusHours > 10 ? 'You spent a significant amount of time in focused sessions.' : 'Try to schedule more focus sessions for deep work.',
      ],
    });
    setIsGenerating(false);
  };

  const weeklyData = [
    { day: 'Mon', tasks: 3, habits: 2 },
    { day: 'Tue', tasks: 5, habits: 3 },
    { day: 'Wed', tasks: 2, habits: 3 },
    { day: 'Thu', tasks: 4, habits: 2 },
    { day: 'Fri', tasks: 6, habits: 3 },
    { day: 'Sat', tasks: 1, habits: 1 },
    { day: 'Sun', tasks: 2, habits: 2 },
  ];

  const maxValue = Math.max(...weeklyData.map((d) => d.tasks + d.habits));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Weekly Review</h1>
          <p className="text-muted-foreground mt-1">Analyze your productivity and progress</p>
        </div>
        <Button onClick={generateReview} disabled={isGenerating} className="shrink-0 bg-gradient-to-r from-primary to-secondary">
          {isGenerating ? (
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="h-4 w-4 rounded-full border-2 border-white border-t-transparent mr-2" />
          ) : (
            <SparklesIcon className="mr-2 h-4 w-4" />
          )}
          Generate Report
        </Button>
      </div>

      <div className="flex items-center justify-between bg-card rounded-[18px] border border-border p-4">
        <Button variant="ghost" size="sm" onClick={() => setSelectedWeek(selectedWeek + 1)}>
          <ChevronLeft className="h-4 w-4 mr-1" /> Previous
        </Button>
          <div className="text-center">
            <p className="font-semibold">
              {(() => {
                try {
                  return `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`;
                } catch {
                  return 'Invalid Date Range';
                }
              })()}
            </p>
            <p className="text-sm text-muted-foreground">{selectedWeek === 0 ? 'This Week' : `${selectedWeek} week${selectedWeek > 1 ? 's' : ''} ago`}</p>
          </div>
        <Button variant="ghost" size="sm" onClick={() => setSelectedWeek(Math.max(0, selectedWeek - 1))} disabled={selectedWeek === 0}>
          Next <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Tasks Completed', value: completedTasks.length, subtitle: `${missedTasks.length} missed`, icon: CheckSquare, color: 'primary' },
              { title: 'Habits Maintained', value: `${habitsCompleted}/${(habits || []).length}`, subtitle: `${totalStreak} day streak`, icon: Flame, color: 'accent' },
            { title: 'Focus Time', value: `${Math.floor(totalFocusHours)}h ${Math.round((totalFocusHours % 1) * 60)}m`, subtitle: 'Actual tracked', icon: Clock, color: 'secondary' },
            { title: 'Productivity', value: `${productivity}%`, subtitle: 'Weekly score', icon: Target, color: 'primary' },
          ].map((stat, i) => (
          <motion.div key={stat.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className={`relative overflow-hidden rounded-[18px] border bg-gradient-to-br p-5 ${stat.color === 'primary' ? 'from-primary/20 to-primary/5 border-primary/20' : stat.color === 'secondary' ? 'from-secondary/20 to-secondary/5 border-secondary/20' : 'from-accent/20 to-accent/5 border-accent/20'}`}>
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                <p className="text-3xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.subtitle}</p>
              </div>
              <div className={`p-2 rounded-xl bg-background/50 ${stat.color === 'primary' ? 'text-primary' : stat.color === 'secondary' ? 'text-secondary' : 'text-accent'}`}>
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-[18px] border border-border p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" /> Daily Activity
          </h3>
          <div className="flex items-end justify-between gap-2 h-48">
            {weeklyData.map((day, index) => (
              <div key={day.day} className="flex-1 flex flex-col items-center gap-2">
                <div className="flex-1 w-full flex flex-col justify-end gap-1">
                  <motion.div initial={{ height: 0 }} animate={{ height: `${(day.tasks / maxValue) * 100}%` }} transition={{ delay: index * 0.1, duration: 0.5 }} className="w-full bg-primary rounded-t-lg min-h-[4px]" />
                  <motion.div initial={{ height: 0 }} animate={{ height: `${(day.habits / maxValue) * 100}%` }} transition={{ delay: index * 0.1 + 0.2, duration: 0.5 }} className="w-full bg-secondary rounded-t-lg min-h-[4px]" />
                </div>
                <span className="text-xs text-muted-foreground">{day.day}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-6 mt-4">
            <div className="flex items-center gap-2"><div className="h-3 w-3 rounded bg-primary" /><span className="text-sm text-muted-foreground">Tasks</span></div>
            <div className="flex items-center gap-2"><div className="h-3 w-3 rounded bg-secondary" /><span className="text-sm text-muted-foreground">Habits</span></div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-[18px] border border-border p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Award className="h-5 w-5 text-accent" /> Weekly Achievements
          </h3>
          <div className="space-y-4">
            {[
              { title: 'Task Champion', description: `Completed ${completedTasks.length} tasks`, progress: Math.min(100, (completedTasks.length / 10) * 100), color: '#5B5FFF' },
              { title: 'Habit Hero', description: `${totalStreak} day streak`, progress: Math.min(100, (totalStreak / 7) * 100), color: '#2ED3B7' },
              { title: 'Focus Master', description: `${Math.round((completedTasks.length * 45) / 60)}h of focused work`, progress: Math.min(100, ((completedTasks.length * 45) / 300) * 100), color: '#FFB703' },
            ].map((achievement, index) => (
              <motion.div key={achievement.title} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }} className="flex items-center gap-4">
                <div className="relative inline-flex items-center justify-center">
                  <svg width={50} height={50} className="-rotate-90">
                    <circle cx={25} cy={25} r={20} fill="none" stroke="currentColor" strokeWidth={5} className="text-muted/30" />
                    <motion.circle cx={25} cy={25} r={20} fill="none" stroke={achievement.color} strokeWidth={5} strokeLinecap="round" initial={{ strokeDashoffset: 126 }} animate={{ strokeDashoffset: 126 - (achievement.progress / 100) * 126 }} transition={{ duration: 1, ease: 'easeOut' }} style={{ strokeDasharray: 126 }} />
                  </svg>
                  <span className="absolute text-xs font-bold">{Math.round(achievement.progress)}%</span>
                </div>
                <div className="flex-1">
                  <p className="font-medium">{achievement.title}</p>
                  <p className="text-sm text-muted-foreground">{achievement.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 rounded-[18px] border border-primary/20 p-6">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0">
            <SparklesIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-semibold">AI Weekly Summary</h3>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-secondary px-3 py-1 text-xs font-semibold text-white"><SparklesIcon className="h-3 w-3" />AI</span>
            </div>
            <p className="text-muted-foreground">
              {completedTasks.length > 5 ? `Excellent week! You completed ${completedTasks.length} tasks and maintained strong habit consistency. ` : `Room for improvement this week. Focus on completing more tasks and building consistent habits. `}
              {totalStreak > 3 ? `Your ${totalStreak}-day habit streak shows dedication. ` : 'Try to build longer habit streaks for better results. '}
              {productivity > 70 ? 'Keep up the great work!' : 'Consider time-blocking and breaking tasks into smaller chunks.'}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
