import { HfInference } from "@huggingface/inference";

interface OCRServiceConfig {
  apiToken: string;
  model: string;
}

export interface OCRService {
  extractText(imageBuffer: Buffer): Promise<string>;
}

export function createOCRService(config: OCRServiceConfig): OCRService {
  const hf = new HfInference(config.apiToken);

  return {
    async extractText(imageBuffer: Buffer): Promise<string> {
      const result = await hf.imageToText({
        model: config.model,
        data: new Blob([new Uint8Array(imageBuffer)]),
      });

      return result.generated_text?.trim() ?? "";
    },
  };
}
