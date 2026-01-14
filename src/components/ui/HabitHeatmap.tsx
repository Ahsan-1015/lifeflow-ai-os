'use client';

import { useMemo } from 'react';
import { format, subDays, startOfDay, isSameDay } from 'date-fns';
import { motion } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface HabitHeatmapProps {
  completedDates: string[];
  color?: string;
}

export function HabitHeatmap({ completedDates, color = '#5B5FFF' }: HabitHeatmapProps) {
  const days = useMemo(() => {
    const today = startOfDay(new Date());
    const result = [];
    // Show last 12 weeks (84 days)
    for (let i = 83; i >= 0; i--) {
      const date = subDays(today, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      const isCompleted = completedDates.some(d => isSameDay(new Date(d), date));
      result.push({
        date: dateStr,
        isCompleted,
        dayOfWeek: date.getDay(),
      });
    }
    return result;
  }, [completedDates]);

  // Group by weeks for the grid
  const weeks = useMemo(() => {
    const result: (typeof days)[] = [];
    let currentWeek: typeof days = [];
    
    // Find the first Monday or just pad the beginning
    const firstDate = new Date(days[0].date);
    const padding = firstDate.getDay() === 0 ? 6 : firstDate.getDay() - 1; // Adjust for Monday start if needed, but 0 is Sunday
    
    // Simple 7-day chunks for now
    for (let i = 0; i < days.length; i += 7) {
      result.push(days.slice(i, i + 7));
    }
    return result;
  }, [days]);

  return (
    <div className="mt-4 p-4 rounded-xl bg-muted/30 border border-border/50">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Activity Heatmap</h4>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <span>Less</span>
          <div className="h-2 w-2 rounded-sm bg-muted-foreground/20" />
          <div className="h-2 w-2 rounded-sm" style={{ backgroundColor: color, opacity: 0.4 }} />
          <div className="h-2 w-2 rounded-sm" style={{ backgroundColor: color, opacity: 0.7 }} />
          <div className="h-2 w-2 rounded-sm" style={{ backgroundColor: color }} />
          <span>More</span>
        </div>
      </div>
      
      <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
        <TooltipProvider>
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="flex flex-col gap-1.5 shrink-0">
              {week.map((day) => (
                <Tooltip key={day.date}>
                  <TooltipTrigger asChild>
                    <motion.div
                      whileHover={{ scale: 1.2, zIndex: 10 }}
                      className={cn(
                        "h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-sm transition-colors",
                        day.isCompleted ? "" : "bg-muted-foreground/10 hover:bg-muted-foreground/20"
                      )}
                      style={{ 
                        backgroundColor: day.isCompleted ? color : undefined,
                        opacity: day.isCompleted ? 0.9 : undefined
                      }}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    <p className="text-xs font-medium">
                      {format(new Date(day.date), 'MMM d, yyyy')}
                      <br />
                      <span className={day.isCompleted ? "text-primary" : "text-muted-foreground"}>
                        {day.isCompleted ? "Completed" : "Not completed"}
                      </span>
                    </p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          ))}
        </TooltipProvider>
      </div>
      
      <div className="flex justify-between mt-2 text-[10px] text-muted-foreground px-1">
        <span>{format(subDays(new Date(), 83), 'MMM')}</span>
        <span>{format(subDays(new Date(), 42), 'MMM')}</span>
        <span>Today</span>
      </div>
    </div>
  );
}
