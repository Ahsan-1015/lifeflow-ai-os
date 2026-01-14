'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { motion } from 'framer-motion';
import { Brain, SparklesIcon, AlertTriangle, TrendingUp, Target, Clock, Flame, RefreshCw, Lightbulb, Calendar, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AIInsight } from '@/lib/types';
import { differenceInDays, parseISO, isBefore, isToday, format } from 'date-fns';
import { generateCorrelationInsights } from '@/lib/ai';

export function AIInsights() {
  const { tasks, habits, dailyPlans, insights, addInsight, clearInsights } = useStore();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);

  const pendingTasks = tasks.filter((t) => t.status === 'pending');
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const missedTasks = tasks.filter((t) => t.status === 'missed');
  const totalStreak = habits.reduce((acc, h) => acc + h.streak, 0);

  const deadlineAnalysis = useMemo(() => {
    const now = new Date();
    const tasksWithDeadlines = pendingTasks.filter(t => t.deadline);
    
    const overdueTasks = tasksWithDeadlines.filter(t => {
      const deadline = parseISO(t.deadline!);
      return isBefore(deadline, now) && !isToday(deadline);
    });
    
    const todayTasks = tasksWithDeadlines.filter(t => isToday(parseISO(t.deadline!)));
    
    const upcomingTasks = tasksWithDeadlines.filter(t => {
      const deadline = parseISO(t.deadline!);
      const daysUntil = differenceInDays(deadline, now);
      return daysUntil > 0 && daysUntil <= 7;
    });
    
    const avgDaysToDeadline = tasksWithDeadlines.length > 0
      ? tasksWithDeadlines.reduce((sum, t) => sum + Math.max(0, differenceInDays(parseISO(t.deadline!), now)), 0) / tasksWithDeadlines.length
      : 0;
    
    return { overdueTasks, todayTasks, upcomingTasks, avgDaysToDeadline, tasksWithDeadlines };
  }, [pendingTasks]);

    const generateInsights = async () => {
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
        
        // Add real AI insights
        if (data.insights && data.insights.length > 0) {
          for (const insight of data.insights) {
            await addInsight(insight);
          }
        }

        // Always add correlation insights from local logic as well
        const correlationInsights = generateCorrelationInsights(tasks, habits, dailyPlans);
        for (const insight of correlationInsights) {
          await addInsight(insight);
        }

        // Fallback if no insights generated
        if (insights.length === 0 && data.insights?.length === 0 && correlationInsights.length === 0) {
          await addInsight({
            type: 'suggestion',
            title: 'Welcome to AI Insights',
            description: 'Start tracking more tasks and habits to unlock deep productivity analysis. The more data you provide, the smarter I get!',
            severity: 'low',
            actionItems: ['Complete at least 3 tasks', 'Log your energy level today', 'Track a habit for 3 days']
          });
        }

        setAnalysisComplete(true);
      } catch (error) {
        console.error('AI Insights Error:', error);
        // Fallback to local logic if AI fails
        const generatedInsights: Omit<AIInsight, 'id' | 'createdAt'>[] = [];
        
        if (deadlineAnalysis.overdueTasks.length > 0) {
          generatedInsights.push({
            type: 'burnout',
            title: 'Overdue Tasks Alert',
            description: `You have ${deadlineAnalysis.overdueTasks.length} overdue tasks. These need immediate attention.`,
            severity: 'high',
            actionItems: ['Review and prioritize overdue tasks'],
          });
        }
        
        const correlationInsights = generateCorrelationInsights(tasks, habits, dailyPlans);
        generatedInsights.push(...correlationInsights);
        
        clearInsights();
        for (const insight of generatedInsights) {
          await addInsight(insight);
        }
        setAnalysisComplete(true);
      } finally {
        setIsAnalyzing(false);
      }
    };


  const productivityScore = Math.min(100, Math.round((completedTasks.length / Math.max(1, tasks.length)) * 50 + (totalStreak / Math.max(1, habits.length * 7)) * 30 + (1 - missedTasks.length / Math.max(1, tasks.length)) * 20));

  const insightConfig = {
    procrastination: { icon: Clock, color: 'border-accent/30 bg-accent/10', iconColor: 'text-accent' },
    burnout: { icon: AlertTriangle, color: 'border-destructive/30 bg-destructive/10', iconColor: 'text-destructive' },
    productivity: { icon: TrendingUp, color: 'border-secondary/30 bg-secondary/10', iconColor: 'text-secondary' },
    goal: { icon: Target, color: 'border-primary/30 bg-primary/10', iconColor: 'text-primary' },
    suggestion: { icon: Brain, color: 'border-purple-500/30 bg-purple-500/10', iconColor: 'text-purple-500' },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold flex items-center gap-3">
            AI Insights
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-secondary px-3 py-1 text-xs font-semibold text-white">
              <SparklesIcon className="h-3 w-3" />
              AI
            </span>
          </h1>
          <p className="text-muted-foreground mt-1">Intelligent analysis of your productivity and deadlines</p>
        </div>
        <Button onClick={generateInsights} disabled={isAnalyzing} className="shrink-0 bg-gradient-to-r from-primary to-secondary">
          {isAnalyzing ? (
            <>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="h-4 w-4 rounded-full border-2 border-white border-t-transparent mr-2" />
              Analyzing...
            </>
          ) : (
            <>
              <Brain className="mr-2 h-4 w-4" />
              Analyze My Data
            </>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { title: 'Productivity', value: `${productivityScore}%`, icon: TrendingUp, color: 'primary' },
          { title: 'Completed', value: completedTasks.length, icon: CheckCircle2, color: 'secondary' },
          { title: 'Habit Streak', value: `${totalStreak}d`, icon: Flame, color: 'accent' },
          { title: 'Overdue', value: deadlineAnalysis.overdueTasks.length, icon: AlertTriangle, color: deadlineAnalysis.overdueTasks.length > 0 ? 'destructive' : 'muted' },
          { title: 'Due Today', value: deadlineAnalysis.todayTasks.length, icon: Calendar, color: deadlineAnalysis.todayTasks.length > 0 ? 'accent' : 'muted' },
          { title: 'This Week', value: deadlineAnalysis.upcomingTasks.length, icon: Target, color: 'primary' },
        ].map((stat, i) => (
          <motion.div key={stat.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-card rounded-[18px] border border-border p-4">
            <div className="flex flex-col items-center text-center gap-2">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                stat.color === 'primary' ? 'bg-primary/20' : 
                stat.color === 'secondary' ? 'bg-secondary/20' : 
                stat.color === 'accent' ? 'bg-accent/20' : 
                stat.color === 'destructive' ? 'bg-destructive/20' : 'bg-muted'
              }`}>
                <stat.icon className={`h-5 w-5 ${
                  stat.color === 'primary' ? 'text-primary' : 
                  stat.color === 'secondary' ? 'text-secondary' : 
                  stat.color === 'accent' ? 'text-accent' : 
                  stat.color === 'destructive' ? 'text-destructive' : 'text-muted-foreground'
                }`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.title}</p>
                <p className="text-xl font-bold">{stat.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {(deadlineAnalysis.overdueTasks.length > 0 || deadlineAnalysis.todayTasks.length >= 3) && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="bg-destructive/10 border border-destructive/30 rounded-xl p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-destructive">Deadline Attention Required</h4>
              <p className="text-sm text-muted-foreground mt-1">
                {deadlineAnalysis.overdueTasks.length > 0 && (
                  <span className="block">
                    <strong>{deadlineAnalysis.overdueTasks.length} overdue:</strong> {deadlineAnalysis.overdueTasks.slice(0, 2).map(t => t.title).join(', ')}{deadlineAnalysis.overdueTasks.length > 2 ? '...' : ''}
                  </span>
                )}
                {deadlineAnalysis.todayTasks.length > 0 && (
                  <span className="block mt-1">
                    <strong>{deadlineAnalysis.todayTasks.length} due today:</strong> {deadlineAnalysis.todayTasks.slice(0, 2).map(t => t.title).join(', ')}{deadlineAnalysis.todayTasks.length > 2 ? '...' : ''}
                  </span>
                )}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {!analysisComplete && insights.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-[18px] border border-border p-8 text-center">
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mx-auto mb-4">
            <Brain className="h-10 w-10 text-primary" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Ready to Analyze</h3>
          <p className="text-muted-foreground max-w-md mx-auto mb-6">Click &quot;Analyze My Data&quot; to get AI-powered insights about your productivity patterns and deadline management.</p>
          <Button onClick={generateInsights} className="bg-gradient-to-r from-primary to-secondary">
            <SparklesIcon className="mr-2 h-4 w-4" />
            Start Analysis
          </Button>
        </motion.div>
      ) : isAnalyzing ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-card rounded-[18px] border border-border p-8 text-center">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }} className="h-16 w-16 rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">Analyzing Your Data...</h3>
          <p className="text-muted-foreground">AI is processing your tasks, habits, deadlines, and patterns</p>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-accent" />
              AI Insights ({insights.length})
            </h2>
            <Button variant="ghost" size="sm" onClick={generateInsights}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
          {insights.map((insight, index) => {
            const config = insightConfig[insight.type];
            const Icon = config.icon;
            return (
              <motion.div key={insight.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }} className={`rounded-[18px] border p-4 ${config.color}`}>
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-xl bg-background/50 ${config.iconColor}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold">{insight.title}</h4>
                      {insight.severity && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${insight.severity === 'high' ? 'bg-destructive/20 text-destructive' : insight.severity === 'medium' ? 'bg-accent/20 text-accent' : 'bg-secondary/20 text-secondary'}`}>
                          {insight.severity}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{insight.description}</p>
                    {insight.actionItems && insight.actionItems.length > 0 && (
                      <ul className="space-y-1 mt-3">
                        {insight.actionItems.map((item, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm">
                            <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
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
