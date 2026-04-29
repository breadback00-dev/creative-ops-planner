import { z } from 'zod';
import type { AiPlanResponse } from '@creativeops/shared';

// coerceInt: accepts any number (including decimals the AI might return) and rounds it
const coerceInt = (min = 0) =>
  z.number().min(min).transform((v) => Math.round(v));

const taskSchema = z.object({
  title:           z.string().min(1),
  description:     z.string(),
  role:            z.string(),
  estimated_hours: z.number().min(0).transform((v) => Math.round(v * 2) / 2), // round to 0.5h
  order_index:     coerceInt(0),
});

const phaseSchema = z.object({
  name:          z.string().min(1),
  description:   z.string(),
  order_index:   coerceInt(0),
  duration_days: coerceInt(1),
  tasks:         z.array(taskSchema),
});

const questionSchema = z.object({
  question_text: z.string().min(1),
  order_index:   coerceInt(0),
});

const riskSchema = z.object({
  title:       z.string().min(1),
  description: z.string(),
  severity:    z.enum(['low', 'medium', 'high', 'critical']),
  mitigation:  z.string(),
  order_index: coerceInt(0),
});

const planSchema = z.object({
  summary:              z.string().min(1),
  brief_quality_score:  z.number().min(1).max(100).transform((v) => Math.round(v)),
  phases:               z.array(phaseSchema).min(1),
  questions:            z.array(questionSchema),
  risks:                z.array(riskSchema),
});

type ParseResult =
  | { success: true;  data: AiPlanResponse }
  | { success: false; error: string };

/** Strip markdown fences that Claude sometimes adds despite instructions */
function stripFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/m, '')
    .replace(/\s*```\s*$/m, '')
    .trim();
}

export function parsePlan(rawText: string): ParseResult {
  const cleaned = stripFences(rawText);

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    return { success: false, error: `JSON.parse failed: ${(e as Error).message}` };
  }

  const result = planSchema.safeParse(parsed);
  if (!result.success) {
    return {
      success: false,
      error:   JSON.stringify(result.error.flatten().fieldErrors, null, 2),
    };
  }

  return { success: true, data: result.data as AiPlanResponse };
}
