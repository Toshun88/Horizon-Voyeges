import { TripPlan, PlanDiff, PlannerFormInput } from '../schemas';

export interface PlannerContext {
  destination?: string;
  origin?: string;
  durationDays?: number;
  startDate?: string;
  travelers?: { adults: number; children: number; infants: number };
  budgetMaxBDT?: number;
  interests?: string[];
  userId?: string | null;
  sessionId?: string;
  language?: 'en' | 'bn';
}

export interface AIProvider {
  name: string;

  /**
   * Generates a complete structured trip plan from form intake or initial prompt
   */
  generatePlan(input: PlannerFormInput, context?: PlannerContext): Promise<TripPlan>;

  /**
   * Refines an existing plan via conversational guidance ("make it cheaper", "swap day 1 & 2")
   */
  refinePlan(
    currentPlan: TripPlan,
    instruction: string,
    context?: PlannerContext
  ): Promise<{ plan: TripPlan; diff: PlanDiff; assistantReply: string }>;

  /**
   * Conversational streaming chat for trip inquiries and suggestions
   */
  streamChat(
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    context: PlannerContext,
    onChunk: (text: string) => void
  ): Promise<string>;
}
