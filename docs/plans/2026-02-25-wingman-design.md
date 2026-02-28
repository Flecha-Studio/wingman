# Wingman - Architecture Design Document

**Date:** 2026-02-25
**Updated:** 2026-02-28
**Status:** Approved (v2 — Hugging Face LLM)

## Overview

Wingman is a Telegram chatbot that helps men have genuine, respectful conversations with women. Users send screenshots or text from their conversations, and the bot suggests thoughtful replies.

## Architecture: Express.js Monolith

A single Express.js service handles both the Telegram bot logic and all business logic, deployed on a VPS with Docker. The LLM runs on Hugging Face infrastructure as a dedicated Inference Endpoint.

```
┌─────────────┐     Webhook         ┌──────────────────────────────┐
│  Telegram    │ ──────────────────> │     Express.js Server        │
│  (users)     │ <────────────────── │                              │
└─────────────┘     Bot API          │  ┌────────────────────────┐  │
                                     │  │  Telegram Bot (grammY) │  │
                                     │  └──────────┬─────────────┘  │
                                     │             │                │
                                     │  ┌──────────▼─────────────┐  │
                                     │  │  Core Logic Layer      │  │
                                     │  │  - Message Router      │  │
                                     │  │  - Usage Limiter       │  │
                                     │  │  - Context Builder     │  │
                                     │  └──────────┬─────────────┘  │
                                     │             │                │
                                     │  ┌──────────▼─────────────┐  │
                                     │  │  LLM Service           │  │
                                     │  │  - OCR Pipeline        │──────> HF OCR Model
                                     │  │  - Prompt Builder      │  │
                                     │  │  - Response Generation │──────> HF Inference Endpoint
                                     │  └──────────┬─────────────┘  │     (fine-tuned model)
                                     │             │                │
                                     └─────────────┼────────────────┘
                                                   │
                                            ┌──────▼───────┐
                                            │  Supabase    │
                                            │  (Postgres)  │
                                            └──────────────┘
```

### Components

1. **Telegram Bot Module (grammY)**: Receives webhooks, parses messages (text and images), sends responses
2. **Core Logic Layer**: Message router, freemium usage limiter, conversational context builder
3. **LLM Service**: OCR pipeline for screenshots, prompt engineering, response generation via HF Endpoint
4. **Supabase**: User persistence, chat history, messages, and usage tracking
5. **HF Inference Endpoint**: Fine-tuned model running on dedicated GPU in Hugging Face infrastructure
6. **HF OCR Model**: Separate model for extracting text from conversation screenshots

## Data Model

### users
| Column             | Type      | Description                        |
|--------------------|-----------|------------------------------------|
| id                 | UUID (PK) | Primary key                        |
| telegram_id        | BIGINT    | Unique Telegram user ID            |
| username           | TEXT      | Telegram username                  |
| tier               | TEXT      | `free` or `premium`                |
| daily_message_count| INT       | Quick-check counter (resets daily) |
| created_at         | TIMESTAMP | Registration date                  |
| updated_at         | TIMESTAMP | Last update                        |

### conversations
| Column        | Type      | Description                          |
|---------------|-----------|--------------------------------------|
| id            | UUID (PK) | Primary key                          |
| user_id       | UUID (FK) | References users.id                  |
| girl_name     | TEXT      | Name/label for the conversation      |
| context_notes | TEXT      | Optional notes about the girl/context|
| created_at    | TIMESTAMP | Creation date                        |
| updated_at    | TIMESTAMP | Last update                          |

### messages
| Column          | Type      | Description                            |
|-----------------|-----------|----------------------------------------|
| id              | UUID (PK) | Primary key                            |
| conversation_id | UUID (FK) | References conversations.id            |
| role            | TEXT      | `user` or `assistant`                  |
| content_type    | TEXT      | `text` or `image`                      |
| content         | TEXT      | Message text or extracted text from OCR |
| suggested_reply | TEXT      | Bot's suggested reply                  |
| created_at      | TIMESTAMP | Creation date                          |

### usage_tracking
| Column       | Type      | Description                         |
|--------------|-----------|-------------------------------------|
| id           | UUID (PK) | Primary key                         |
| user_id      | UUID (FK) | References users.id                 |
| date         | DATE      | Usage date                          |
| messages_used| INT       | Messages used on this date          |
| tier_at_time | TEXT      | User's tier at time of usage        |

## User Interaction Flow

1. User sends a message or screenshot to the Telegram bot
2. Server receives webhook, identifies/creates user
3. Usage limiter checks freemium limits (5 free/day, unlimited premium)
4. If screenshot: OCR pipeline extracts text from the image
5. If text: used directly as input
6. Context builder assembles prompt with conversation history + system prompt
7. Fine-tuned LLM generates 2-3 suggested replies via HF Inference Endpoint
8. Response sent back to user, interaction saved to DB

### Bot Commands
- `/start` — Onboarding, create account
- `/new [name]` — Start new conversation with a girl
- `/switch [name]` — Switch to another active conversation
- `/list` — View active conversations
- `/status` — Check remaining daily usage
- `/help` — Help and instructions

## LLM Strategy: Hugging Face Fine-tuning + Deployment

### Pipeline Overview

```
Phase 1: Dataset + Fine-tuning
──────────────────────────────
  Collect conversation dataset ──> Format for training
       │                                  │
       ▼                                  ▼
  Clean and annotate data        HF Transformers / AutoTrain
       │                                  │
       └────────────> Fine-tune base model┘
                      (Llama 3.1 8B / Mistral 7B)

Phase 2: Deploy
──────────────
  Fine-tuned model ──> HF Inference Endpoint (dedicated GPU)
                            │
                            ▼
                   REST API (OpenAI-compatible)
                   (Express.js calls this endpoint)

Phase 3: Iteration
──────────────────
  Usage logs (anonymized) ──> Improve dataset ──> Re-fine-tune
```

### Base Model

**Recommended:** Llama 3.1 8B or Mistral 7B
- Good balance between quality and inference cost
- 8B parameters runs well on T4/A10 GPUs (reasonable cost on HF)
- Sufficient capacity for conversational text generation

### Fine-tuning Approach

1. **Dataset collection**: Curate examples of good conversational responses — genuine, respectful, context-aware
2. **Format**: Instruction-tuning format (system prompt + user message + ideal response)
3. **Training**: Use HF Transformers with LoRA/QLoRA for efficient fine-tuning
4. **Evaluation**: Test against held-out set for tone, helpfulness, and safety

### OCR for Screenshots

**Primary:** `microsoft/trocr-large-printed` via HF Inference API (serverless)
**Fallback:** Tesseract (self-hosted on VPS if HF OCR is unavailable)

The OCR step extracts text from conversation screenshots before passing it to the fine-tuned LLM as plain text.

### Tone Guidelines (baked into training data and system prompt)

- Suggest responses that sound natural, not robotic
- Adapt tone to the conversation context
- Never suggest lies or manipulation
- Be direct and concise
- Provide 2-3 response options when possible
- Focus on building genuine connection

### Estimated Costs (HF Inference Endpoints)

| GPU    | Cost/hr | Cost/month (24/7) | Notes                          |
|--------|---------|--------------------|--------------------------------|
| T4     | ~$0.60  | ~$430              | Good for 8B models             |
| A10G   | ~$1.30  | ~$936              | Better latency, larger models  |

Scale-to-zero is available to reduce costs during low-traffic hours.

## Tech Stack

| Component        | Technology                              |
|------------------|-----------------------------------------|
| Runtime          | Node.js 20 LTS                          |
| Language         | TypeScript                              |
| Framework        | Express.js                              |
| Bot Library      | grammY                                  |
| Database         | Supabase (managed PostgreSQL)           |
| DB Client        | Supabase JS SDK                         |
| LLM Inference    | HF Inference Endpoint (fine-tuned)      |
| LLM Client       | @huggingface/inference SDK              |
| OCR              | TrOCR (HF) / Tesseract (fallback)      |
| Training         | HF Transformers + datasets library      |
| Containerization | Docker                                  |
| Testing          | Vitest                                  |

## Project Structure

```
wingman/
├── docker-compose.yml
├── Dockerfile
├── package.json
├── tsconfig.json
├── supabase/
│   └── migrations/
├── training/                  # Fine-tuning pipeline
│   ├── dataset/               # Data preparation scripts
│   ├── train.py               # Fine-tuning script (Transformers/AutoTrain)
│   └── eval.py                # Model evaluation
├── src/
│   ├── index.ts               # Entry point
│   ├── config/
│   │   └── env.ts             # Environment variables
│   ├── bot/
│   │   ├── index.ts           # grammY bot setup
│   │   ├── commands/          # /start, /new, /switch, etc.
│   │   └── handlers/          # Text and image handlers
│   ├── services/
│   │   ├── llm/
│   │   │   ├── huggingface.ts # HF Inference Endpoint client
│   │   │   ├── ocr.ts         # OCR pipeline for screenshots
│   │   │   └── prompts.ts     # System prompts and templates
│   │   ├── conversation.ts    # Conversation logic
│   │   ├── user.ts            # User logic
│   │   └── usage.ts           # Freemium usage limits
│   ├── db/
│   │   ├── client.ts          # Supabase client init
│   │   └── queries/           # Typed queries
│   ├── middleware/
│   │   └── rateLimit.ts       # Rate limiting
│   └── utils/
│       └── logger.ts          # Logging
└── tests/
```

## Deployment

```
┌──────────────── VPS (DigitalOcean/Hetzner) ──────────────┐
│                                                           │
│  ┌─────────────────────┐    ┌──────────────────────────┐  │
│  │  Docker Container   │    │  Nginx (reverse proxy)   │  │
│  │  Express.js +       │◄───│  SSL (Let's Encrypt)     │  │
│  │  grammY Bot         │    │                          │  │
│  └─────────┬───────────┘    └──────────────────────────┘  │
│            │                                              │
└────────────┼──────────────────────────────────────────────┘
             │
             ├──────> Supabase Cloud (PostgreSQL)
             ├──────> HF Inference Endpoint (fine-tuned LLM, GPU)
             └──────> HF OCR Model (serverless)
```

- Express.js runs in Docker on the VPS (no GPU needed on VPS)
- Nginx handles SSL termination (Let's Encrypt) and reverse proxy
- Supabase is cloud-hosted (no DB management on VPS)
- Fine-tuned LLM runs on HF Inference Endpoint (dedicated GPU)
- OCR runs on HF serverless inference (pay-per-request)
- Telegram webhooks hit Nginx -> Express -> grammY

## Security

- HF API token, Supabase keys, bot token stored in `.env` (never committed)
- HTTPS via Nginx + Let's Encrypt
- Application-level rate limiting
- Telegram webhook secret token validation
- Supabase Row Level Security (RLS)
- Screenshots processed in memory only, not stored as files
- Training data anonymized before fine-tuning

## Freemium Limits

| Tier    | Daily Messages | Price  |
|---------|---------------|--------|
| Free    | 5             | $0     |
| Premium | Unlimited     | TBD    |

Limits are configurable via environment variables.
