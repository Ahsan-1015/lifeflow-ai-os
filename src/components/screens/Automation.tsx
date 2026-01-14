'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Plus, Trash2, RefreshCw, Award, Bell, Calendar, CheckCircle, AlertTriangle, X, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { AutomationRule } from '@/lib/types';

const triggerOptions = [
  { value: 'habit_completed', label: 'Habit Completed', icon: CheckCircle },
  { value: 'task_missed', label: 'Task Missed', icon: AlertTriangle },
  { value: 'weekly_review', label: 'Weekly Review', icon: Calendar },
  { value: 'streak_broken', label: 'Streak Broken', icon: RefreshCw },
  { value: 'goal_achieved', label: 'Goal Achieved', icon: Target },
];

const actionOptions = [
  { value: 'reward', label: 'Show Reward', icon: Award },
  { value: 'reschedule', label: 'Auto Reschedule', icon: RefreshCw },
  { value: 'notify', label: 'Send Notification', icon: Bell },
  { value: 'generate_report', label: 'Generate Report', icon: Calendar },
];

export function Automation() {
  const { automationRules, addAutomationRule, updateAutomationRule, deleteAutomationRule } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState<AutomationRule['trigger']>('habit_completed');
  const [action, setAction] = useState<AutomationRule['action']>('reward');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addAutomationRule({ name, trigger, action, enabled: true });
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setTrigger('habit_completed');
    setAction('reward');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Automation Engine</h1>
          <p className="text-muted-foreground mt-1">Automate your productivity workflows</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" /> New Rule
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Zap, label: 'Total Rules', value: automationRules.length, color: 'primary' },
          { icon: CheckCircle, label: 'Active Rules', value: automationRules.filter((r) => r.enabled).length, color: 'secondary' },
          { icon: RefreshCw, label: 'Runs Today', value: 12, color: 'accent' },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="bg-card rounded-[18px] border border-border p-5">
            <div className="flex items-center gap-3">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${stat.color === 'primary' ? 'bg-primary/20' : stat.color === 'secondary' ? 'bg-secondary/20' : 'bg-accent/20'}`}>
                <stat.icon className={`h-6 w-6 ${stat.color === 'primary' ? 'text-primary' : stat.color === 'secondary' ? 'text-secondary' : 'text-accent'}`} />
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
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-card rounded-[18px] border border-border p-5 overflow-hidden">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Create Automation Rule</h3>
                <button type="button" onClick={resetForm} className="p-1 rounded hover:bg-muted"><X className="h-5 w-5" /></button>
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Rule Name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Celebrate habit streaks" className="rounded-xl" required />
              </div>
              <div className="space-y-2">
                <Label>When this happens (Trigger)</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {triggerOptions.map((option) => {
                    const Icon = option.icon;
                    return (
                      <button key={option.value} type="button" onClick={() => setTrigger(option.value as AutomationRule['trigger'])} className={cn('flex items-center gap-2 p-3 rounded-xl border transition-colors text-left', trigger === option.value ? 'bg-primary/20 border-primary text-primary' : 'border-border hover:bg-muted')}>
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="text-sm font-medium">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Do this (Action)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {actionOptions.map((option) => {
                    const Icon = option.icon;
                    return (
                      <button key={option.value} type="button" onClick={() => setAction(option.value as AutomationRule['action'])} className={cn('flex items-center gap-2 p-3 rounded-xl border transition-colors text-left', action === option.value ? 'bg-secondary/20 border-secondary text-secondary' : 'border-border hover:bg-muted')}>
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="text-sm font-medium">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                <Button type="submit">Create Rule</Button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {automationRules.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Zap className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">No automation rules</h3>
          <p className="mt-1 text-sm text-muted-foreground max-w-sm">Create automation rules to streamline your productivity workflow.</p>
          <Button onClick={() => setShowForm(true)} className="mt-4">
            <Plus className="mr-2 h-4 w-4" /> Create Your First Rule
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {automationRules.map((rule, index) => {
            const triggerConfig = triggerOptions.find((t) => t.value === rule.trigger);
            const actionConfig = actionOptions.find((a) => a.value === rule.action);
            const TriggerIcon = triggerConfig?.icon || Zap;
            const ActionIcon = actionConfig?.icon || Zap;
            return (
              <motion.div key={rule.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className={cn('bg-card rounded-[18px] border border-border p-5 transition-all', !rule.enabled && 'opacity-60')}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                      <Zap className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{rule.name}</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium"><TriggerIcon className="h-3 w-3" />{triggerConfig?.label}</span>
                        <span className="text-muted-foreground">→</span>
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-secondary/10 text-secondary text-xs font-medium"><ActionIcon className="h-3 w-3" />{actionConfig?.label}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch checked={rule.enabled} onCheckedChange={(checked) => updateAutomationRule(rule.id, { enabled: checked })} />
                    <Button variant="ghost" size="sm" onClick={() => deleteAutomationRule(rule.id)} className="text-destructive hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
