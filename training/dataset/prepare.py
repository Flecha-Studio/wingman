"""
Dataset preparation for Wingman fine-tuning.

Input format (JSONL): each line is a JSON object with:
  - context: the conversation so far (what the girl said)
  - response: ideal reply suggestions

Output format: instruction-tuning format for SFTTrainer
"""

import json
import sys
from pathlib import Path

SYSTEM_PROMPT = """You are Wingman, an assistant that helps men have genuine, respectful conversations with women. Suggest 2-3 natural response options that build real connection. Never suggest lies or manipulation."""


def format_for_training(input_path: str, output_path: str) -> None:
    samples = []

    with open(input_path, "r", encoding="utf-8") as f:
        for line in f:
            item = json.loads(line.strip())
            sample = {
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": item["context"]},
                    {"role": "assistant", "content": item["response"]},
                ]
            }
            samples.append(sample)

    with open(output_path, "w", encoding="utf-8") as f:
        for sample in samples:
            f.write(json.dumps(sample, ensure_ascii=False) + "\n")

    print(f"Prepared {len(samples)} training samples -> {output_path}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python prepare.py <input.jsonl> <output.jsonl>")
        sys.exit(1)

    format_for_training(sys.argv[1], sys.argv[2])
