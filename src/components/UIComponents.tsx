'use client';

import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
  Sparkles as SparklesIcon,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Clock,
  Flame,
  Target,
  Zap,
  Brain,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  color?: 'primary' | 'secondary' | 'accent' | 'destructive';
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  trendValue,
  color = 'primary',
  className,
}: StatCardProps) {
  const colorClasses = {
    primary: 'from-primary/20 to-primary/5 border-primary/20',
    secondary: 'from-secondary/20 to-secondary/5 border-secondary/20',
    accent: 'from-accent/20 to-accent/5 border-accent/20',
    destructive: 'from-destructive/20 to-destructive/5 border-destructive/20',
  };

  const iconColors = {
    primary: 'text-primary',
    secondary: 'text-secondary',
    accent: 'text-accent',
    destructive: 'text-destructive',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'relative overflow-hidden rounded-[18px] border bg-gradient-to-br p-5',
        colorClasses[color],
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          {trend && trendValue && (
            <div className="flex items-center gap-1">
              {trend === 'up' ? (
                <TrendingUp className="h-3 w-3 text-secondary" />
              ) : trend === 'down' ? (
                <TrendingDown className="h-3 w-3 text-destructive" />
              ) : null}
              <span
                className={cn(
                  'text-xs font-medium',
                  trend === 'up' && 'text-secondary',
                  trend === 'down' && 'text-destructive'
                )}
              >
                {trendValue}
              </span>
            </div>
          )}
        </div>
        {icon && <div className={cn('p-2 rounded-xl bg-background/50', iconColors[color])}>{icon}</div>}
      </div>
    </motion.div>
  );
}

interface PriorityBadgeProps {
  priority: 'high' | 'medium' | 'low';
  size?: 'sm' | 'md';
}

export function PriorityBadge({ priority, size = 'md' }: PriorityBadgeProps) {
  const colors = {
    high: 'bg-destructive/20 text-destructive border-destructive/30',
    medium: 'bg-accent/20 text-accent border-accent/30',
    low: 'bg-secondary/20 text-secondary border-secondary/30',
  };

  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-3 py-1',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium capitalize',
        colors[priority],
        sizes[size]
      )}
    >
      {priority}
    </span>
  );
}

interface StatusBadgeProps {
  status: 'pending' | 'in_progress' | 'completed' | 'missed';
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const colors = {
    pending: 'bg-muted text-muted-foreground border-muted',
    in_progress: 'bg-primary/20 text-primary border-primary/30',
    completed: 'bg-secondary/20 text-secondary border-secondary/30',
    missed: 'bg-destructive/20 text-destructive border-destructive/30',
  };

  const icons = {
    pending: <Clock className="h-3 w-3" />,
    in_progress: <Zap className="h-3 w-3" />,
    completed: <CheckCircle className="h-3 w-3" />,
    missed: <AlertCircle className="h-3 w-3" />,
  };

  const labels = {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
    missed: 'Missed',
  };

  const sizes = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-sm px-3 py-1 gap-1.5',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium',
        colors[status],
        sizes[size]
      )}
    >
      {icons[status]}
      {labels[status]}
    </span>
  );
}

interface StreakBadgeProps {
  streak: number;
  isGlowing?: boolean;
}

export function StreakBadge({ streak, isGlowing = false }: StreakBadgeProps) {
  return (
    <motion.div
      animate={
        isGlowing
          ? {
              boxShadow: [
                '0 0 5px #FFB703, 0 0 10px #FFB703',
                '0 0 20px #FFB703, 0 0 30px #FFB703',
                '0 0 5px #FFB703, 0 0 10px #FFB703',
              ],
            }
          : {}
      }
      transition={{ duration: 2, repeat: Infinity }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold',
        'bg-gradient-to-r from-accent to-orange-500 text-black'
      )}
    >
      <Flame className="h-4 w-4" />
      {streak} day{streak !== 1 ? 's' : ''}
    </motion.div>
  );
}

interface AIBadgeProps {
  label?: string;
}

export function AIBadge({ label = 'AI Powered' }: AIBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-secondary px-3 py-1 text-xs font-semibold text-white">
      <SparklesIcon className="h-3 w-3" />
      {label}
    </span>
  );
}

interface InsightCardProps {
  type: 'procrastination' | 'burnout' | 'productivity' | 'goal' | 'suggestion';
  title: string;
  description: string;
  severity?: 'low' | 'medium' | 'high';
  actionItems?: string[];
  className?: string;
}

export function InsightCard({
  type,
  title,
  description,
  severity,
  actionItems,
  className,
}: InsightCardProps) {
  const typeConfig = {
    procrastination: {
      icon: <Clock className="h-5 w-5" />,
      color: 'border-accent/30 bg-accent/10',
      iconColor: 'text-accent',
    },
    burnout: {
      icon: <AlertTriangle className="h-5 w-5" />,
      color: 'border-destructive/30 bg-destructive/10',
      iconColor: 'text-destructive',
    },
    productivity: {
      icon: <TrendingUp className="h-5 w-5" />,
      color: 'border-secondary/30 bg-secondary/10',
      iconColor: 'text-secondary',
    },
    goal: {
      icon: <Target className="h-5 w-5" />,
      color: 'border-primary/30 bg-primary/10',
      iconColor: 'text-primary',
    },
    suggestion: {
      icon: <Brain className="h-5 w-5" />,
      color: 'border-purple-500/30 bg-purple-500/10',
      iconColor: 'text-purple-500',
    },
  };

  const config = typeConfig[type];

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={cn('rounded-[18px] border p-4', config.color, className)}
    >
      <div className="flex items-start gap-3">
        <div className={cn('p-2 rounded-xl bg-background/50', config.iconColor)}>{config.icon}</div>
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">{title}</h4>
            {severity && (
              <span
                className={cn(
                  'text-xs px-2 py-0.5 rounded-full font-medium',
                  severity === 'high' && 'bg-destructive/20 text-destructive',
                  severity === 'medium' && 'bg-accent/20 text-accent',
                  severity === 'low' && 'bg-secondary/20 text-secondary'
                )}
              >
                {severity}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
          {actionItems && actionItems.length > 0 && (
            <ul className="space-y-1 mt-3">
              {actionItems.map((item, i) => (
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
}

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
      {icon && <div className="mb-4 text-muted-foreground">{icon}</div>}
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  className?: string;
  children?: ReactNode;
}

export function ProgressRing({
  progress,
  size = 80,
  strokeWidth = 8,
  color = '#5B5FFF',
  className,
  children,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/30"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{
            strokeDasharray: circumference,
          }}
        />
      </svg>
      {children && <div className="absolute inset-0 flex items-center justify-center">{children}</div>}
    </div>
  );
}

interface MoodEmojiProps {
  mood: 'great' | 'good' | 'okay' | 'bad' | 'terrible';
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  onClick?: () => void;
}

export function MoodEmoji({ mood, size = 'md', selected = false, onClick }: MoodEmojiProps) {
  const emojis = {
    great: '😄',
    good: '🙂',
    okay: '😐',
    bad: '😔',
    terrible: '😢',
  };

  const sizes = {
    sm: 'text-xl p-1.5',
    md: 'text-2xl p-2',
    lg: 'text-3xl p-3',
  };

  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        'rounded-xl transition-colors',
        sizes[size],
        selected ? 'bg-primary/20 ring-2 ring-primary' : 'bg-muted hover:bg-muted/80'
      )}
    >
      {emojis[mood]}
    </motion.button>
  );
}
