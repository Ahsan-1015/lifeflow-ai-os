import { v4 as uuidv4 } from 'uuid';
import { Task, Habit, MoodEntry, DailyPlan, AIInsight } from './types';

export const generateDailyPlan = async (tasks: Task[], habits: Habit[], moods: MoodEntry[]): Promise<DailyPlan> => {
  // In a real app, this would call OpenAI. Here we simulate AI logic.
  const pendingTasks = tasks.filter(t => t.status !== 'completed').sort((a, b) => {
    const priorityMap = { high: 0, medium: 1, low: 2 };
    return priorityMap[a.priority] - priorityMap[b.priority];
  });
  
  const focusGoal = pendingTasks.length > 0 
    ? `Complete ${pendingTasks[0].title} and maintain ${habits.length} habits.`
    : "Focus on building new habits and personal growth.";
  
  const aiAdvice = moods.length > 0 && moods[0].mood === 'Stressed'
    ? "I noticed you're feeling stressed. Let's prioritize low-intensity tasks today and take frequent breaks."
    : "You're in a great flow! Today is perfect for tackling high-priority challenges.";
  
  return {
    id: uuidv4(),
    date: new Date().toISOString(),
    tasks: pendingTasks.map(t => ({
      taskId: t.id,
      scheduledTime: new Date().toISOString(),
      duration: 45,
      completed: false
    })),
    habits: habits.map(h => h.id),
    generatedByAI: true,
    createdAt: new Date().toISOString()
  };
};

export const analyzeBehavior = (tasks: Task[], moods: MoodEntry[]) => {
  const completionRate = tasks.length > 0 
    ? (tasks.filter(t => t.status === 'completed').length / tasks.length) * 100 
    : 0;
  
  const procrastinationLevel = tasks.reduce((acc, t) => acc + (t.autoRescheduled ? 1 : 0), 0);
  
  let insight = "Your productivity is stable.";
  if (procrastinationLevel > 5) insight = "You've been rescheduling a lot lately. Try breaking tasks into smaller steps.";
  if (completionRate < 30) insight = "Workload might be too high. Consider reducing daily tasks.";

  return {
    completionRate,
    procrastinationLevel,
    insight
  };
};

export const generateCorrelationInsights = (
  tasks: Task[],
  habits: Habit[],
  dailyPlans: DailyPlan[]
): AIInsight[] => {
  const insights: AIInsight[] = [];
  
  if (dailyPlans.length < 3) return insights;

  // Group task completions by date
  const tasksByDate: Record<string, Task[]> = {};
  tasks.forEach(t => {
    const completedAt = t.completedAt || (t as any).completed_at;
    if (completedAt) {
      const date = completedAt.split('T')[0];
      if (!tasksByDate[date]) tasksByDate[date] = [];
      tasksByDate[date].push(t);
    }
  });

  // Analyze Energy Level correlation
  const energyCompletionMap: Record<number, { total: number, completed: number, highPriorityCompleted: number }> = {};
  
  dailyPlans.forEach(plan => {
    const date = plan.date.split('T')[0];
    const energy = plan.energyLevel || (plan as any).energy_level || 0;
    if (energy === 0) return;

    if (!energyCompletionMap[energy]) {
      energyCompletionMap[energy] = { total: 0, completed: 0, highPriorityCompleted: 0 };
    }

    const dayTasks = tasksByDate[date] || [];
    energyCompletionMap[energy].total++;
    energyCompletionMap[energy].completed += dayTasks.length;
    energyCompletionMap[energy].highPriorityCompleted += dayTasks.filter(t => t.priority.toLowerCase() === 'high').length;
  });

  // Check if High energy leads to more high priority tasks
  const highEnergy = energyCompletionMap[4] || energyCompletionMap[5];
  const lowEnergy = energyCompletionMap[1] || energyCompletionMap[2];

  if (highEnergy && lowEnergy) {
    const highEnergyAvg = highEnergy.highPriorityCompleted / highEnergy.total;
    const lowEnergyAvg = lowEnergy.highPriorityCompleted / lowEnergy.total;

    if (highEnergyAvg > lowEnergyAvg * 1.2) {
      const percentage = Math.round(((highEnergyAvg - lowEnergyAvg) / (lowEnergyAvg || 1)) * 100);
      insights.push({
        id: crypto.randomUUID(),
        type: 'productivity',
        title: 'Energy & Priority Correlation',
        description: `AI noticed you complete ${percentage}% more High-Priority tasks on days you mark your energy as "High".`,
        severity: 'low',
        createdAt: new Date().toISOString(),
        actionItems: ['Schedule your most demanding tasks for high-energy windows.']
      });
    }
  }

  // Analyze Habit correlation
  const habitCompletionDates: Record<string, string[]> = {};
  habits.forEach(h => {
    const dates = h.completedDates || (h as any).completed_dates || [];
    dates.forEach(d => {
      const date = d.split('T')[0];
      if (!habitCompletionDates[date]) habitCompletionDates[date] = [];
      habitCompletionDates[date].push(h.title);
    });
  });

  habits.forEach(habit => {
    let tasksCompletedWithHabit = 0;
    let daysWithHabit = 0;
    let tasksCompletedWithoutHabit = 0;
    let daysWithoutHabit = 0;

    dailyPlans.forEach(plan => {
      const date = plan.date.split('T')[0];
      const hadHabit = habitCompletionDates[date]?.includes(habit.title);
      const completedCount = tasksByDate[date]?.length || 0;

      if (hadHabit) {
        tasksCompletedWithHabit += completedCount;
        daysWithHabit++;
      } else {
        tasksCompletedWithoutHabit += completedCount;
        daysWithoutHabit++;
      }
    });

    if (daysWithHabit > 2 && daysWithoutHabit > 2) {
      const avgWith = tasksCompletedWithHabit / daysWithHabit;
      const avgWithout = tasksCompletedWithoutHabit / daysWithoutHabit;

        if (avgWith > avgWithout * 1.2) {
          insights.push({
            id: uuidv4(),
            type: 'suggestion',
            title: 'Habit Anchor Effect',
            description: `You are significantly more productive on days you complete your "${habit.title}" habit.`,
            severity: 'low',
            createdAt: new Date().toISOString(),
            actionItems: [`Prioritize "${habit.title}" as your "anchor habit" for the day.`]
          });
        }
    }
  });

  // Analyze Mood correlation
  const moodMap: Record<string, { total: number, completed: number }> = {};
  dailyPlans.forEach(plan => {
    if (!plan.mood) return;
    const date = plan.date.split('T')[0];
    if (!moodMap[plan.mood]) moodMap[plan.mood] = { total: 0, completed: 0 };
    moodMap[plan.mood].total++;
    moodMap[plan.mood].completed += tasksByDate[date]?.length || 0;
  });

  if (moodMap['great'] && moodMap['bad']) {
    const greatAvg = moodMap['great'].completed / moodMap['great'].total;
    const badAvg = moodMap['bad'].completed / moodMap['bad'].total;

    if (greatAvg > badAvg * 1.5) {
      insights.push({
        id: crypto.randomUUID(),
        type: 'productivity',
        title: 'Mood-Driven Momentum',
        description: `Your productivity drops by ${Math.round((1 - badAvg / greatAvg) * 100)}% when you're feeling down.`,
        severity: 'medium',
        createdAt: new Date().toISOString(),
        actionItems: ['On "Bad" mood days, focus on small, easy wins to build momentum.', 'Try a 5-minute meditation when you notice a "Bad" mood entry.']
      });
    }
  }

  // Habit Stacking Recommendations
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const habitStats = habits.map(h => {
    const dates = h.completedDates || (h as any).completed_dates || [];
    const recentCompletions = dates.filter(d => new Date(d) >= sevenDaysAgo).length;
    const consistency = (recentCompletions / 7) * 100;
    return { ...h, consistency };
  });

  const strongHabits = habitStats.filter(h => h.consistency >= 80);
  const strugglingHabits = habitStats.filter(h => h.consistency < 50);

  if (strongHabits.length > 0 && strugglingHabits.length > 0) {
    const anchor = strongHabits[0];
    const target = strugglingHabits[0];

    insights.push({
      id: uuidv4(),
      type: 'suggestion',
      title: 'Habit Stacking Opportunity',
      description: `You're ${Math.round(anchor.consistency)}% consistent with "${anchor.title}". Try stacking your "${target.title}" habit right after it for better success.`,
      severity: 'medium',
      createdAt: new Date().toISOString(),
      actionItems: [
        `Perform "${target.title}" immediately after "${anchor.title}".`,
        `Use "${anchor.title}" as a natural trigger for "${target.title}".`
      ]
    });
  }

  return insights;
};

export const summarizeNote = async (content: string) => {
  // Simulate AI summarization
  const lines = content.split('\n').filter(l => l.trim());
  return {
    summary: lines.length > 0 ? lines[0] : "Empty note",
    keyPoints: lines.slice(1, 4)
  };
};
