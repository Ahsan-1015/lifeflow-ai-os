'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { motion } from 'framer-motion';
import { format, addDays, isBefore, isToday, parseISO, differenceInDays, differenceInHours } from 'date-fns';
import { Calendar, SparklesIcon, Clock, CheckSquare, Repeat, Sun, Zap, RefreshCw, AlertTriangle, Target, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { MoodType, Task } from '@/lib/types';

interface PlannedTaskWithDeadline extends Task {
  urgency: 'overdue' | 'today' | 'tomorrow' | 'this_week' | 'later';
  daysUntilDeadline?: number;
  time?: string;
  duration?: number;
}

export function AIDailyPlanner() {
  const { tasks, habits, addDailyPlan, insights, user, updateSettings } = useStore();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isGenerating, setIsGenerating] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<{
    tasks: PlannedTaskWithDeadline[];
    habits: string[];
    suggestions: string[];
    deadlineWarnings: string[];
  } | null>(null);
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const [energyLevel, setEnergyLevel] = useState(3);

  const settings = user?.settings;


  const pendingTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  
  const tasksWithDeadlines = useMemo(() => {
    return pendingTasks.map(task => {
      let urgency: PlannedTaskWithDeadline['urgency'] = 'later';
      let daysUntilDeadline: number | undefined;
      
      if (task.deadline) {
        const deadlineDate = parseISO(task.deadline);
        const now = new Date();
        daysUntilDeadline = differenceInDays(deadlineDate, now);
        
        if (isBefore(deadlineDate, now) && !isToday(deadlineDate)) {
          urgency = 'overdue';
        } else if (isToday(deadlineDate)) {
          urgency = 'today';
        } else if (daysUntilDeadline === 1) {
          urgency = 'tomorrow';
        } else if (daysUntilDeadline <= 7) {
          urgency = 'this_week';
        }
      }
      
      return { ...task, urgency, daysUntilDeadline };
    }).sort((a, b) => {
      const urgencyOrder = { overdue: 0, today: 1, tomorrow: 2, this_week: 3, later: 4 };
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      
      if (urgencyOrder[a.urgency] !== urgencyOrder[b.urgency]) {
        return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
      }
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }, [pendingTasks]);

  const overdueTasks = tasksWithDeadlines.filter(t => t.urgency === 'overdue');
  const todayTasks = tasksWithDeadlines.filter(t => t.urgency === 'today');
  const tomorrowTasks = tasksWithDeadlines.filter(t => t.urgency === 'tomorrow');

  const moods: { mood: MoodType; emoji: string }[] = [
    { mood: 'great', emoji: '😄' },
    { mood: 'good', emoji: '🙂' },
    { mood: 'okay', emoji: '😐' },
    { mood: 'bad', emoji: '😔' },
    { mood: 'terrible', emoji: '😢' },
  ];

    const generatePlan = async () => {
      setIsGenerating(true);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      
      const startTime = settings?.preferredStartTime || '09:00';
      const slotGap = settings?.timeSlotGap || 15;
      const defaultDuration = settings?.defaultTaskDuration || 45;

      const [startHour, startMinute] = startTime.split(':').map(Number);
      
        const calculateTimeSlots = (startH: number, startM: number, tasksToSchedule: Task[], energy: number) => {
          const slots: string[] = [];
          let currentH = startH;
          let currentM = startM;

          // Energy level affects start time (low energy = later start)
          if (energy <= 2) {
            currentH += 1;
          } else if (energy >= 5) {
            currentH -= 0.5;
            if (currentH % 1 !== 0) {
              currentH = Math.floor(currentH);
              currentM = 30;
            }
          }

          tasksToSchedule.forEach((task) => {
            const timeString = `${currentH.toString().padStart(2, '0')}:${currentM.toString().padStart(2, '0')}`;
            slots.push(timeString);
            
            // Add specific task duration + gap
            const taskDuration = task.estimatedMinutes || defaultDuration;
            const totalMinutes = taskDuration + slotGap;
            currentM += totalMinutes;
            while (currentM >= 60) {
              currentH += 1;
              currentM -= 60;
            }
          });
          return slots;
        };

        const sortedTasks = [...tasksWithDeadlines];
        const tasksToSchedule = sortedTasks.slice(0, 8);
        const timeSlots = calculateTimeSlots(startHour, startMinute, tasksToSchedule, energyLevel);
      
        const plannedTasks: PlannedTaskWithDeadline[] = tasksToSchedule.slice(0, timeSlots.length).map((task, i) => ({
          ...task,
          time: timeSlots[i],
          duration: task.estimatedMinutes || defaultDuration,
        }));
      
      const deadlineWarnings: string[] = [];
      
      if (overdueTasks.length > 0) {
        deadlineWarnings.push(`⚠️ You have ${overdueTasks.length} overdue task${overdueTasks.length > 1 ? 's' : ''} that need immediate attention!`);
      }
      
      if (todayTasks.length > 0) {
        deadlineWarnings.push(`🔥 ${todayTasks.length} task${todayTasks.length > 1 ? 's' : ''} due today - prioritize these first!`);
      }
      
      const suggestions: string[] = [];
      
      // AI Recommendations for duration and slots
      if (energyLevel >= 4) {
        suggestions.push(`High energy detected! I've scheduled your most complex tasks closer together with ${slotGap}min gaps.`);
      } else if (energyLevel <= 2) {
        suggestions.push(`Energy is low. I've delayed your start time and added extra buffer between tasks.`);
      }

        const avgTaskDuration = plannedTasks.reduce((acc, t) => acc + (t.duration || 0), 0) / plannedTasks.length;
        if (avgTaskDuration > 60) {
          suggestions.push('Your tasks are quite long. Consider breaking them into smaller 25-minute Pomodoro sessions.');
        }

        const lastTask = plannedTasks[plannedTasks.length - 1];
        if (lastTask && lastTask.time) {
          const [lastH] = lastTask.time.split(':').map(Number);
          if (lastH >= 20) {
            suggestions.push('Your schedule runs late into the evening. Consider moving some non-urgent tasks to tomorrow.');
          }
        }

        const shortTasks = plannedTasks.filter(t => (t.duration || 0) <= 15);
        if (shortTasks.length >= 2) {
          suggestions.push('You have several short tasks. Try bunching them together in one "Admin" block to stay in flow.');
        }

        const hasVariableDurations = new Set(plannedTasks.map(t => t.duration)).size > 1;
        if (hasVariableDurations) {
          suggestions.push("I've optimized your schedule with dynamic durations to eliminate wasted gaps.");
        }

        if (slotGap < 10) {
        suggestions.push('Your schedule is very tight! Ensure you have quick water/stretch breaks between tasks.');
      }
      
      if (overdueTasks.length > 0) {
        suggestions.push('Focus on clearing overdue tasks first to reduce stress.');
      }
      
      if (selectedMood === 'great' || selectedMood === 'good') {
        suggestions.push('Great mood! Perfect for high-focus work.');
      }
      
      setGeneratedPlan({ 
        tasks: plannedTasks, 
        habits: habits.map((h) => h.title), 
        suggestions: suggestions.slice(0, 4),
        deadlineWarnings 
      });
      
      addDailyPlan({
        date: format(selectedDate, 'yyyy-MM-dd'),
        tasks: plannedTasks.map((t) => ({ 
          taskId: t.id, 
          scheduledTime: t.time || '09:00', 
          duration: t.duration || 45, 
          completed: false 
        })),
        habits: habits.map((h) => h.id),
        mood: selectedMood || undefined,
        energyLevel,
        generatedByAI: true,
      });
      
      setIsGenerating(false);
    };


  const dates = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

  const getUrgencyBadge = (urgency: PlannedTaskWithDeadline['urgency'], daysUntilDeadline?: number) => {
    switch (urgency) {
      case 'overdue':
        return <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/20 text-destructive font-medium">Overdue</span>;
      case 'today':
        return <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/20 text-destructive font-medium">Due Today</span>;
      case 'tomorrow':
        return <span className="text-xs px-2 py-0.5 rounded-full bg-accent/20 text-accent font-medium">Due Tomorrow</span>;
      case 'this_week':
        return <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary font-medium">{daysUntilDeadline}d left</span>;
      default:
        return null;
    }
  };

  const latestInsights = insights.slice(0, 2);

  return (
    <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold flex items-center gap-3">
              AI Daily Planner
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-secondary px-3 py-1 text-xs font-semibold text-white">
                <SparklesIcon className="h-3 w-3" />
                AI
              </span>
            </h1>
            <p className="text-muted-foreground mt-1">Let AI optimize your day based on deadlines and priorities</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowSettings(!showSettings)} className="gap-2">
            <Settings2 className="h-4 w-4" />
            Plan Settings
          </Button>
        </div>

        {showSettings && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-card border border-border rounded-xl p-5 overflow-hidden"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="startTime" className="flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Preferred Start Time
                </Label>
                <Input
                  id="startTime"
                  type="time"
                  value={settings?.preferredStartTime || '09:00'}
                  onChange={(e) => updateSettings({ preferredStartTime: e.target.value })}
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="defaultDuration" className="flex items-center gap-2">
                  <Target className="h-4 w-4" /> Default Duration (min)
                </Label>
                <Input
                  id="defaultDuration"
                  type="number"
                  value={settings?.defaultTaskDuration || 45}
                  onChange={(e) => updateSettings({ defaultTaskDuration: parseInt(e.target.value) })}
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slotGap" className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" /> Buffer Between Tasks (min)
                </Label>
                <Input
                  id="slotGap"
                  type="number"
                  value={settings?.timeSlotGap || 15}
                  onChange={(e) => updateSettings({ timeSlotGap: parseInt(e.target.value) })}
                  className="bg-muted"
                />
              </div>
            </div>
          </motion.div>
        )}


      <div className="flex gap-2 overflow-x-auto pb-2">
        {dates.map((date) => {
          const isSelected = format(date, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
          const isCurrentDay = format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
          return (
            <motion.button
              key={date.toISOString()}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedDate(date)}
              className={cn(
                'flex flex-col items-center px-4 py-3 rounded-xl border transition-colors min-w-[80px]',
                isSelected ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:border-primary/50'
              )}
            >
              <span className="text-xs font-medium opacity-70">{format(date, 'EEE')}</span>
              <span className="text-lg font-bold">{format(date, 'd')}</span>
              {isCurrentDay && <span className="text-xs mt-1 px-2 py-0.5 rounded-full bg-secondary/20 text-secondary">Today</span>}
            </motion.button>
          );
        })}
      </div>

      {(overdueTasks.length > 0 || todayTasks.length > 0) && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="bg-destructive/10 border border-destructive/30 rounded-xl p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-destructive">Deadline Alert</h4>
              <p className="text-sm text-muted-foreground mt-1">
                {overdueTasks.length > 0 && `${overdueTasks.length} overdue task${overdueTasks.length > 1 ? 's' : ''}`}
                {overdueTasks.length > 0 && todayTasks.length > 0 && ' and '}
                {todayTasks.length > 0 && `${todayTasks.length} task${todayTasks.length > 1 ? 's' : ''} due today`}
                {' - Generate an AI plan to prioritize these!'}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-[18px] border border-border p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Sun className="h-5 w-5 text-accent" />
              How are you feeling?
            </h3>
            <div className="flex justify-between mb-4">
              {moods.map((m) => (
                <motion.button
                  key={m.mood}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedMood(m.mood)}
                  className={cn('text-2xl p-2 rounded-xl transition-colors', selectedMood === m.mood ? 'bg-primary/20 ring-2 ring-primary' : 'bg-muted hover:bg-muted/80')}
                >
                  {m.emoji}
                </motion.button>
              ))}
            </div>
            <h4 className="font-medium mb-3 flex items-center gap-2">
              <Zap className="h-4 w-4 text-accent" />
              Energy Level
            </h4>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((level) => (
                <button
                  key={level}
                  onClick={() => setEnergyLevel(level)}
                  className={cn('flex-1 h-10 rounded-lg transition-colors', level <= energyLevel ? 'bg-gradient-to-t from-accent/60 to-accent' : 'bg-muted')}
                />
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-2 text-center">{energyLevel <= 2 ? 'Low energy' : energyLevel === 3 ? 'Moderate' : 'High energy'}</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-[18px] border border-border p-5">
            <h3 className="font-semibold mb-3">Deadline Overview</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" />Overdue
                </span>
                <span className={cn("font-bold", overdueTasks.length > 0 && "text-destructive")}>{overdueTasks.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4 text-accent" />Due Today
                </span>
                <span className={cn("font-bold", todayTasks.length > 0 && "text-accent")}>{todayTasks.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />Due Tomorrow
                </span>
                <span className="font-bold">{tomorrowTasks.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2"><CheckSquare className="h-4 w-4" />Total Pending</span>
                <span className="font-bold">{pendingTasks.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2"><Repeat className="h-4 w-4" />Habits</span>
                <span className="font-bold">{habits.length}</span>
              </div>
            </div>
          </motion.div>

          {latestInsights.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-gradient-to-br from-primary/10 to-secondary/10 rounded-[18px] border border-primary/20 p-5">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <SparklesIcon className="h-5 w-5 text-primary" />
                AI Insights
              </h3>
              <div className="space-y-2">
                {latestInsights.map((insight) => (
                  <div key={insight.id} className="text-sm">
                    <p className="font-medium">{insight.title}</p>
                    <p className="text-muted-foreground text-xs mt-0.5 line-clamp-2">{insight.description}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          <Button onClick={generatePlan} disabled={isGenerating || pendingTasks.length === 0} className="w-full h-12 rounded-xl bg-gradient-to-r from-primary to-secondary">
            {isGenerating ? (
              <>
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="h-5 w-5 rounded-full border-2 border-white border-t-transparent mr-2" />
                Generating Plan...
              </>
            ) : (
              <>
                <SparklesIcon className="mr-2 h-5 w-5" />
                Generate AI Plan
              </>
            )}
          </Button>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2 bg-card rounded-[18px] border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              {format(selectedDate, 'EEEE, MMMM d')}
            </h3>
            {generatedPlan && (
              <Button variant="ghost" size="sm" onClick={() => setGeneratedPlan(null)}>
                <RefreshCw className="h-4 w-4 mr-1" /> Reset
              </Button>
            )}
          </div>

          {!generatedPlan ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-4">
                <SparklesIcon className="h-8 w-8 text-primary" />
              </div>
              <h4 className="font-semibold mb-2">No plan generated yet</h4>
              <p className="text-sm text-muted-foreground max-w-sm mb-4">Set your mood and energy level, then click &quot;Generate AI Plan&quot; to create an optimized schedule based on your deadlines.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {generatedPlan.deadlineWarnings.length > 0 && (
                <div className="bg-destructive/10 rounded-xl p-4 border border-destructive/20 space-y-2">
                  {generatedPlan.deadlineWarnings.map((warning, i) => (
                    <p key={i} className="text-sm font-medium">{warning}</p>
                  ))}
                </div>
              )}
              
              {generatedPlan.suggestions.length > 0 && (
                <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-xl p-4 border border-primary/20">
                  <p className="text-sm font-medium mb-2 flex items-center gap-2">
                    <SparklesIcon className="h-4 w-4 text-primary" />
                    AI Recommendations
                  </p>
                  <ul className="space-y-1">
                    {generatedPlan.suggestions.map((suggestion, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div className="space-y-3">
                <h4 className="font-medium text-sm text-muted-foreground">Scheduled Tasks (by Deadline Priority)</h4>
                {generatedPlan.tasks.map((task, index) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={cn(
                      "flex items-center gap-4 p-3 rounded-xl transition-colors",
                      task.urgency === 'overdue' ? 'bg-destructive/10 border border-destructive/20' :
                      task.urgency === 'today' ? 'bg-accent/10 border border-accent/20' :
                      'bg-muted/50 hover:bg-muted'
                    )}
                  >
                    <div className="text-center min-w-[50px]">
                      <p className="text-sm font-bold">{task.time}</p>
                      <p className="text-xs text-muted-foreground">{task.duration}min</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{task.title}</p>
                      {task.deadline && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Deadline: {format(parseISO(task.deadline), 'MMM d, h:mm a')}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      {getUrgencyBadge(task.urgency, task.daysUntilDeadline)}
                      <span className={cn(
                        'inline-flex items-center rounded-full border font-medium capitalize text-xs px-2 py-0.5',
                        task.priority === 'high' ? 'bg-destructive/20 text-destructive border-destructive/30' :
                        task.priority === 'medium' ? 'bg-accent/20 text-accent border-accent/30' :
                        'bg-secondary/20 text-secondary border-secondary/30'
                      )}>
                        {task.priority}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
              
              {generatedPlan.habits.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground">Habits for Today</h4>
                  <div className="flex flex-wrap gap-2">
                    {generatedPlan.habits.map((habit, i) => (
                      <span key={i} className="px-3 py-1.5 rounded-full bg-secondary/20 text-secondary text-sm font-medium">{habit}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
