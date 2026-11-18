import { AIProvider } from './interface';
import { MockAIProvider } from './mockProvider';
import { GeminiProvider } from './geminiProvider';
import { AnthropicProvider, OpenAIProvider } from './stubs';
import { getServerConfig } from '@/lib/serverConfig';

export * from './interface';
export * from './mockProvider';
export * from './geminiProvider';
export * from './stubs';

export function getActiveAIProvider(): AIProvider {
  try {
    const config = getServerConfig();
    const provider = config.AI_PROVIDER || 'mock';

    switch (provider) {
      case 'gemini':
        return new GeminiProvider();
      case 'anthropic':
        return new AnthropicProvider();
      case 'openai':
        return new OpenAIProvider();
      case 'mock':
      default:
        return new MockAIProvider();
    }
  } catch {
    return new MockAIProvider();
  }
}
