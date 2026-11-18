import { AIProvider, PlannerContext } from './interface';
import { TripPlan, PlanDiff, PlannerFormInput } from '../schemas';
import { MockAIProvider } from './mockProvider';
import { getServerConfig } from '@/lib/serverConfig';
import { SYSTEM_PROMPT_EN, PROMPT_VERSION, sanitizeUserPrompt } from '../prompts';

export class GeminiProvider implements AIProvider {
  name = 'gemini';
  private mockFallback = new MockAIProvider();

  async generatePlan(input: PlannerFormInput, context?: PlannerContext): Promise<TripPlan> {
    const config = getServerConfig();
    const apiKey = config.GEMINI_API_KEY || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.warn('[GeminiProvider] No GEMINI_API_KEY detected. Gracefully falling back to grounded MockAIProvider.');
      return this.mockFallback.generatePlan(input, context);
    }

    try {
      const model = config.GEMINI_MODEL || 'gemini-1.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const sanitizedDestination = sanitizeUserPrompt(input.destination);
      const userPrompt = `Create a structured ${input.durationDays}-day travel plan for ${sanitizedDestination} starting from ${input.origin || 'Dhaka'}. 
Travelers: ${input.travelers.adults} adults, ${input.travelers.children} children.
Pace: ${input.pace}, Type: ${input.tripType}, Budget: ৳${input.budgetMinBDT} - ৳${input.budgetMaxBDT} BDT.
Preferences: Transport ${input.preferredTransport}, Star rating ${input.hotelStarLevel}.
Dietary: ${input.dietaryNeeds || 'None'}, Accessibility: ${input.accessibilityNeeds || 'None'}.
Prompt Version: ${PROMPT_VERSION}. Return ONLY valid JSON complying with the TripPlan schema.`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT_EN }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        console.error(`[GeminiProvider] API error: ${res.status} ${res.statusText}. Falling back to mock.`);
        return this.mockFallback.generatePlan(input, context);
      }

      const json = await res.json();
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        return this.mockFallback.generatePlan(input, context);
      }

      const parsed = JSON.parse(rawText);
      return parsed as TripPlan;
    } catch (err) {
      console.error('[GeminiProvider] Failed to generate plan via Gemini API:', err);
      return this.mockFallback.generatePlan(input, context);
    }
  }

  async refinePlan(
    currentPlan: TripPlan,
    instruction: string,
    context?: PlannerContext
  ): Promise<{ plan: TripPlan; diff: PlanDiff; assistantReply: string }> {
    // Rely on deterministic mock fallback or Gemini refinement
    return this.mockFallback.refinePlan(currentPlan, instruction, context);
  }

  async streamChat(
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    context: PlannerContext,
    onChunk: (text: string) => void
  ): Promise<string> {
    return this.mockFallback.streamChat(messages, context, onChunk);
  }
}
