import { openai } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { z } from 'zod';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { action, content } = await req.json();

    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    if (action === 'summarize') {
      const { object } = await generateObject({
        model: openai('gpt-4o-mini'),
        schema: z.object({
          summary: z.string().describe('A concise one or two sentence summary of the note.'),
          keyPoints: z.array(z.string()).describe('Up to 5 key bullet points extracted from the note.')
        }),
        prompt: `Analyze the following note content and provide a concise summary and key takeaways:\n\n${content}`
      });
      
      return NextResponse.json(object);
    }

    if (action === 'extract_tasks') {
      const { object } = await generateObject({
        model: openai('gpt-4o-mini'),
        schema: z.object({
          tasks: z.array(z.object({
            title: z.string().describe('The task description.'),
            priority: z.enum(['low', 'medium', 'high']).default('medium').describe('The inferred priority of the task.')
          })).describe('A list of actionable tasks found in the note content.')
        }),
        prompt: `Extract actionable tasks from the following note content. If a line looks like a to-do item (e.g., starts with a checkbox, dash, or action verb), include it as a task:\n\n${content}`
      });
      
      return NextResponse.json(object);
    }

        if (action === 'auto_tag') {
          const { object } = await generateObject({
            model: openai('gpt-4o-mini'),
            schema: z.object({
              tags: z.array(z.string()).describe('Up to 5 relevant tags for the note.')
            }),
            prompt: `Suggest up to 5 relevant, concise tags for the following note content. Focus on categories like work, personal, health, finance, tech, idea, etc.:\n\n${content}`
          });
          
          return NextResponse.json(object);
        }

        if (action === 'suggest_content') {
          const { title, tags, content: noteContent } = content;
          const { object } = await generateObject({
            model: openai('gpt-4o-mini'),
            schema: z.object({
              suggestions: z.array(z.string()).describe('A list of short content suggestions or expansions for the note.')
            }),
            prompt: `Based on the following note:
            Title: ${title}
            Tags: ${tags?.join(', ')}
            Current Content: ${noteContent}
            
            Provide 3-5 short, actionable content suggestions or expansions that could be added to this note. Keep each suggestion concise.`
          });
          
          return NextResponse.json(object);
        }

        if (action === 'analyze_data') {
        const { tasks, habits, dailyPlans } = content;
        const { object } = await generateObject({
          model: openai('gpt-4o-mini'),
          schema: z.object({
            insights: z.array(z.object({
              type: z.enum(['procrastination', 'burnout', 'productivity', 'goal', 'suggestion']),
              title: z.string(),
              description: z.string(),
              severity: z.enum(['low', 'medium', 'high']),
              actionItems: z.array(z.string())
            }))
          }),
          prompt: `Analyze the user's productivity data and provide actionable insights.
          Tasks: ${JSON.stringify(tasks.slice(0, 20))}
          Habits: ${JSON.stringify(habits)}
          Recent Daily Plans: ${JSON.stringify(dailyPlans.slice(0, 10))}
          
          Provide at least 3-5 insights based on patterns like:
          - Task completion rates
          - Habit consistency
          - Overdue tasks
          - Mood and energy correlations if present
          - Procrastination signs`
        });
        
        return NextResponse.json(object);
      }


    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('AI Route Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
