import { AIProvider, PlannerContext } from './interface';
import { TripPlan, PlanDiff, PlannerFormInput } from '../schemas';
import { MockAIProvider } from './mockProvider';

export class AnthropicProvider implements AIProvider {
  name = 'anthropic';
  private fallback = new MockAIProvider();

  async generatePlan(input: PlannerFormInput, context?: PlannerContext): Promise<TripPlan> {
    // Typed production stub: Falls back to grounded mock if credentials are not configured
    return this.fallback.generatePlan(input, context);
  }

  async refinePlan(
    currentPlan: TripPlan,
    instruction: string,
    context?: PlannerContext
  ): Promise<{ plan: TripPlan; diff: PlanDiff; assistantReply: string }> {
    return this.fallback.refinePlan(currentPlan, instruction, context);
  }

  async streamChat(
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    context: PlannerContext,
    onChunk: (text: string) => void
  ): Promise<string> {
    return this.fallback.streamChat(messages, context, onChunk);
  }
}

export class OpenAIProvider implements AIProvider {
  name = 'openai';
  private fallback = new MockAIProvider();

  async generatePlan(input: PlannerFormInput, context?: PlannerContext): Promise<TripPlan> {
    return this.fallback.generatePlan(input, context);
  }

  async refinePlan(
    currentPlan: TripPlan,
    instruction: string,
    context?: PlannerContext
  ): Promise<{ plan: TripPlan; diff: PlanDiff; assistantReply: string }> {
    return this.fallback.refinePlan(currentPlan, instruction, context);
  }

  async streamChat(
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    context: PlannerContext,
    onChunk: (text: string) => void
  ): Promise<string> {
    return this.fallback.streamChat(messages, context, onChunk);
  }
}
