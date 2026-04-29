import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/env';
import { parsePlan } from './planParser';
import type { AiPlanResponse } from '@creativeops/shared';

const anthropic = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are CreativeOps, an expert project planner for creative agencies and studios.
You receive a client brief and return a structured JSON project plan.
Return ONLY valid JSON — no markdown fences, no prose before or after.
The JSON must exactly match the schema provided.
Where the brief is incomplete, make reasonable creative-industry assumptions and flag gaps as open questions.`;

const JSON_SCHEMA = `{
  "summary": "string (2-3 sentence project overview)",
  "brief_quality_score": "number 1-100 (how complete and clear the brief is)",
  "phases": [
    {
      "name": "string",
      "description": "string",
      "order_index": "number (0-based)",
      "duration_days": "number",
      "tasks": [
        {
          "title": "string",
          "description": "string",
          "role": "string (e.g. Creative Director, Designer, Copywriter, PM, Developer)",
          "estimated_hours": "number",
          "order_index": "number (0-based)"
        }
      ]
    }
  ],
  "questions": [
    { "question_text": "string", "order_index": "number" }
  ],
  "risks": [
    {
      "title": "string",
      "description": "string",
      "severity": "low | medium | high | critical",
      "mitigation": "string",
      "order_index": "number"
    }
  ]
}`;

interface BriefInput {
  brief_text:       string;
  deadline?:        string | null;
  budget?:          number | null;
  team_size?:       number | null;
  deliverable_type?: string | null;
}

function buildUserMessage(input: BriefInput): string {
  const lines = [
    `BRIEF:\n${input.brief_text}`,
    input.deadline        ? `Deadline: ${input.deadline}`               : null,
    input.budget          ? `Budget: £${input.budget.toLocaleString()}` : null,
    input.team_size       ? `Team size: ${input.team_size}`             : null,
    input.deliverable_type ? `Deliverable type: ${input.deliverable_type}` : null,
    `\nReturn a JSON object exactly matching this schema:\n${JSON_SCHEMA}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export async function generatePlan(input: BriefInput): Promise<AiPlanResponse> {
  const userMessage = buildUserMessage(input);

  const response = await anthropic.messages.create({
    model:      'claude-sonnet-4-6',
    max_tokens: 8192,
    temperature: 0,
    system:     SYSTEM_PROMPT,
    messages:   [{ role: 'user', content: userMessage }],
  });

  const rawText = response.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('');

  // First parse attempt
  const firstResult = parsePlan(rawText);
  if (firstResult.success) return firstResult.data;

  // Single retry with correction
  const retryResponse = await anthropic.messages.create({
    model:      'claude-sonnet-4-6',
    max_tokens: 8192,
    temperature: 0,
    system:     SYSTEM_PROMPT,
    messages:   [
      { role: 'user', content: userMessage },
      { role: 'assistant', content: rawText },
      {
        role: 'user',
        content: `Your response failed validation: ${firstResult.error}\n\nReturn corrected JSON only, no other text.`,
      },
    ],
  });

  const retryText = retryResponse.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('');

  const retryResult = parsePlan(retryText);
  if (retryResult.success) return retryResult.data;

  throw new Error(`AI plan generation failed after retry: ${retryResult.error}`);
}
