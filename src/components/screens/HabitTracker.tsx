'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { Plus, Repeat, Flame, Trophy, X, Check, Trash2, Edit2, Calendar, Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { HabitHeatmap } from '@/components/ui/HabitHeatmap';
import { Habit } from '@/lib/types';

const habitColors = ['#5B5FFF', '#2ED3B7', '#FFB703', '#f472b6', '#a78bfa', '#ef4444', '#22c55e', '#06b6d4'];

export function HabitTracker() {
  const { habits = [], addHabit, updateHabit, deleteHabit, completeHabit } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [color, setColor] = useState(habitColors[0]);
  const [reminderTime, setReminderTime] = useState('');

  const today = format(new Date(), 'yyyy-MM-dd');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingHabit) {
      updateHabit(editingHabit.id, { title, description, frequency, color, reminderTime: reminderTime || undefined });
      setEditingHabit(null);
    } else {
      addHabit({ title, description, frequency, color, reminderTime: reminderTime || undefined });
    }
    resetForm();
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setFrequency('daily');
    setColor(habitColors[0]);
    setReminderTime('');
    setShowForm(false);
  };

  const handleEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setTitle(habit.title);
    setDescription(habit.description || '');
    setFrequency(habit.frequency === 'custom' ? 'daily' : habit.frequency);
    setColor(habit.color);
    setReminderTime(habit.reminderTime || '');
    setShowForm(true);
  };

  const isCompletedToday = (habit: Habit) => habit.completedDates?.includes(today);

  const safeHabits = habits || [];
  const totalStreak = safeHabits.reduce((acc, h) => acc + (h.streak || 0), 0);
  const completedToday = safeHabits.filter(isCompletedToday).length;

  const habitStackingTip = useMemo(() => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const habitStats = safeHabits.map(h => {
      const dates = h.completedDates || [];
      const recentCompletions = dates.filter(d => new Date(d) >= sevenDaysAgo).length;
      const consistency = (recentCompletions / 7) * 100;
      return { ...h, consistency };
    });

    const strongHabits = habitStats.filter(h => h.consistency >= 80);
    const strugglingHabits = habitStats.filter(h => h.consistency < 50);

    if (strongHabits.length > 0 && strugglingHabits.length > 0) {
      return {
        anchor: strongHabits[0],
        target: strugglingHabits[0]
      };
    }
    return null;
  }, [safeHabits]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Habit Tracker</h1>
          <p className="text-muted-foreground mt-1">{completedToday}/{safeHabits.length} completed today</p>
        </div>
          <Button onClick={() => setShowForm(true)} className="shrink-0">
            <Plus className="mr-2 h-4 w-4" /> Add Habit
          </Button>
        </div>

        {habitStackingTip && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-purple-500/10 border border-purple-500/30 rounded-[18px] p-4 flex items-start gap-4"
          >
            <div className="h-10 w-10 rounded-xl bg-purple-500/20 flex items-center justify-center shrink-0">
              <Brain className="h-5 w-5 text-purple-500" />
            </div>
            <div>
              <h4 className="font-semibold text-purple-500 flex items-center gap-2 text-sm sm:text-base">
                AI Habit Stacking Suggestion
                <span className="text-[10px] bg-purple-500 text-white px-1.5 py-0.5 rounded-full uppercase tracking-wider">Smart Tip</span>
              </h4>
              <p className="text-sm text-muted-foreground mt-1">
                You&apos;re {Math.round(habitStackingTip.anchor.consistency)}% consistent with &quot;{habitStackingTip.anchor.title}&quot;. Try stacking your &quot;{habitStackingTip.target.title}&quot; habit right after it for better success.
              </p>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        {[
          { icon: Flame, label: 'Total Streak', value: `${totalStreak} days`, color: 'accent' },
          { icon: Trophy, label: "Today's Progress", value: `${completedToday}/${safeHabits.length}`, color: 'secondary' },
          { icon: Trophy, label: 'Best Streak', value: `${Math.max(...safeHabits.map((h) => h.bestStreak || 0), 0)} days`, color: 'primary' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-card rounded-[18px] border border-border p-5"
          >
            <div className="flex items-center gap-3">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${
                stat.color === 'accent' ? 'bg-accent/20' : stat.color === 'secondary' ? 'bg-secondary/20' : 'bg-primary/20'
              }`}>
                <stat.icon className={`h-6 w-6 ${
                  stat.color === 'accent' ? 'text-accent' : stat.color === 'secondary' ? 'text-secondary' : 'text-primary'
                }`} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold">{stat.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-card rounded-[18px] border border-border p-5 overflow-hidden"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{editingHabit ? 'Edit Habit' : 'New Habit'}</h3>
                <button type="button" onClick={() => { resetForm(); setEditingHabit(null); }} className="p-1 rounded hover:bg-muted">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Habit Name</Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Morning Exercise" className="rounded-xl" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description (optional)</Label>
                  <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add details..." className="rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <div className="flex gap-2">
                    {(['daily', 'weekly'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFrequency(f)}
                        className={cn(
                          'flex-1 py-2 px-3 rounded-xl border transition-colors capitalize',
                          frequency === f ? 'bg-primary/20 border-primary text-primary' : 'border-border hover:bg-muted'
                        )}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reminder">Reminder Time (optional)</Label>
                  <Input id="reminder" type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} className="rounded-xl" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex gap-2 flex-wrap">
                  {habitColors.map((c) => (
                    <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        className={cn('h-8 w-8 rounded-lg transition-transform', color === c && 'ring-2 ring-offset-2 ring-offset-background scale-110')}
                        style={{ backgroundColor: c }}
                      />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                <Button type="submit">{editingHabit ? 'Update Habit' : 'Add Habit'}</Button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {safeHabits.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Repeat className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">No habits yet</h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-sm">Start building better habits by adding your first one.</p>
          <Button onClick={() => setShowForm(true)} className="mt-4">
            <Plus className="mr-2 h-4 w-4" /> Add Your First Habit
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {safeHabits.map((habit, index) => {
            const completed = isCompletedToday(habit);
            return (
              <motion.div
                key={habit.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={cn('bg-card rounded-[18px] border-2 p-5 transition-all hover:shadow-lg', completed ? 'border-secondary/50' : 'border-border')}
              >
                <div className="flex items-start gap-4">
                  <button
                    onClick={() => !completed && completeHabit(habit.id, today)}
                    disabled={completed}
                    className={cn(
                      'h-12 w-12 rounded-xl flex items-center justify-center transition-all shrink-0',
                      completed ? 'bg-secondary text-white' : 'hover:scale-105'
                    )}
                    style={{ backgroundColor: completed ? undefined : `${habit.color}20` }}
                  >
                    {completed ? <Check className="h-6 w-6" /> : <Repeat className="h-6 w-6" style={{ color: habit.color }} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold">{habit.title}</h3>
                        {habit.description && <p className="text-sm text-muted-foreground mt-0.5">{habit.description}</p>}
                      </div>
                      {habit.streak > 0 && (
                        <motion.div
                          animate={habit.streak >= 7 ? { boxShadow: ['0 0 5px #FFB703', '0 0 20px #FFB703', '0 0 5px #FFB703'] } : {}}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold bg-gradient-to-r from-accent to-orange-500 text-black text-xs"
                        >
                          <Flame className="h-3 w-3" />
                          {habit.streak}d
                        </motion.div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-muted-foreground">
                      <span className="capitalize px-2 py-0.5 rounded-full bg-muted">{habit.frequency}</span>
                      {habit.reminderTime && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {habit.reminderTime}
                        </span>
                      )}
                        <span className="flex items-center gap-1">
                          <Trophy className="h-3.5 w-3.5 text-accent" />
                          Best: {habit.bestStreak} days
                        </span>
                      </div>
                      
                      <HabitHeatmap completedDates={habit.completedDates || []} color={habit.color} />

                        <div className="flex items-center gap-2 mt-3">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(habit)} className="h-8">
                          <Edit2 className="h-3.5 w-3.5 mr-1" /> Edit
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 text-destructive hover:text-destructive">
                              <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete your habit "{habit.title}".
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => deleteHabit(habit.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
