'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, X, SparklesIcon, Volume2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export function VoiceAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { addTask, addHabit, addNote } = useStore();

  const parseCommand = useCallback((text: string) => {
    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('add task') || lowerText.includes('create task') || lowerText.includes('add a') || lowerText.includes('create a')) {
      // Improved task parsing
      let title = text.replace(/^(?:hey lifeflow|lifeflow|add|create|a|task)\s+/i, '').replace(/\s+task\s+/i, ' ').trim();
      let priority: 'high' | 'medium' | 'low' = 'medium';
      let deadline: string | undefined = undefined;

      // Extract priority
      if (lowerText.includes('high priority') || lowerText.includes('high-priority')) {
        priority = 'high';
        title = title.replace(/(?:high|high-priority)\s+priority\s+/i, '').replace(/\s+(?:high|high-priority)\s+priority/i, '');
      } else if (lowerText.includes('low priority') || lowerText.includes('low-priority')) {
        priority = 'low';
        title = title.replace(/(?:low|low-priority)\s+priority\s+/i, '').replace(/\s+(?:low|low-priority)\s+priority/i, '');
      } else if (lowerText.includes('medium priority') || lowerText.includes('medium-priority')) {
        priority = 'medium';
        title = title.replace(/(?:medium|medium-priority)\s+priority\s+/i, '').replace(/\s+(?:medium|medium-priority)\s+priority/i, '');
      }

      // Extract date
      const now = new Date();
      if (lowerText.includes('tomorrow')) {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        deadline = tomorrow.toISOString().split('T')[0];
        title = title.replace(/\s+tomorrow/i, '').replace(/tomorrow\s+/i, '');
      } else if (lowerText.includes('next week')) {
        const nextWeek = new Date(now);
        nextWeek.setDate(nextWeek.getDate() + 7);
        deadline = nextWeek.toISOString().split('T')[0];
        title = title.replace(/\s+next week/i, '').replace(/next week\s+/i, '');
      } else if (lowerText.includes('today')) {
        deadline = now.toISOString().split('T')[0];
        title = title.replace(/\s+today/i, '').replace(/today\s+/i, '');
      }

      // Extract time (simple at HH:MM PM format)
      const timeMatch = title.match(/at\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
      if (timeMatch) {
        // Just keep the date part for now as Task interface deadline is usually YYYY-MM-DD
        // But we can prepend it to description or just log it
        title = title.replace(/at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?/i, '').trim();
      }

      // Clean up title
      title = title.replace(/^(?:to|add|create)\s+/i, '').trim();

      if (title) {
        addTask({ title, priority, deadline });
        let resp = `Task "${title}" added with ${priority} priority`;
        if (deadline) resp += ` for ${lowerText.includes('tomorrow') ? 'tomorrow' : lowerText.includes('next week') ? 'next week' : 'today'}`;
        setResponse(resp + ".");
        return;
      }
    }
    
    if (lowerText.includes('add habit') || lowerText.includes('create habit')) {
      const match = text.match(/(?:add|create)\s+habit\s+(.+)/i);
      if (match) {
        const title = match[1].trim();
        addHabit({ title, frequency: 'daily', color: '#5B5FFF' });
        setResponse(`Habit "${title}" has been created.`);
        return;
      }
    }
    
    if (lowerText.includes('add note') || lowerText.includes('create note')) {
      const match = text.match(/(?:add|create)\s+note\s+(.+)/i);
      if (match) {
        const content = match[1].trim();
        addNote({ title: content.slice(0, 50), content });
        setResponse(`Note has been saved.`);
        return;
      }
    }
    
    if (lowerText.includes('how am i doing') || lowerText.includes('my progress')) {
      setResponse("You're doing great! Keep up the momentum with your tasks and habits.");
      return;
    }
    
    setResponse("I'm not sure how to help with that. Try saying 'Add task', 'Create habit', or 'How am I doing?'");
  }, [addTask, addHabit, addNote]);

  const startListening = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setResponse("Speech recognition is not supported in your browser.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => { setIsListening(true); setTranscript(''); setResponse(''); };
    recognition.onresult = (event: any) => {
      const current = event.resultIndex;
      const result = event.results[current];
      setTranscript(result[0].transcript);
      if (result.isFinal) {
        setIsListening(false);
        setIsProcessing(true);
        setTimeout(() => { parseCommand(result[0].transcript); setIsProcessing(false); }, 500);
      }
    };
    recognition.onerror = () => { setIsListening(false); setResponse("Sorry, I couldn't hear you. Please try again."); };
    recognition.onend = () => { setIsListening(false); };
    recognition.start();
  }, [parseCommand]);

  const speakResponse = useCallback((text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  useEffect(() => { if (response) speakResponse(response); }, [response, speakResponse]);

  return (
    <>
      <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setIsOpen(true)} className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-primary to-secondary shadow-lg shadow-primary/30">
        <Mic className="h-6 w-6 text-white" />
      </motion.button>
      <AnimatePresence>
        {isOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setIsOpen(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md rounded-[24px] bg-card border border-border p-6 shadow-2xl">
              <button onClick={() => setIsOpen(false)} className="absolute right-4 top-4 p-2 rounded-full hover:bg-muted transition-colors"><X className="h-5 w-5 text-muted-foreground" /></button>
              <div className="text-center mb-6">
                <div className="inline-flex items-center gap-2 mb-2"><SparklesIcon className="h-5 w-5 text-primary" /><h2 className="text-xl font-bold">Voice Assistant</h2></div>
                <p className="text-sm text-muted-foreground">Say commands like "Add task study tomorrow" or "How am I doing?"</p>
              </div>
              <div className="flex flex-col items-center gap-6">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={startListening} disabled={isListening || isProcessing} className={cn('flex h-24 w-24 items-center justify-center rounded-full transition-all', isListening ? 'bg-destructive animate-pulse' : 'bg-gradient-to-r from-primary to-secondary shadow-lg shadow-primary/30')}>
                  {isListening ? <MicOff className="h-10 w-10 text-white" /> : <Mic className="h-10 w-10 text-white" />}
                </motion.button>
                {isListening && (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((bar) => (
                        <motion.div key={bar} animate={{ scaleY: [1, 2, 1] }} transition={{ duration: 0.5, repeat: Infinity, delay: bar * 0.1 }} className="w-1 h-4 bg-primary rounded-full origin-center" />
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">Listening...</span>
                  </div>
                )}
                {transcript && <div className="w-full rounded-xl bg-muted p-4"><p className="text-sm text-muted-foreground mb-1">You said:</p><p className="font-medium">{transcript}</p></div>}
                {isProcessing && (
                  <div className="flex items-center gap-2">
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="h-5 w-5 rounded-full border-2 border-primary border-t-transparent" />
                    <span className="text-sm text-muted-foreground">Processing...</span>
                  </div>
                )}
                {response && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full rounded-xl bg-primary/10 border border-primary/20 p-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-primary/20"><Volume2 className="h-4 w-4 text-primary" /></div>
                      <p className="text-sm">{response}</p>
                    </div>
                  </motion.div>
                )}
              </div>
              <div className="mt-6 pt-4 border-t border-border">
                <p className="text-xs text-center text-muted-foreground">Try: "Add task [name] tomorrow" • "Create habit [name]" • "How am I doing?"</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
