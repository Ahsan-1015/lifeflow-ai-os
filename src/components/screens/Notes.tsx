'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { 
  Plus, FileText, X, Trash2, Edit2, Search, SparklesIcon, 
  List, Tag, Pin, Star, Mic, Maximize2, Minimize2, 
  History, CheckSquare, Eye, Save, CornerUpLeft, Wand2,
  CheckCircle2, AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { Note, Task } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

const formatDate = (dateStr: string, formatStr: string) => {
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'Unknown date';
    return format(date, formatStr);
  } catch {
    return 'Unknown date';
  }
};

// Simple Markdown Preview Component
const MarkdownPreview = ({ content }: { content: string }) => {
  const lines = content.split('\n');
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none">
      {lines.map((line, i) => {
        if (line.startsWith('# ')) return <h1 key={i} className="text-2xl font-bold mt-4 mb-2">{line.substring(2)}</h1>;
        if (line.startsWith('## ')) return <h2 key={i} className="text-xl font-bold mt-3 mb-1">{line.substring(3)}</h2>;
        if (line.startsWith('### ')) return <h3 key={i} className="text-lg font-bold mt-2 mb-1">{line.substring(4)}</h3>;
        if (line.startsWith('- [ ] ')) return (
          <div key={i} className="flex items-center gap-2 my-1">
            <div className="w-4 h-4 border border-border rounded" />
            <span>{line.substring(6)}</span>
          </div>
        );
        if (line.startsWith('- [x] ')) return (
          <div key={i} className="flex items-center gap-2 my-1">
            <div className="w-4 h-4 bg-primary rounded flex items-center justify-center">
              <CheckCircle2 className="h-3 w-3 text-white" />
            </div>
            <span className="line-through text-muted-foreground">{line.substring(6)}</span>
          </div>
        );
        if (line.startsWith('- ') || line.startsWith('* ')) return (
          <li key={i} className="ml-4">{line.substring(2)}</li>
        );
        
        // Simple note link rendering [[Title]]
        const parts = line.split(/(\[\[.*?\]\])/g);
        if (parts.length > 1) {
          return (
            <p key={i} className="min-h-[1em]">
              {parts.map((part, j) => {
                if (part.startsWith('[[') && part.endsWith(']]')) {
                  return (
                    <span key={j} className="text-primary font-medium cursor-pointer hover:underline bg-primary/5 px-1 rounded">
                      {part.substring(2, part.length - 2)}
                    </span>
                  );
                }
                return part;
              })}
            </p>
          );
        }
        
        return <p key={i} className="min-h-[1em]">{line}</p>;
      })}
    </div>
  );
};

export function Notes() {
  const { notes, addNote, updateNote, deleteNote, togglePinNote, toggleFavoriteNote, addTask } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isExtractingTasks, setIsExtractingTasks] = useState(false);
    const [isAutoTagging, setIsAutoTagging] = useState(false);
    const [isSuggestingContent, setIsSuggestingContent] = useState(false);
    const [contentSuggestions, setContentSuggestions] = useState<string[]>([]);
    const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [summary, setSummary] = useState('');
  const [keyPoints, setKeyPoints] = useState<string[]>([]);
  const [isReadingMode, setIsReadingMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [activeTab, setActiveTab] = useState('edit');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState(false);

  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-save logic
  useEffect(() => {
    if (editingNote && (title !== editingNote.title || content !== editingNote.content)) {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      
      setIsAutoSaving(true);
      autoSaveTimerRef.current = setTimeout(async () => {
        const tagsArray = tags.split(',').map((t) => t.trim()).filter(Boolean);
        await updateNote(editingNote.id, { title, content, tags: tagsArray });
        setLastSaved(new Date());
        setIsAutoSaving(false);
      }, 2000);
    }
    
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [title, content, tags, editingNote, updateNote]);

  // Sync state when editing a note
  useEffect(() => {
    if (editingNote) {
      setSummary(editingNote.summary || '');
      setKeyPoints(editingNote.keyPoints || []);
      setSuggestedTags([]);
    }
  }, [editingNote]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const tagsArray = tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (editingNote) {
      await updateNote(editingNote.id, { title, content, tags: tagsArray });
      setEditingNote(null);
    } else {
      await addNote({ title, content, tags: tagsArray });
    }
    resetForm();
    toast.success('Note saved successfully');
  };

  const resetForm = () => {
    setTitle('');
    setContent('');
    setTags('');
    setShowForm(false);
    setSummary('');
    setKeyPoints([]);
    setEditingNote(null);
    setLastSaved(null);
  };

  const handleEdit = (note: Note) => {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setTags(note.tags?.join(', ') || '');
    setShowForm(true);
    setSelectedNote(null);
    setActiveTab('edit');
  };

  const handleSummarize = async () => {
    if (!content.trim()) return;
    setIsSummarizing(true);
    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'summarize', content }),
      });
      const data = await response.json();
      
      if (data.error) throw new Error(data.error);
      
      setSummary(data.summary);
      setKeyPoints(data.keyPoints);
      
      if (editingNote) {
        await updateNote(editingNote.id, { 
          summary: data.summary, 
          keyPoints: data.keyPoints 
        });
      }
      toast.success('AI Insights generated');
    } catch (error) {
      console.error('Summarize error:', error);
      toast.error('Failed to generate AI insights');
    } finally {
      setIsSummarizing(false);
    }
  };

  const extractTasks = async () => {
    if (!content.trim()) return;
    setIsExtractingTasks(true);
    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'extract_tasks', content }),
      });
      const data = await response.json();
      
      if (data.error) throw new Error(data.error);

      if (data.tasks && data.tasks.length > 0) {
        for (const task of data.tasks) {
          await addTask({
            title: task.title,
            priority: task.priority || 'medium',
            category: 'extracted'
          });
        }
        toast.success(`Extracted ${data.tasks.length} tasks to your manager`);
      } else {
        toast.info('No actionable tasks found in this note');
      }
    } catch (error) {
      console.error('Extract tasks error:', error);
      toast.error('Failed to extract tasks');
    } finally {
      setIsExtractingTasks(false);
    }
  };

    const handleAutoTag = async () => {
      if (!content.trim()) return;
      setIsAutoTagging(true);
      try {
        const response = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'auto_tag', content }),
        });
        const data = await response.json();
        
        if (data.error) throw new Error(data.error);

        if (data.tags && data.tags.length > 0) {
          setSuggestedTags(data.tags);
          toast.success(`Found ${data.tags.length} suggested tags`);
        } else {
          toast.info('Could not determine relevant tags');
        }
      } catch (error) {
        console.error('Auto-tag error:', error);
        toast.error('Failed to generate tag suggestions');
      } finally {
        setIsAutoTagging(false);
      }
    };

    const handleSuggestContent = async () => {
      if (!content.trim() && !title.trim()) return;
      setIsSuggestingContent(true);
      try {
        const response = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            action: 'suggest_content', 
            content: { title, tags: tags.split(','), content } 
          }),
        });
        const data = await response.json();
        
        if (data.error) throw new Error(data.error);

        if (data.suggestions && data.suggestions.length > 0) {
          setContentSuggestions(data.suggestions);
          toast.success('Generated content suggestions');
        }
      } catch (error) {
        console.error('Suggest content error:', error);
        toast.error('Failed to generate suggestions');
      } finally {
        setIsSuggestingContent(false);
      }
    };

    const addContentSuggestion = (suggestion: string) => {
      setContent(prev => prev + (prev.endsWith('\n') ? '' : '\n') + '- ' + suggestion + '\n');
      setContentSuggestions(prev => prev.filter(s => s !== suggestion));
    };

    const addSuggestedTag = (tag: string) => {
    const currentTags = tags.split(',').map(t => t.trim()).filter(Boolean);
    if (!currentTags.includes(tag)) {
      const newTags = [...currentTags, tag];
      setTags(newTags.join(', '));
      setSuggestedTags(prev => prev.filter(t => t !== tag));
    }
  };

  const handleVoiceToText = () => {
    if (!('webkitSpeechRecognition' in window)) {
      toast.error('Voice to text is not supported in this browser');
      return;
    }

    // @ts-ignore
    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => setIsListening(true);
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setContent(prev => prev + (prev ? ' ' : '') + transcript);
    };

    recognition.start();
  };

  const sortedNotes = [...notes].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

  const filteredNotes = sortedNotes.filter((note) =>
    note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.tags?.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className={`space-y-6 ${isReadingMode ? 'max-w-4xl mx-auto' : ''}`}>
      {!isReadingMode && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold">Notes</h1>
              <p className="text-muted-foreground mt-1">{notes.length} notes saved</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setShowForm(true)} className="shrink-0 rounded-xl">
                <Plus className="mr-2 h-4 w-4" /> New Note
              </Button>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              type="text" 
              placeholder="Search notes by title, content or tags..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
              className="pl-10 rounded-xl bg-card border-border/50 focus:border-primary/50" 
            />
          </div>
        </>
      )}

      <AnimatePresence mode="wait">
        {showForm && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`bg-card rounded-[24px] border border-border/50 shadow-2xl p-6 overflow-hidden ${isReadingMode ? 'min-h-[80vh]' : ''}`}
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-lg">{editingNote ? 'Edit Note' : 'Create Note'}</h3>
                  {isAutoSaving && (
                    <span className="text-xs text-muted-foreground animate-pulse flex items-center gap-1">
                      <Save className="h-3 w-3" /> Saving...
                    </span>
                  )}
                  {lastSaved && !isAutoSaving && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-green-500" /> Saved {format(lastSaved, 'h:mm:ss a')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => setIsReadingMode(!isReadingMode)}
                    className="rounded-full"
                  >
                    {isReadingMode ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
                  </Button>
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => { resetForm(); setEditingNote(null); setIsReadingMode(false); }} 
                    className="rounded-full hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Input 
                  id="title" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  placeholder="Note Title" 
                  className="text-xl font-bold border-none bg-transparent px-0 focus-visible:ring-0 placeholder:text-muted-foreground/50" 
                  required 
                />
              </div>

              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="bg-muted/50 p-1 rounded-xl mb-4">
                  <TabsTrigger value="edit" className="rounded-lg gap-2">
                    <Edit2 className="h-4 w-4" /> Edit
                  </TabsTrigger>
                  <TabsTrigger value="preview" className="rounded-lg gap-2">
                    <Eye className="h-4 w-4" /> Preview
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="edit" className="space-y-4 mt-0">
                  <div className="relative group">
                    <Textarea 
                      id="content" 
                      value={content} 
                      onChange={(e) => setContent(e.target.value)} 
                      placeholder="Start writing... Use markdown for headers (#), lists (-), and checkboxes (- [ ])." 
                      className={`rounded-xl border-border/50 bg-muted/20 focus:bg-background transition-all resize-none ${isReadingMode ? 'min-h-[500px]' : 'min-h-[250px]'}`} 
                      required 
                    />
                    <div className="absolute right-3 bottom-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button 
                        type="button" 
                        variant="secondary" 
                        size="icon" 
                        onClick={handleVoiceToText}
                        className={`rounded-full h-8 w-8 ${isListening ? 'bg-red-500 text-white animate-pulse' : ''}`}
                      >
                        <Mic className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="preview" className="mt-0">
                  <div className={`bg-muted/10 rounded-xl p-6 border border-border/50 overflow-auto ${isReadingMode ? 'min-h-[500px]' : 'min-h-[250px]'}`}>
                    <MarkdownPreview content={content || '*No content to preview*'} />
                  </div>
                </TabsContent>
              </Tabs>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 py-2">
                    <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-xl flex-1 min-w-[200px]">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="tags" 
                        value={tags} 
                        onChange={(e) => setTags(e.target.value)} 
                        placeholder="Add tags (comma separated)..." 
                        className="border-none bg-transparent h-6 focus-visible:ring-0 text-sm p-0" 
                      />
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={handleSummarize} 
                        disabled={!content.trim() || isSummarizing} 
                        className="gap-2 rounded-xl"
                      >
                        <Wand2 className={`h-4 w-4 text-primary ${isSummarizing ? 'animate-spin' : ''}`} />
                        {isSummarizing ? 'Processing...' : 'AI Insights'}
                      </Button>
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={handleAutoTag} 
                          disabled={!content.trim() || isAutoTagging} 
                          className="gap-2 rounded-xl"
                        >
                          <Tag className={`h-4 w-4 text-amber-500 ${isAutoTagging ? 'animate-pulse' : ''}`} />
                          {isAutoTagging ? 'Tagging...' : 'Auto-Tag'}
                        </Button>
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={handleSuggestContent} 
                          disabled={(!content.trim() && !title.trim()) || isSuggestingContent} 
                          className="gap-2 rounded-xl"
                        >
                          <SparklesIcon className={`h-4 w-4 text-purple-500 ${isSuggestingContent ? 'animate-spin' : ''}`} />
                          {isSuggestingContent ? 'Thinking...' : 'Suggest Content'}
                        </Button>
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                        onClick={extractTasks}
                        disabled={!content.trim() || isExtractingTasks}
                        className="gap-2 rounded-xl"
                      >
                        <CheckSquare className={`h-4 w-4 text-secondary ${isExtractingTasks ? 'animate-bounce' : ''}`} />
                        {isExtractingTasks ? 'Extracting...' : 'Extract Tasks'}
                        </Button>
                      </div>
                    </div>

                    {contentSuggestions.length > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }} 
                        animate={{ opacity: 1, height: 'auto' }} 
                        className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-3 mb-2"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1">
                            <SparklesIcon className="h-3 w-3" /> AI Content Suggestions
                          </span>
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm" 
                            className="h-5 px-1.5 text-[10px]"
                            onClick={() => setContentSuggestions([])}
                          >
                            <X className="h-2 w-2 mr-1" /> Dismiss
                          </Button>
                        </div>
                        <div className="flex flex-col gap-2">
                          {contentSuggestions.map((suggestion, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => addContentSuggestion(suggestion)}
                              className="text-left px-3 py-2 rounded-lg bg-background/50 hover:bg-background border border-border/50 text-xs transition-all flex items-center justify-between group"
                            >
                              <span>{suggestion}</span>
                              <Plus className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-purple-500" />
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {suggestedTags.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }} 
                      animate={{ opacity: 1, height: 'auto' }} 
                      className="flex flex-wrap items-center gap-2 pb-2"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">Suggested:</span>
                      {suggestedTags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => addSuggestedTag(tag)}
                          className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-medium border border-amber-500/20 hover:bg-amber-500/20 transition-colors flex items-center gap-1"
                        >
                          <Plus className="h-2 w-2" />
                          {tag}
                        </button>
                      ))}
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        className="h-5 px-1.5 text-[10px] text-muted-foreground"
                        onClick={() => setSuggestedTags([])}
                      >
                        <X className="h-2 w-2 mr-1" /> Clear
                      </Button>
                    </motion.div>
                  )}
                </div>


              {(summary || keyPoints.length > 0) && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-primary/5 border border-primary/10 rounded-[20px] p-5 space-y-4">
                  {summary && (
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                        <SparklesIcon className="h-3 w-3" />
                        AI Summary
                      </p>
                      <p className="text-sm leading-relaxed">{summary}</p>
                    </div>
                  )}
                  {keyPoints.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                        <List className="h-3 w-3" />
                        Key Points
                      </p>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {keyPoints.map((point, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm bg-background/50 p-2 rounded-lg border border-border/30">
                            <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                            <span className="text-muted-foreground leading-tight">{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
                <Button type="button" variant="ghost" onClick={resetForm} className="rounded-xl">Cancel</Button>
                <Button type="submit" className="rounded-xl px-8">
                  {editingNote ? 'Save Changes' : 'Create Note'}
                </Button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {!showForm && !selectedNote && filteredNotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center bg-card/30 rounded-[32px] border border-dashed border-border/50">
          <div className="bg-muted/50 p-6 rounded-full mb-6">
            <FileText className="h-12 w-12 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-bold">{searchQuery ? 'No notes match your search' : 'Your Digital Brain is Empty'}</h3>
          <p className="mt-2 text-muted-foreground max-w-sm">Capture ideas, project plans, and daily reflections. Start your journey today.</p>
          {!searchQuery && (
            <Button onClick={() => setShowForm(true)} className="mt-8 rounded-xl px-6">
              <Plus className="mr-2 h-4 w-4" /> Create First Note
            </Button>
          )}
        </div>
      ) : !showForm && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNotes.map((note, index) => (
            <motion.div
              key={note.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => setSelectedNote(note)}
              className={`group bg-card rounded-[28px] border border-border/50 p-6 cursor-pointer hover:shadow-xl hover:border-primary/40 transition-all relative overflow-hidden flex flex-col ${note.isPinned ? 'ring-2 ring-primary/20 bg-primary/5' : ''}`}
            >
              {note.isPinned && (
                <div className="absolute top-0 right-0 p-3">
                  <Pin className="h-4 w-4 text-primary fill-primary" />
                </div>
              )}
              
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors line-clamp-2">{note.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(note.updatedAt, 'MMM d, yyyy')}</p>
                </div>
              </div>

              <div className="flex-1">
                <p className="text-sm text-muted-foreground/80 line-clamp-4 leading-relaxed mb-4">
                  {note.content}
                </p>
              </div>

              {note.tags && note.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {note.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="px-2 py-0.5 rounded-full bg-muted/50 text-[10px] font-medium text-muted-foreground border border-border/30">#{tag}</span>
                  ))}
                  {note.tags.length > 2 && (
                    <span className="px-2 py-0.5 rounded-full bg-muted/50 text-[10px] font-medium text-muted-foreground">+{note.tags.length - 2}</span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-border/20 mt-auto">
                <div className="flex gap-2">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 rounded-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePinNote(note.id);
                    }}
                  >
                    <Pin className={`h-4 w-4 ${note.isPinned ? 'text-primary fill-primary' : 'text-muted-foreground'}`} />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 rounded-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavoriteNote(note.id);
                    }}
                  >
                    <Star className={`h-4 w-4 ${note.isFavorite ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground'}`} />
                  </Button>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 rounded-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEdit(note);
                    }}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-[24px]">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Note?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently remove "{note.title}" from your brain.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-xl">Keep it</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => deleteNote(note.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl"
                        >
                          Delete Forever
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {selectedNote && !showForm && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="bg-card rounded-[32px] border border-border/50 p-8 shadow-xl"
        >
          <div className="flex items-start justify-between mb-8">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="text-3xl font-bold tracking-tight">{selectedNote.title}</h2>
                {selectedNote.isPinned && <Pin className="h-5 w-5 text-primary fill-primary" />}
                {selectedNote.isFavorite && <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />}
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Last edited {formatDate(selectedNote.updatedAt, 'MMMM d, yyyy h:mm a')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="rounded-full" onClick={() => handleEdit(selectedNote)}>
                <Edit2 className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setSelectedNote(null)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-8">
            {selectedNote.tags?.map((tag) => (
              <span key={tag} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/5 text-primary text-xs font-semibold border border-primary/10">
                <Tag className="h-3 w-3" />
                {tag}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3 space-y-8">
              <div className="prose prose-lg dark:prose-invert max-w-none">
                <MarkdownPreview content={selectedNote.content} />
              </div>
            </div>

            <div className="space-y-6">
              {selectedNote.summary && (
                <div className="bg-muted/30 rounded-2xl p-5 border border-border/50">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                    <SparklesIcon className="h-3.5 w-3.5 text-primary" />
                    Key Insight
                  </h4>
                  <p className="text-sm leading-relaxed">{selectedNote.summary}</p>
                </div>
              )}

              {selectedNote.keyPoints && selectedNote.keyPoints.length > 0 && (
                <div className="bg-muted/30 rounded-2xl p-5 border border-border/50">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                    <List className="h-3.5 w-3.5 text-secondary" />
                    Takeaways
                  </h4>
                  <ul className="space-y-3">
                    {selectedNote.keyPoints.map((point, i) => (
                      <li key={i} className="text-xs flex gap-2 leading-normal">
                        <div className="h-1 w-1 rounded-full bg-secondary mt-1.5 shrink-0" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" className="justify-start gap-2 rounded-xl" onClick={handleVoiceToText}>
                  <Mic className="h-4 w-4" /> Dictate Addition
                </Button>
                <Button variant="outline" size="sm" className="justify-start gap-2 rounded-xl" onClick={() => setActiveTab('preview')}>
                  <Eye className="h-4 w-4" /> Reading Mode
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
