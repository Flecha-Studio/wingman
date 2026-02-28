"""
Evaluate a fine-tuned Wingman model against test prompts.

Usage:
  python eval.py --model_path ./wingman-model --base_model meta-llama/Llama-3.1-8B-Instruct
"""

import argparse
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import PeftModel

TEST_PROMPTS = [
    "She said: 'I had the best weekend hiking in the mountains!'",
    "She said: 'I'm not sure if I want to go out this weekend'",
    "She said: 'Haha that's funny! What do you do for work?'",
    "She said: 'I've been feeling stressed about my exams'",
    "She said: 'I love Italian food, especially pasta'",
]

SYSTEM_PROMPT = """You are Wingman, an assistant that helps men have genuine, respectful conversations with women. Suggest 2-3 natural response options that build real connection. Never suggest lies or manipulation."""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model_path", type=str, required=True)
    parser.add_argument("--base_model", type=str, required=True)
    args = parser.parse_args()

    tokenizer = AutoTokenizer.from_pretrained(args.base_model)
    model = AutoModelForCausalLM.from_pretrained(args.base_model, device_map="auto")
    model = PeftModel.from_pretrained(model, args.model_path)

    for prompt in TEST_PROMPTS:
        full_prompt = f"{SYSTEM_PROMPT}\n\nUser: {prompt}\n\nWingman:"
        inputs = tokenizer(full_prompt, return_tensors="pt").to(model.device)
        outputs = model.generate(
            **inputs, max_new_tokens=200, temperature=0.7, top_p=0.9, do_sample=True
        )
        response = tokenizer.decode(outputs[0], skip_special_tokens=True)
        response = response[len(full_prompt):].strip()

        print(f"\n{'='*60}")
        print(f"PROMPT: {prompt}")
        print(f"RESPONSE:\n{response}")


if __name__ == "__main__":
    main()
