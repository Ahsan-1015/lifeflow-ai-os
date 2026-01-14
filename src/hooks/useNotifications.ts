'use client';

import { useEffect, useRef } from 'react';
import { useStore } from '@/lib/store';
import { format, isSameDay, parseISO, addMinutes, isAfter, isBefore } from 'date-fns';

export function useNotifications() {
  const { user, tasks, habits, addNotification } = useStore();
  const lastCheckRef = useRef<Date>(new Date());
  const dailyReminderSentRef = useRef<string | null>(null);

  // Request permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!user || !user.settings.notifications) return;

    const checkInterval = setInterval(() => {
      const now = new Date();
      const todayStr = format(now, 'yyyy-MM-dd');

      // 1. Daily Morning Reminder
      const [reminderHour, reminderMinute] = user.settings.reminderTime.split(':').map(Number);
      const reminderTime = new Date(now);
      reminderTime.setHours(reminderHour, reminderMinute, 0, 0);

      if (
        isAfter(now, reminderTime) &&
        dailyReminderSentRef.current !== todayStr &&
        isBefore(now, addMinutes(reminderTime, 30)) // Only within 30 mins of the time
      ) {
        addNotification({
          title: 'Daily Planning Reminder',
          message: "Good morning! Time to check your plan for today and stay on track.",
          type: 'reminder',
        });
        dailyReminderSentRef.current = todayStr;
      }

      // 2. Task Deadlines (within next 30 mins)
      tasks.forEach(task => {
        if (task.status === 'pending' && task.deadline) {
          const deadline = parseISO(task.deadline);
          const thirtyMinsFromNow = addMinutes(now, 30);
          
          if (isAfter(deadline, now) && isBefore(deadline, thirtyMinsFromNow)) {
            // Check if we already notified for this task by checking if a notification exists
            const existingNotification = useStore.getState().notifications.find(
              n => n.type === 'task' && n.title.includes(task.title) && isSameDay(parseISO(n.createdAt), now)
            );

            if (!existingNotification) {
              addNotification({
                title: 'Upcoming Task Deadline',
                message: `The deadline for "${task.title}" is approaching in less than 30 minutes.`,
                type: 'task',
              });
            }
          }
        }
      });

      // 3. Habit Reminders
      habits.forEach(habit => {
        if (habit.reminderTime) {
          const [h, m] = habit.reminderTime.split(':').map(Number);
          const habitTime = new Date(now);
          habitTime.setHours(h, m, 0, 0);

          if (
            isAfter(now, habitTime) && 
            isBefore(now, addMinutes(habitTime, 5)) &&
            !habit.completedDates.includes(todayStr)
          ) {
            // Simple logic to avoid double notifications: check if we just checked
            if (isBefore(lastCheckRef.current, habitTime)) {
              addNotification({
                title: 'Habit Reminder',
                message: `Don't forget to complete your habit: ${habit.title}`,
                type: 'habit',
              });
            }
          }
        }
      });

      lastCheckRef.current = now;
    }, 60000); // Check every minute

    return () => clearInterval(checkInterval);
  }, [user, tasks, habits, addNotification]);
}
