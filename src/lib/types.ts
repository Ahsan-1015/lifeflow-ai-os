export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'missed';
export type MoodType = 'great' | 'good' | 'okay' | 'bad' | 'terrible';

export interface MoodEntry {
  date: string;
  mood: string;
  note?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  status: TaskStatus;
  deadline?: string;
  createdAt: string;
  completedAt?: string;
  category?: string;
  estimatedMinutes?: number;
  autoRescheduled?: boolean;
}

export interface Habit {
  id: string;
  title: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'custom';
  streak: number;
  bestStreak: number;
  completedDates: string[];
  createdAt: string;
  color: string;
  icon?: string;
  reminderTime?: string;
}

export interface NoteVersion {
  id: string;
  noteId: string;
  content: string;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  summary?: string;
  keyPoints?: string[];
  tags?: string[];
  isPinned?: boolean;
  isFavorite?: boolean;
}

export interface DailyPlan {
  id: string;
  date: string;
  tasks: PlannedTask[];
  habits: string[];
  mood?: MoodType;
  moodNote?: string;
  energyLevel?: number;
  generatedByAI: boolean;
  createdAt: string;
}

export interface PlannedTask {
  taskId: string;
  scheduledTime: string;
  duration: number;
  completed: boolean;
}

export interface AIInsight {
  id: string;
  type: 'procrastination' | 'burnout' | 'productivity' | 'goal' | 'suggestion';
  title: string;
  description: string;
  severity?: 'low' | 'medium' | 'high';
  createdAt: string;
  actionItems?: string[];
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: 'habit_completed' | 'task_missed' | 'weekly_review' | 'streak_broken' | 'goal_achieved';
  action: 'reward' | 'reschedule' | 'notify' | 'generate_report';
  enabled: boolean;
  config?: Record<string, unknown>;
  createdAt: string;
}

export interface WeeklyReview {
  id: string;
  weekStart: string;
  weekEnd: string;
  tasksCompleted: number;
  tasksMissed: number;
  habitsCompleted: number;
  habitsMissed: number;
  totalFocusTime: number;
  productivity: number;
    insights: string[];
    createdAt: string;
  }
  
  export interface FocusSession {
    id: string;
    taskId?: string;
    durationSeconds: number;
    completedAt: string;
  }
  
  export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  reminderTime: string;
  weekStartsOn: 'sunday' | 'monday';
  aiSuggestions: boolean;
  voiceAssistant: boolean;
  defaultTaskDuration: number;
  preferredStartTime: string;
  timeSlotGap: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: string;
  settings: UserSettings;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'task' | 'habit' | 'reminder' | 'insight';
  status: 'unread' | 'read';
  createdAt: string;
  link?: string;
}
