'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import {
  Task,
  Habit,
  Note,
  DailyPlan,
  AIInsight,
    AutomationRule,
    WeeklyReview,
    AppNotification,
    User,
    UserSettings,
    Priority,
    TaskStatus,
    FocusSession,
  } from './types';

import { supabase } from './supabase';

interface AppState {
  user: User | null;
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
  dailyPlans: DailyPlan[];
  insights: AIInsight[];
  automationRules: AutomationRule[];
    weeklyReviews: WeeklyReview[];
    notifications: AppNotification[];
    focusSessions: FocusSession[];
    isAuthenticated: boolean;
    
    setUser: (user: User | null) => void;
    login: (email: string, name: string) => void;
    logout: () => void;
    updateSettings: (settings: Partial<UserSettings>) => void;
    
    fetchData: () => Promise<void>;
    
    addNotification: (notification: Omit<AppNotification, 'id' | 'createdAt' | 'status'>) => void;
    markNotificationAsRead: (id: string) => void;
    clearNotifications: () => void;
    
    addTask: (task: Omit<Task, 'id' | 'createdAt' | 'status'>) => Promise<void>;

  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  completeTask: (id: string) => Promise<void>;
  rescheduleTask: (id: string, newDeadline: string) => Promise<void>;
  
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'streak' | 'bestStreak' | 'completedDates'>) => Promise<void>;
  updateHabit: (id: string, updates: Partial<Habit>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  completeHabit: (id: string, date: string) => Promise<void>;
  
    addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
    updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
    deleteNote: (id: string) => Promise<void>;
    togglePinNote: (id: string) => Promise<void>;
    toggleFavoriteNote: (id: string) => Promise<void>;
    addNoteVersion: (noteId: string, content: string) => Promise<void>;

  
  addDailyPlan: (plan: Omit<DailyPlan, 'id' | 'createdAt'>) => Promise<void>;
  updateDailyPlan: (id: string, updates: Partial<DailyPlan>) => Promise<void>;
  
  addInsight: (insight: Omit<AIInsight, 'id' | 'createdAt'>) => Promise<void>;
  clearInsights: () => void;
  
  addAutomationRule: (rule: Omit<AutomationRule, 'id' | 'createdAt'>) => Promise<void>;
  updateAutomationRule: (id: string, updates: Partial<AutomationRule>) => Promise<void>;
  deleteAutomationRule: (id: string) => Promise<void>;
  
  addWeeklyReview: (review: Omit<WeeklyReview, 'id' | 'createdAt'>) => Promise<void>;
  addFocusSession: (session: Omit<FocusSession, 'id' | 'completedAt'>) => Promise<void>;
}

const defaultSettings: UserSettings = {
  theme: 'dark',
  notifications: true,
  reminderTime: '09:00',
  weekStartsOn: 'monday',
  aiSuggestions: true,
  voiceAssistant: true,
  defaultTaskDuration: 45,
  preferredStartTime: '09:00',
  timeSlotGap: 15,
};

export const useStore = create<AppState>()(
    persist(
      (set, get) => ({
        user: null,
        tasks: [],
        habits: [],
        notes: [],
        dailyPlans: [],
        insights: [],
        automationRules: [],
        weeklyReviews: [],
          notifications: [],
          focusSessions: [],
          isAuthenticated: false,

        setUser: (user) => {
          set({ user, isAuthenticated: !!user });
          if (user) {
            get().fetchData();
          }
        },
        
        login: async (email, name) => {
          // Note: In a real app, this would use Supabase Auth
          // For now, we simulate user session
          const user: User = {
            id: uuidv4(),
            email,
            name,
            createdAt: new Date().toISOString(),
            settings: defaultSettings,
          };
          set({ user, isAuthenticated: true });
          
          // Try to sync/create profile in Supabase
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('email', email)
            .single();
            
          if (!profile) {
            // This would fail if user is not in auth.users, 
            // but for this demo we're focusing on the DB setup.
          }
        },
        
        logout: async () => {
            await supabase.auth.signOut();
            set({ user: null, tasks: [], habits: [], notes: [], dailyPlans: [], insights: [], automationRules: [], weeklyReviews: [], isAuthenticated: false });
          },
        
        updateSettings: async (settings) => {
          const { user } = get();
          if (user) {
            const updatedUser = {
              ...user,
              settings: { ...user.settings, ...settings },
            };
            set({ user: updatedUser });
            
            // Sync with Supabase
            await supabase
              .from('user_profiles')
              .update({ settings: updatedUser.settings })
              .eq('id', user.id);
          }
        },

          fetchData: async () => {
            const { user } = get();
            if (!user) return;

            const [
              { data: tasks },
              { data: habits },
              { data: notes },
              { data: plans },
              { data: insights },
                { data: rules },
                { data: reviews },
                { data: sessions }
              ] = await Promise.all([
                supabase.from('tasks').select('*').eq('user_id', user.id),
                supabase.from('habits').select('*').eq('user_id', user.id),
                supabase.from('notes').select('*').eq('user_id', user.id),
                supabase.from('daily_plans').select('*').eq('user_id', user.id),
                supabase.from('ai_insights').select('*').eq('user_id', user.id),
                supabase.from('automation_rules').select('*').eq('user_id', user.id),
                supabase.from('weekly_reviews').select('*').eq('user_id', user.id),
                supabase.from('focus_sessions').select('*').eq('user_id', user.id)
              ]);

            const mappedTasks = (tasks || []).map((t: any) => ({
              ...t,
              completedAt: t.completed_at,
              estimatedMinutes: t.estimated_minutes,
              autoRescheduled: t.auto_rescheduled,
              createdAt: t.created_at
            }));

            const mappedHabits = (habits || []).map((h: any) => ({
              ...h,
              completedDates: h.completed_dates || [],
              bestStreak: h.best_streak,
              reminderTime: h.reminder_time,
              createdAt: h.created_at
            }));

            const mappedNotes = (notes || []).map((n: any) => ({
                ...n,
                keyPoints: n.key_points,
                isPinned: n.is_pinned,
                isFavorite: n.is_favorite,
                createdAt: n.created_at,
                updatedAt: n.updated_at
            }));


            const mappedPlans = (plans || []).map((p: any) => ({
              ...p,
              moodNote: p.mood_note,
              energyLevel: p.energy_level,
              generatedByAI: p.generated_by_ai,
              createdAt: p.created_at
            }));

            const mappedInsights = (insights || []).map((i: any) => ({
              ...i,
              actionItems: i.action_items,
              createdAt: i.created_at
            }));

            const mappedRules = (rules || []).map((r: any) => ({
              ...r,
              createdAt: r.created_at
            }));

            const mappedReviews = (reviews || []).map((rv: any) => ({
              ...rv,
              weekStart: rv.week_start,
              weekEnd: rv.week_end,
              tasksCompleted: rv.tasks_completed,
              tasksMissed: rv.tasks_missed,
              habitsCompleted: rv.habits_completed,
              habitsMissed: rv.habits_missed,
              totalFocusTime: rv.total_focus_time,
                createdAt: rv.created_at
              }));

              const mappedSessions = (sessions || []).map((s: any) => ({
                id: s.id,
                taskId: s.task_id,
                durationSeconds: s.duration_seconds,
                completedAt: s.completed_at
              }));

              set({
                tasks: mappedTasks,
                habits: mappedHabits,
                notes: mappedNotes,
                dailyPlans: mappedPlans,
                insights: mappedInsights,
                automationRules: mappedRules,
                weeklyReviews: mappedReviews,
                focusSessions: mappedSessions
              });
            },

        addNotification: (notification) => {
          const newNotification: AppNotification = {
            ...notification,
            id: uuidv4(),
            status: 'unread',
            createdAt: new Date().toISOString(),
          };
          set((state) => ({
            notifications: [newNotification, ...state.notifications].slice(0, 50),
          }));

          // Show browser notification if enabled
          const { user } = get();
          if (user?.settings.notifications && 'Notification' in window && Notification.permission === 'granted') {
            new Notification(newNotification.title, {
              body: newNotification.message,
              icon: '/icon.png', // Fallback icon
            });
          }
        },

        markNotificationAsRead: (id) => {
          set((state) => ({
            notifications: state.notifications.map((n) =>
              n.id === id ? { ...n, status: 'read' } : n
            ),
          }));
        },

        clearNotifications: () => set({ notifications: [] }),

        addTask: async (task) => {
          const { user } = get();
          const newTask: Task = {
            ...task,
            id: uuidv4(),
            status: 'pending',
            createdAt: new Date().toISOString(),
          };
          
          set((state) => ({ tasks: [...state.tasks, newTask] }));
          
          if (user) {
            await supabase.from('tasks').insert({
              id: newTask.id,
              user_id: user.id,
              title: newTask.title,
              description: newTask.description,
              priority: newTask.priority,
              status: newTask.status,
              deadline: newTask.deadline,
              category: newTask.category,
              estimated_minutes: newTask.estimatedMinutes
            });
          }
        },
        
        updateTask: async (id, updates) => {
          const { user } = get();
          set((state) => ({
            tasks: state.tasks.map((task) =>
              task.id === id ? { ...task, ...updates } : task
            ),
          }));
          
          if (user) {
            const dbUpdates: any = { ...updates };
            if (updates.estimatedMinutes) {
              dbUpdates.estimated_minutes = updates.estimatedMinutes;
              delete dbUpdates.estimatedMinutes;
            }
            await supabase.from('tasks').update(dbUpdates).eq('id', id);
          }
        },
        
        deleteTask: async (id) => {
          const { user } = get();
          set((state) => ({
            tasks: state.tasks.filter((task) => task.id !== id),
          }));
          
          if (user) {
            await supabase.from('tasks').delete().eq('id', id);
          }
        },
        
        completeTask: async (id) => {
          const { user } = get();
          const completedAt = new Date().toISOString();
          set((state) => ({
            tasks: state.tasks.map((task) =>
              task.id === id
                ? { ...task, status: 'completed' as TaskStatus, completedAt }
                : task
            ),
          }));
          
          if (user) {
            await supabase.from('tasks').update({ status: 'completed', completed_at: completedAt }).eq('id', id);
          }
        },
        
        rescheduleTask: async (id, newDeadline) => {
          const { user } = get();
          set((state) => ({
            tasks: state.tasks.map((task) =>
              task.id === id
                ? { ...task, deadline: newDeadline, status: 'pending' as TaskStatus, autoRescheduled: true }
                : task
            ),
          }));
          
          if (user) {
            await supabase.from('tasks').update({ 
              deadline: newDeadline, 
              status: 'pending', 
              auto_rescheduled: true 
            }).eq('id', id);
          }
        },

        addHabit: async (habit) => {
          const { user } = get();
          const newHabit: Habit = {
            ...habit,
            id: uuidv4(),
            streak: 0,
            bestStreak: 0,
            completedDates: [],
            createdAt: new Date().toISOString(),
          };
          
          set((state) => ({ habits: [...state.habits, newHabit] }));
          
          if (user) {
            await supabase.from('habits').insert({
              id: newHabit.id,
              user_id: user.id,
              title: newHabit.title,
              description: newHabit.description,
              frequency: newHabit.frequency,
              color: newHabit.color,
              icon: newHabit.icon,
              reminder_time: newHabit.reminderTime
            });
          }
        },
        
        updateHabit: async (id, updates) => {
          const { user } = get();
          set((state) => ({
            habits: state.habits.map((habit) =>
              habit.id === id ? { ...habit, ...updates } : habit
            ),
          }));
          
          if (user) {
            const dbUpdates: any = { ...updates };
            if (updates.reminderTime) {
              dbUpdates.reminder_time = updates.reminderTime;
              delete dbUpdates.reminderTime;
            }
            await supabase.from('habits').update(dbUpdates).eq('id', id);
          }
        },
        
        deleteHabit: async (id) => {
          const { user } = get();
          set((state) => ({
            habits: state.habits.filter((habit) => habit.id !== id),
          }));
          
          if (user) {
            await supabase.from('habits').delete().eq('id', id);
          }
        },
        
        completeHabit: async (id, date) => {
          const { user } = get();
          let updatedHabit: Habit | null = null;
          
          set((state) => ({
            habits: state.habits.map((habit) => {
              if (habit.id !== id) return habit;
              
              const completedDates = [...habit.completedDates, date];
              const newStreak = habit.streak + 1;
              const bestStreak = Math.max(habit.bestStreak, newStreak);
              
              updatedHabit = {
                ...habit,
                completedDates,
                streak: newStreak,
                bestStreak,
              };
              return updatedHabit;
            }),
          }));
          
          if (user && updatedHabit) {
            await supabase.from('habits').update({
              completed_dates: (updatedHabit as Habit).completedDates,
              streak: (updatedHabit as Habit).streak,
              best_streak: (updatedHabit as Habit).bestStreak,
            }).eq('id', id);
          }
        },

          addNote: async (note) => {
            const { user } = get();
            const newNote: Note = {
              ...note,
              id: uuidv4(),
              isPinned: note.isPinned || false,
              isFavorite: note.isFavorite || false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            
            set((state) => ({ notes: [...state.notes, newNote] }));
            
            if (user) {
              await supabase.from('notes').insert({
                id: newNote.id,
                user_id: user.id,
                title: newNote.title,
                content: newNote.content,
                summary: newNote.summary,
                key_points: newNote.keyPoints,
                tags: newNote.tags,
                is_pinned: newNote.isPinned,
                is_favorite: newNote.isFavorite
              });
            }
          },
          
          updateNote: async (id, updates) => {
            const { user } = get();
            const updatedAt = new Date().toISOString();
            set((state) => ({
              notes: state.notes.map((note) =>
                note.id === id
                  ? { ...note, ...updates, updatedAt }
                  : note
              ),
            }));
            
            if (user) {
              const dbUpdates: any = { ...updates, updated_at: updatedAt };
              if (updates.keyPoints) {
                dbUpdates.key_points = updates.keyPoints;
                delete dbUpdates.keyPoints;
              }
              if (updates.isPinned !== undefined) {
                dbUpdates.is_pinned = updates.isPinned;
                delete dbUpdates.isPinned;
              }
              if (updates.isFavorite !== undefined) {
                dbUpdates.is_favorite = updates.isFavorite;
                delete dbUpdates.isFavorite;
              }
              await supabase.from('notes').update(dbUpdates).eq('id', id);
            }
          },

          togglePinNote: async (id) => {
            const { notes, user } = get();
            const note = notes.find((n) => n.id === id);
            if (!note) return;
            const isPinned = !note.isPinned;
            set({
              notes: notes.map((n) => (n.id === id ? { ...n, isPinned } : n)),
            });
            if (user) {
              await supabase.from('notes').update({ is_pinned: isPinned }).eq('id', id);
            }
          },

          toggleFavoriteNote: async (id) => {
            const { notes, user } = get();
            const note = notes.find((n) => n.id === id);
            if (!note) return;
            const isFavorite = !note.isFavorite;
            set({
              notes: notes.map((n) => (n.id === id ? { ...n, isFavorite } : n)),
            });
            if (user) {
              await supabase.from('notes').update({ is_favorite: isFavorite }).eq('id', id);
            }
          },

          addNoteVersion: async (noteId, content) => {
            const { user } = get();
            if (user) {
              await supabase.from('note_versions').insert({
                note_id: noteId,
                content
              });
            }
          },

        
        deleteNote: async (id) => {
          const { user } = get();
          set((state) => ({
            notes: state.notes.filter((note) => note.id !== id),
          }));
          
          if (user) {
            await supabase.from('notes').delete().eq('id', id);
          }
        },

        addDailyPlan: async (plan) => {
          const { user } = get();
          const newPlan: DailyPlan = {
            ...plan,
            id: uuidv4(),
            createdAt: new Date().toISOString(),
          };
          
          set((state) => ({ dailyPlans: [...state.dailyPlans, newPlan] }));
          
          if (user) {
            await supabase.from('daily_plans').insert({
              id: newPlan.id,
              user_id: user.id,
              date: newPlan.date,
              habits: newPlan.habits,
              mood: newPlan.mood,
              mood_note: newPlan.moodNote,
              energy_level: newPlan.energyLevel,
              generated_by_ai: newPlan.generatedByAI
            });
            
            // Sync planned tasks
            if (newPlan.tasks.length > 0) {
              const plannedTasks = newPlan.tasks.map(t => ({
                daily_plan_id: newPlan.id,
                task_id: t.taskId,
                scheduled_time: t.scheduledTime,
                duration: t.duration,
                completed: t.completed
              }));
              await supabase.from('planned_tasks').insert(plannedTasks);
            }
          }
        },
        
        updateDailyPlan: async (id, updates) => {
          const { user } = get();
          set((state) => ({
            dailyPlans: state.dailyPlans.map((plan) =>
              plan.id === id ? { ...plan, ...updates } : plan
            ),
          }));
          
          if (user) {
            const dbUpdates: any = { ...updates };
            if (updates.moodNote) {
              dbUpdates.mood_note = updates.moodNote;
              delete dbUpdates.moodNote;
            }
            if (updates.energyLevel) {
              dbUpdates.energy_level = updates.energyLevel;
              delete dbUpdates.energyLevel;
            }
            if (updates.generatedByAI) {
              dbUpdates.generated_by_ai = updates.generatedByAI;
              delete dbUpdates.generatedByAI;
            }
            await supabase.from('daily_plans').update(dbUpdates).eq('id', id);
          }
        },

        addInsight: async (insight) => {
          const { user } = get();
          const newInsight: AIInsight = {
            ...insight,
            id: uuidv4(),
            createdAt: new Date().toISOString(),
          };
          
          set((state) => ({ insights: [...state.insights, newInsight] }));
          
          if (user) {
            await supabase.from('ai_insights').insert({
              id: newInsight.id,
              user_id: user.id,
              type: newInsight.type,
              title: newInsight.title,
              description: newInsight.description,
              severity: newInsight.severity,
              action_items: newInsight.actionItems
            });
          }
        },
        
          clearInsights: async () => {
            const { user } = get();
            set({ insights: [] });
            if (user) {
              await supabase.from('ai_insights').delete().eq('user_id', user.id);
            }
          },

        addAutomationRule: async (rule) => {
          const { user } = get();
          const newRule: AutomationRule = {
            ...rule,
            id: uuidv4(),
            createdAt: new Date().toISOString(),
          };
          
          set((state) => ({ automationRules: [...state.automationRules, newRule] }));
          
          if (user) {
            await supabase.from('automation_rules').insert({
              id: newRule.id,
              user_id: user.id,
              name: newRule.name,
              trigger: newRule.trigger,
              action: newRule.action,
              enabled: newRule.enabled,
              config: newRule.config
            });
          }
        },
        
        updateAutomationRule: async (id, updates) => {
          const { user } = get();
          set((state) => ({
            automationRules: state.automationRules.map((rule) =>
              rule.id === id ? { ...rule, ...updates } : rule
            ),
          }));
          
          if (user) {
            await supabase.from('automation_rules').update(updates).eq('id', id);
          }
        },
        
        deleteAutomationRule: async (id) => {
          const { user } = get();
          set((state) => ({
            automationRules: state.automationRules.filter((rule) => rule.id !== id),
          }));
          
          if (user) {
            await supabase.from('automation_rules').delete().eq('id', id);
          }
        },

        addWeeklyReview: async (review) => {
          const { user } = get();
          const newReview: WeeklyReview = {
            ...review,
            id: uuidv4(),
            createdAt: new Date().toISOString(),
          };
          
          set((state) => ({ weeklyReviews: [...state.weeklyReviews, newReview] }));
          
          if (user) {
            await supabase.from('weekly_reviews').insert({
              id: newReview.id,
              user_id: user.id,
              week_start: newReview.weekStart,
              week_end: newReview.weekEnd,
              tasks_completed: newReview.tasksCompleted,
              tasks_missed: newReview.tasksMissed,
              habits_completed: newReview.habitsCompleted,
              habits_missed: newReview.habitsMissed,
              total_focus_time: newReview.totalFocusTime,
              productivity: newReview.productivity,
              insights: newReview.insights
            });
          }
        },

        addFocusSession: async (session) => {
          const { user } = get();
          const newSession: FocusSession = {
            ...session,
            id: uuidv4(),
            completedAt: new Date().toISOString(),
          };
          
          set((state) => ({ focusSessions: [...state.focusSessions, newSession] }));
          
          if (user) {
            await supabase.from('focus_sessions').insert({
              id: newSession.id,
              user_id: user.id,
              task_id: newSession.taskId,
              duration_seconds: newSession.durationSeconds,
              completed_at: newSession.completedAt
            });
          }
        },
      }),

    {
      name: 'lifeflow-storage',
    }
  )
);
