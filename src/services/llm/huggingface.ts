import { HfInference } from "@huggingface/inference";
import { buildPrompt, SYSTEM_PROMPT } from "./prompts.js";

interface HFServiceConfig {
  apiToken: string;
  endpointUrl: string;
}

interface GenerateReplyInput {
  conversationHistory: Array<{ role: string; content: string }>;
  systemPrompt?: string;
}

export interface LLMService {
  generateReply(input: GenerateReplyInput): Promise<string>;
}

export function createHFService(config: HFServiceConfig): LLMService {
  const hf = new HfInference(config.apiToken);

  return {
    async generateReply(input: GenerateReplyInput): Promise<string> {
      const prompt = buildPrompt(input.conversationHistory, input.systemPrompt ?? SYSTEM_PROMPT);

      const result = await hf.textGeneration({
        model: config.endpointUrl,
        inputs: prompt,
        parameters: {
          max_new_tokens: 300,
          temperature: 0.7,
          top_p: 0.9,
          do_sample: true,
          return_full_text: false,
        },
      });

      return result.generated_text.trim();
    },
  };
}
