import { describe, it, expect, vi, beforeEach } from "vitest";

describe("OCR service", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("extractTextFromImage calls HF inference with image buffer", async () => {
    const mockImageToText = vi.fn().mockResolvedValue({
      generated_text: "Hey! How was your weekend?",
    });

    vi.doMock("@huggingface/inference", () => ({
      HfInference: class {
        imageToText = mockImageToText;
      },
    }));

    const { createOCRService } = await import("../../../src/services/llm/ocr.js");
    const ocr = createOCRService({ apiToken: "test-token", model: "microsoft/trocr-large-printed" });

    const text = await ocr.extractText(Buffer.from("fake-image-data"));

    expect(text).toBe("Hey! How was your weekend?");
    expect(mockImageToText).toHaveBeenCalledOnce();
  });
});
