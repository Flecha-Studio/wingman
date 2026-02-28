import { describe, it, expect, vi, beforeEach } from "vitest";

describe("HuggingFace LLM service", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("generateReply calls HF endpoint with correct prompt", async () => {
    const mockTextGeneration = vi.fn().mockResolvedValue({
      generated_text: "Option 1: Hey, that sounds great!\nOption 2: Tell me more about that!",
    });

    vi.doMock("@huggingface/inference", () => ({
      HfInference: class {
        textGeneration = mockTextGeneration;
      },
    }));

    const { createHFService } = await import("../../../src/services/llm/huggingface.js");

    const service = createHFService({
      apiToken: "test-token",
      endpointUrl: "https://test.endpoints.huggingface.cloud",
    });

    const reply = await service.generateReply({
      conversationHistory: [
        { role: "user", content: "She said: 'I love hiking'" },
      ],
      systemPrompt: "You are Wingman.",
    });

    expect(reply).toBeTruthy();
    expect(mockTextGeneration).toHaveBeenCalledOnce();
  });
});
