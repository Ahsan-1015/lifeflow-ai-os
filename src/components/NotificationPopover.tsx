'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { 
  Bell, 
  CheckSquare, 
  Repeat, 
  Calendar, 
  Brain, 
  Trash2, 
  CheckCircle2, 
  X,
  Clock
} from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';

interface NotificationPopoverProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationPopover({ isOpen, onClose }: NotificationPopoverProps) {
  const { notifications, markNotificationAsRead, clearNotifications } = useStore();
  const unreadCount = notifications.filter(n => n.status === 'unread').length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'task': return CheckSquare;
      case 'habit': return Repeat;
      case 'reminder': return Calendar;
      case 'insight': return Brain;
      default: return Bell;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'task': return 'text-blue-500 bg-blue-500/10';
      case 'habit': return 'text-emerald-500 bg-emerald-500/10';
      case 'reminder': return 'text-amber-500 bg-amber-500/10';
      case 'insight': return 'text-purple-500 bg-purple-500/10';
      default: return 'text-primary bg-primary/10';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-card border border-border rounded-2xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={clearNotifications}
                  title="Clear all"
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={onClose}
                  className="h-8 w-8 rounded-lg"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4 opacity-50">
                    <Bell className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground font-medium">All caught up!</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">No new notifications at the moment.</p>
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {notifications.map((notification) => {
                    const Icon = getIcon(notification.type);
                    return (
                      <motion.div
                        key={notification.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className={cn(
                          "p-4 transition-colors relative group",
                          notification.status === 'unread' ? "bg-primary/5" : "hover:bg-muted/50"
                        )}
                      >
                        <div className="flex gap-4">
                          <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110", getTypeColor(notification.type))}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className={cn("text-sm font-semibold truncate", notification.status === 'unread' ? "text-foreground" : "text-muted-foreground")}>
                                {notification.title}
                              </p>
                              {notification.status === 'unread' && (
                                <button 
                                  onClick={() => markNotificationAsRead(notification.id)}
                                  className="p-1 rounded-full hover:bg-primary/20 text-primary transition-colors"
                                  title="Mark as read"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5 leading-relaxed">
                              {notification.message}
                            </p>
                            <div className="flex items-center gap-3 mt-2">
                              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-muted-foreground/60">
                                <Clock className="h-3 w-3" />
                                {formatDistanceToNow(parseISO(notification.createdAt), { addSuffix: true })}
                              </span>
                              <span className={cn("text-[10px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded", getTypeColor(notification.type))}>
                                {notification.type}
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {notifications.length > 0 && (
              <div className="p-3 bg-muted/30 border-t border-border">
                <Button 
                  variant="ghost" 
                  className="w-full text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-all py-2"
                  onClick={onClose}
                >
                  Close Panel
                </Button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
