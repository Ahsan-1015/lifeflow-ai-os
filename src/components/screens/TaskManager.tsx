'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { Plus, CheckSquare, Clock, Trash2, Edit2, Calendar, Check, X, RefreshCw, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FocusTimer } from '@/components/ui/FocusTimer';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { Priority, Task, TaskStatus } from '@/lib/types';

export function TaskManager() {
  const { tasks, addTask, updateTask, deleteTask, completeTask } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<'all' | Priority | TaskStatus>('all');
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [deadline, setDeadline] = useState('');
  const [category, setCategory] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingTask) {
      updateTask(editingTask.id, { title, description, priority, deadline: deadline || undefined, category: category || undefined });
      setEditingTask(null);
    } else {
      addTask({ title, description, priority, deadline: deadline || undefined, category: category || undefined });
    }
    resetForm();
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPriority('medium');
    setDeadline('');
    setCategory('');
    setShowForm(false);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setPriority(task.priority);
    setDeadline(task.deadline ? format(new Date(task.deadline), "yyyy-MM-dd'T'HH:mm") : '');
    setCategory(task.category || '');
    setShowForm(true);
  };

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'all') return true;
    if (['high', 'medium', 'low'].includes(filter)) return task.priority === filter;
    return task.status === filter;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    if (a.status === 'completed' && b.status !== 'completed') return 1;
    if (a.status !== 'completed' && b.status === 'completed') return -1;
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Task Manager</h1>
          <p className="text-muted-foreground mt-1">{tasks.filter((t) => t.status !== 'completed').length} pending tasks</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" /> Add Task
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { value: 'all', label: 'All' },
          { value: 'pending', label: 'Pending' },
          { value: 'completed', label: 'Completed' },
          { value: 'high', label: 'High Priority' },
          { value: 'medium', label: 'Medium' },
          { value: 'low', label: 'Low' },
        ].map((item) => (
          <Button
            key={item.value}
            variant={filter === item.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(item.value as typeof filter)}
            className="rounded-full"
          >
            {item.label}
          </Button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-card rounded-[18px] border border-border p-5 overflow-hidden"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{editingTask ? 'Edit Task' : 'New Task'}</h3>
                <button type="button" onClick={() => { resetForm(); setEditingTask(null); }} className="p-1 rounded hover:bg-muted">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Task Title</Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter task title..." className="rounded-xl" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category (optional)</Label>
                  <Input id="category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Work, Personal, Health..." className="rounded-xl" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add more details..." className="rounded-xl resize-none" rows={2} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <div className="flex gap-2">
                    {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        className={cn(
                          'flex-1 py-2 px-3 rounded-xl border transition-colors capitalize',
                          priority === p
                            ? p === 'high' ? 'bg-destructive/20 border-destructive text-destructive' : p === 'medium' ? 'bg-accent/20 border-accent text-accent' : 'bg-secondary/20 border-secondary text-secondary'
                            : 'border-border hover:bg-muted'
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deadline">Deadline (optional)</Label>
                  <Input id="deadline" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="rounded-xl" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                <Button type="submit">{editingTask ? 'Update Task' : 'Add Task'}</Button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4">
        {sortedTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <CheckSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">No tasks found</h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">{filter === 'all' ? "You haven't created any tasks yet." : "No tasks match the selected filter."}</p>
            {filter === 'all' && (
              <Button onClick={() => setShowForm(true)} className="mt-4">
                <Plus className="mr-2 h-4 w-4" /> Add Your First Task
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {sortedTasks.map((task, index) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className={cn('bg-card rounded-[18px] border border-border p-4 hover:shadow-lg transition-shadow', task.status === 'completed' && 'opacity-60')}
              >
                <div className="flex items-start gap-4">
                  <button
                    onClick={() => task.status !== 'completed' && completeTask(task.id)}
                    className={cn(
                      'h-6 w-6 rounded-lg border-2 flex items-center justify-center transition-colors mt-0.5 shrink-0',
                      task.status === 'completed' ? 'bg-secondary border-secondary text-white' : 'border-muted-foreground hover:border-secondary hover:bg-secondary/20'
                    )}
                  >
                    {task.status === 'completed' && <Check className="h-4 w-4" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className={cn('font-semibold', task.status === 'completed' && 'line-through text-muted-foreground')}>{task.title}</h3>
                        {task.description && <p className="text-sm text-muted-foreground mt-1">{task.description}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={cn(
                          'inline-flex items-center rounded-full border font-medium capitalize text-xs px-2 py-0.5',
                          task.priority === 'high' ? 'bg-destructive/20 text-destructive border-destructive/30' :
                          task.priority === 'medium' ? 'bg-accent/20 text-accent border-accent/30' :
                          'bg-secondary/20 text-secondary border-secondary/30'
                        )}>
                          {task.priority}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-muted-foreground">
                      {task.deadline && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {(() => {
                            const date = new Date(task.deadline);
                            return isNaN(date.getTime()) ? 'Invalid date' : format(date, 'MMM d, h:mm a');
                          })()}
                        </span>
                      )}
                      {task.category && <span className="px-2 py-0.5 rounded-full bg-muted text-xs">{task.category}</span>}
                      {task.autoRescheduled && (
                        <span className="flex items-center gap-1 text-accent">
                          <RefreshCw className="h-3.5 w-3.5" /> Auto-rescheduled
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                      {task.status !== 'completed' && (
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          onClick={() => setFocusTask(task)} 
                          className="h-8 bg-accent/10 text-accent hover:bg-accent/20 border-accent/20"
                        >
                          <Timer className="h-3.5 w-3.5 mr-1" /> Focus
                        </Button>
                      )}
                      {task.status !== 'completed' && (
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(task)} className="h-8">
                          <Edit2 className="h-3.5 w-3.5 mr-1" /> Edit
                        </Button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 text-destructive hover:text-destructive">
                            <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete your task "{task.title}".
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => deleteTask(task.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {focusTask && (
          <FocusTimer 
            taskId={focusTask.id} 
            taskTitle={focusTask.title} 
            onClose={() => setFocusTask(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}
