# Wingman Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a Telegram chatbot that helps men have genuine conversations with women, using a fine-tuned LLM on Hugging Face.

**Architecture:** Express.js monolith with grammY for Telegram, Supabase for persistence, Hugging Face Inference Endpoint for LLM, and a separate OCR pipeline for screenshots.

**Tech Stack:** TypeScript, Express.js, grammY, Supabase JS SDK, @huggingface/inference, Vitest, Docker

**Design doc:** `docs/plans/2026-02-25-wingman-design.md`

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `src/index.ts`

**Step 1: Initialize the project**

Run:
```bash
npm init -y
```

**Step 2: Install core dependencies**

Run:
```bash
npm install express grammy @supabase/supabase-js @huggingface/inference dotenv
npm install -D typescript @types/node @types/express vitest tsx
```

**Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

**Step 4: Create .gitignore**

```
node_modules/
dist/
.env
*.log
```

**Step 5: Create .env.example**

```env
# Telegram
BOT_TOKEN=your_telegram_bot_token
WEBHOOK_SECRET=your_webhook_secret
WEBHOOK_DOMAIN=https://your-domain.com

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Hugging Face
HF_API_TOKEN=your_hf_token
HF_INFERENCE_ENDPOINT=https://your-endpoint.endpoints.huggingface.cloud
HF_OCR_MODEL=microsoft/trocr-large-printed

# App
PORT=3000
NODE_ENV=development
FREE_DAILY_LIMIT=5
```

**Step 6: Create minimal entry point at `src/index.ts`**

```typescript
import "dotenv/config";

console.log("Wingman starting...");
```

**Step 7: Add scripts to package.json**

Add to `package.json` scripts:
```json
{
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

**Step 8: Verify the project runs**

Run: `npm run dev`
Expected: Prints "Wingman starting..." and watches for changes.

**Step 9: Commit**

```bash
git init
git add package.json tsconfig.json .gitignore .env.example src/index.ts
git commit -m "chore: scaffold project with TypeScript, Express, grammY, Supabase, HF"
```

---

## Task 2: Environment Config

**Files:**
- Create: `src/config/env.ts`
- Create: `tests/config/env.test.ts`

**Step 1: Write the failing test**

Create `tests/config/env.test.ts`:

```typescript
import { describe, it, expect, beforeEach, vi } from "vitest";

describe("env config", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it("should load all required env vars", async () => {
    vi.stubEnv("BOT_TOKEN", "test-bot-token");
    vi.stubEnv("WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("WEBHOOK_DOMAIN", "https://test.com");
    vi.stubEnv("SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("SUPABASE_ANON_KEY", "test-anon-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
    vi.stubEnv("HF_API_TOKEN", "test-hf-token");
    vi.stubEnv("HF_INFERENCE_ENDPOINT", "https://test.endpoints.huggingface.cloud");
    vi.stubEnv("PORT", "4000");
    vi.stubEnv("FREE_DAILY_LIMIT", "10");

    const { loadEnv } = await import("../src/config/env.js");
    const env = loadEnv();

    expect(env.BOT_TOKEN).toBe("test-bot-token");
    expect(env.PORT).toBe(4000);
    expect(env.FREE_DAILY_LIMIT).toBe(10);
  });

  it("should throw if required var is missing", async () => {
    // Don't set BOT_TOKEN
    vi.stubEnv("BOT_TOKEN", "");

    const { loadEnv } = await import("../src/config/env.js");
    expect(() => loadEnv()).toThrow();
  });

  it("should use defaults for optional vars", async () => {
    vi.stubEnv("BOT_TOKEN", "test-bot-token");
    vi.stubEnv("WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("WEBHOOK_DOMAIN", "https://test.com");
    vi.stubEnv("SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("SUPABASE_ANON_KEY", "test-anon-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
    vi.stubEnv("HF_API_TOKEN", "test-hf-token");
    vi.stubEnv("HF_INFERENCE_ENDPOINT", "https://test.endpoints.huggingface.cloud");
    // Don't set PORT or FREE_DAILY_LIMIT

    const { loadEnv } = await import("../src/config/env.js");
    const env = loadEnv();

    expect(env.PORT).toBe(3000);
    expect(env.FREE_DAILY_LIMIT).toBe(5);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/config/env.test.ts`
Expected: FAIL — module not found

**Step 3: Write the implementation**

Create `src/config/env.ts`:

```typescript
export interface Env {
  BOT_TOKEN: string;
  WEBHOOK_SECRET: string;
  WEBHOOK_DOMAIN: string;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  HF_API_TOKEN: string;
  HF_INFERENCE_ENDPOINT: string;
  HF_OCR_MODEL: string;
  PORT: number;
  NODE_ENV: string;
  FREE_DAILY_LIMIT: number;
}

const REQUIRED = [
  "BOT_TOKEN",
  "WEBHOOK_SECRET",
  "WEBHOOK_DOMAIN",
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "HF_API_TOKEN",
  "HF_INFERENCE_ENDPOINT",
] as const;

export function loadEnv(): Env {
  for (const key of REQUIRED) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return {
    BOT_TOKEN: process.env.BOT_TOKEN!,
    WEBHOOK_SECRET: process.env.WEBHOOK_SECRET!,
    WEBHOOK_DOMAIN: process.env.WEBHOOK_DOMAIN!,
    SUPABASE_URL: process.env.SUPABASE_URL!,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY!,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY!,
    HF_API_TOKEN: process.env.HF_API_TOKEN!,
    HF_INFERENCE_ENDPOINT: process.env.HF_INFERENCE_ENDPOINT!,
    HF_OCR_MODEL: process.env.HF_OCR_MODEL ?? "microsoft/trocr-large-printed",
    PORT: parseInt(process.env.PORT ?? "3000", 10),
    NODE_ENV: process.env.NODE_ENV ?? "development",
    FREE_DAILY_LIMIT: parseInt(process.env.FREE_DAILY_LIMIT ?? "5", 10),
  };
}
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/config/env.test.ts`
Expected: 3 tests PASS

**Step 5: Commit**

```bash
git add src/config/env.ts tests/config/env.test.ts
git commit -m "feat: add environment config with validation and defaults"
```

---

## Task 3: Supabase Client + DB Queries

**Files:**
- Create: `src/db/client.ts`
- Create: `src/db/queries/users.ts`
- Create: `src/db/queries/conversations.ts`
- Create: `src/db/queries/messages.ts`
- Create: `src/db/queries/usage.ts`
- Create: `tests/db/queries/users.test.ts`
- Create: `supabase/migrations/001_initial_schema.sql`

**Step 1: Create the SQL migration**

Create `supabase/migrations/001_initial_schema.sql`:

```sql
-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- Users table
create table users (
  id uuid primary key default uuid_generate_v4(),
  telegram_id bigint unique not null,
  username text,
  tier text not null default 'free' check (tier in ('free', 'premium')),
  daily_message_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Conversations table
create table conversations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id) on delete cascade,
  girl_name text not null,
  context_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Messages table
create table messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content_type text not null default 'text' check (content_type in ('text', 'image')),
  content text not null,
  suggested_reply text,
  created_at timestamptz not null default now()
);

-- Usage tracking table
create table usage_tracking (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id) on delete cascade,
  date date not null default current_date,
  messages_used int not null default 0,
  tier_at_time text not null,
  unique (user_id, date)
);

-- Indexes
create index idx_users_telegram_id on users(telegram_id);
create index idx_conversations_user_id on conversations(user_id);
create index idx_messages_conversation_id on messages(conversation_id);
create index idx_messages_created_at on messages(created_at);
create index idx_usage_tracking_user_date on usage_tracking(user_id, date);

-- RLS policies
alter table users enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table usage_tracking enable row level security;
```

**Step 2: Create Supabase client**

Create `src/db/client.ts`:

```typescript
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Env } from "../config/env.js";

let supabase: SupabaseClient;

export function initSupabase(env: Env): SupabaseClient {
  supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  return supabase;
}

export function getSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error("Supabase client not initialized. Call initSupabase first.");
  }
  return supabase;
}
```

**Step 3: Create user queries**

Create `src/db/queries/users.ts`:

```typescript
import { getSupabase } from "../client.js";

export interface User {
  id: string;
  telegram_id: number;
  username: string | null;
  tier: "free" | "premium";
  daily_message_count: number;
  created_at: string;
  updated_at: string;
}

export async function findUserByTelegramId(telegramId: number): Promise<User | null> {
  const { data, error } = await getSupabase()
    .from("users")
    .select("*")
    .eq("telegram_id", telegramId)
    .single();

  if (error && error.code === "PGRST116") return null; // not found
  if (error) throw error;
  return data;
}

export async function createUser(telegramId: number, username?: string): Promise<User> {
  const { data, error } = await getSupabase()
    .from("users")
    .insert({ telegram_id: telegramId, username: username ?? null })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function findOrCreateUser(telegramId: number, username?: string): Promise<User> {
  const existing = await findUserByTelegramId(telegramId);
  if (existing) return existing;
  return createUser(telegramId, username);
}

export async function incrementDailyCount(userId: string): Promise<void> {
  const { error } = await getSupabase().rpc("increment_daily_count", { user_id_input: userId });
  if (error) {
    // Fallback: direct update if RPC not available
    const { error: updateError } = await getSupabase()
      .from("users")
      .update({ daily_message_count: getSupabase().rpc("", {}) })
      .eq("id", userId);
    if (updateError) throw updateError;
  }
}

export async function resetDailyCount(userId: string): Promise<void> {
  const { error } = await getSupabase()
    .from("users")
    .update({ daily_message_count: 0 })
    .eq("id", userId);
  if (error) throw error;
}
```

**Step 4: Create conversation queries**

Create `src/db/queries/conversations.ts`:

```typescript
import { getSupabase } from "../client.js";

export interface Conversation {
  id: string;
  user_id: string;
  girl_name: string;
  context_notes: string | null;
  created_at: string;
  updated_at: string;
}

export async function createConversation(
  userId: string,
  girlName: string,
  contextNotes?: string
): Promise<Conversation> {
  const { data, error } = await getSupabase()
    .from("conversations")
    .insert({ user_id: userId, girl_name: girlName, context_notes: contextNotes ?? null })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getConversationsByUser(userId: string): Promise<Conversation[]> {
  const { data, error } = await getSupabase()
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function getConversationByName(
  userId: string,
  girlName: string
): Promise<Conversation | null> {
  const { data, error } = await getSupabase()
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .ilike("girl_name", girlName)
    .single();

  if (error && error.code === "PGRST116") return null;
  if (error) throw error;
  return data;
}
```

**Step 5: Create message queries**

Create `src/db/queries/messages.ts`:

```typescript
import { getSupabase } from "../client.js";

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content_type: "text" | "image";
  content: string;
  suggested_reply: string | null;
  created_at: string;
}

export async function addMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
  contentType: "text" | "image" = "text",
  suggestedReply?: string
): Promise<Message> {
  const { data, error } = await getSupabase()
    .from("messages")
    .insert({
      conversation_id: conversationId,
      role,
      content_type: contentType,
      content,
      suggested_reply: suggestedReply ?? null,
    })
    .select()
    .single();

  if (error) throw error;

  // Touch conversation updated_at
  await getSupabase()
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);

  return data;
}

export async function getRecentMessages(
  conversationId: string,
  limit: number = 20
): Promise<Message[]> {
  const { data, error } = await getSupabase()
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}
```

**Step 6: Create usage queries**

Create `src/db/queries/usage.ts`:

```typescript
import { getSupabase } from "../client.js";

export interface UsageRecord {
  id: string;
  user_id: string;
  date: string;
  messages_used: number;
  tier_at_time: string;
}

export async function getTodayUsage(userId: string): Promise<UsageRecord | null> {
  const today = new Date().toISOString().split("T")[0];
  const { data, error } = await getSupabase()
    .from("usage_tracking")
    .select("*")
    .eq("user_id", userId)
    .eq("date", today)
    .single();

  if (error && error.code === "PGRST116") return null;
  if (error) throw error;
  return data;
}

export async function incrementUsage(userId: string, tier: string): Promise<UsageRecord> {
  const today = new Date().toISOString().split("T")[0];
  const existing = await getTodayUsage(userId);

  if (existing) {
    const { data, error } = await getSupabase()
      .from("usage_tracking")
      .update({ messages_used: existing.messages_used + 1 })
      .eq("id", existing.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  const { data, error } = await getSupabase()
    .from("usage_tracking")
    .insert({ user_id: userId, date: today, messages_used: 1, tier_at_time: tier })
    .select()
    .single();

  if (error) throw error;
  return data;
}
```

**Step 7: Write unit test for user queries (mocked Supabase)**

Create `tests/db/queries/users.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

// We test the query logic by mocking Supabase client
// Integration tests against real Supabase would go in a separate suite

describe("user queries", () => {
  it("findOrCreateUser returns existing user if found", async () => {
    const mockUser = {
      id: "uuid-1",
      telegram_id: 12345,
      username: "testuser",
      tier: "free",
      daily_message_count: 0,
      created_at: "2026-01-01",
      updated_at: "2026-01-01",
    };

    // Mock getSupabase to return our mock data
    vi.doMock("../../../src/db/client.js", () => ({
      getSupabase: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: mockUser, error: null }),
            }),
          }),
        }),
      }),
    }));

    const { findOrCreateUser } = await import("../../../src/db/queries/users.js");
    const user = await findOrCreateUser(12345, "testuser");
    expect(user.telegram_id).toBe(12345);
  });
});
```

**Step 8: Run tests**

Run: `npx vitest run tests/db/`
Expected: PASS

**Step 9: Commit**

```bash
git add supabase/ src/db/ tests/db/
git commit -m "feat: add Supabase client, DB schema migration, and query layer"
```

---

## Task 4: LLM Service — Hugging Face Client

**Files:**
- Create: `src/services/llm/huggingface.ts`
- Create: `src/services/llm/prompts.ts`
- Create: `tests/services/llm/huggingface.test.ts`

**Step 1: Write the failing test**

Create `tests/services/llm/huggingface.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

describe("HuggingFace LLM service", () => {
  it("generateReply calls HF endpoint with correct prompt", async () => {
    const mockTextGeneration = vi.fn().mockResolvedValue({
      generated_text: "Option 1: Hey, that sounds great!\nOption 2: Tell me more about that!",
    });

    vi.doMock("@huggingface/inference", () => ({
      HfInference: vi.fn().mockImplementation(() => ({
        textGeneration: mockTextGeneration,
      })),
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
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/services/llm/huggingface.test.ts`
Expected: FAIL — module not found

**Step 3: Create prompts module**

Create `src/services/llm/prompts.ts`:

```typescript
export const SYSTEM_PROMPT = `You are Wingman, an assistant that helps men have genuine, respectful conversations with women. Your goal is to help the user express themselves authentically, build real connection, and be interesting without being manipulative.

Rules:
- Suggest responses that sound natural, not robotic
- Adapt your tone to the conversation context
- Never suggest lies or manipulation
- Be direct and concise
- Provide 2-3 response options
- Focus on building genuine connection

Format your reply as numbered options:
1: [first option]
2: [second option]
3: [third option — optional, only if relevant]`;

export function buildPrompt(
  conversationHistory: Array<{ role: string; content: string }>,
  systemPrompt: string = SYSTEM_PROMPT
): string {
  const historyText = conversationHistory
    .map((msg) => `${msg.role === "user" ? "User" : "Wingman"}: ${msg.content}`)
    .join("\n");

  return `${systemPrompt}\n\n--- Conversation so far ---\n${historyText}\n\n--- Suggest replies ---\nWingman:`;
}
```

**Step 4: Create HuggingFace service**

Create `src/services/llm/huggingface.ts`:

```typescript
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
```

**Step 5: Run tests**

Run: `npx vitest run tests/services/llm/huggingface.test.ts`
Expected: PASS

**Step 6: Commit**

```bash
git add src/services/llm/ tests/services/llm/
git commit -m "feat: add HuggingFace LLM service with prompt builder"
```

---

## Task 5: OCR Service

**Files:**
- Create: `src/services/llm/ocr.ts`
- Create: `tests/services/llm/ocr.test.ts`

**Step 1: Write the failing test**

Create `tests/services/llm/ocr.test.ts`:

```typescript
import { describe, it, expect, vi } from "vitest";

describe("OCR service", () => {
  it("extractTextFromImage calls HF inference with image buffer", async () => {
    const mockImageToText = vi.fn().mockResolvedValue({
      generated_text: "Hey! How was your weekend?",
    });

    vi.doMock("@huggingface/inference", () => ({
      HfInference: vi.fn().mockImplementation(() => ({
        imageToText: mockImageToText,
      })),
    }));

    const { createOCRService } = await import("../../../src/services/llm/ocr.js");
    const ocr = createOCRService({ apiToken: "test-token", model: "microsoft/trocr-large-printed" });

    const text = await ocr.extractText(Buffer.from("fake-image-data"));

    expect(text).toBe("Hey! How was your weekend?");
    expect(mockImageToText).toHaveBeenCalledOnce();
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/services/llm/ocr.test.ts`
Expected: FAIL — module not found

**Step 3: Write the implementation**

Create `src/services/llm/ocr.ts`:

```typescript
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
        data: imageBuffer,
      });

      return result.generated_text?.trim() ?? "";
    },
  };
}
```

**Step 4: Run tests**

Run: `npx vitest run tests/services/llm/ocr.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/services/llm/ocr.ts tests/services/llm/ocr.test.ts
git commit -m "feat: add OCR service using HuggingFace TrOCR"
```

---

## Task 6: Usage Service (Freemium Limiter)

**Files:**
- Create: `src/services/usage.ts`
- Create: `tests/services/usage.test.ts`

**Step 1: Write the failing test**

Create `tests/services/usage.test.ts`:

```typescript
import { describe, it, expect, vi } from "vitest";

describe("usage service", () => {
  it("canSendMessage returns true for free user under limit", () => {
    const { canSendMessage } = require("../src/services/usage.js");
    expect(canSendMessage("free", 3, 5)).toBe(true);
  });

  it("canSendMessage returns false for free user at limit", () => {
    const { canSendMessage } = require("../src/services/usage.js");
    expect(canSendMessage("free", 5, 5)).toBe(false);
  });

  it("canSendMessage always returns true for premium user", () => {
    const { canSendMessage } = require("../src/services/usage.js");
    expect(canSendMessage("premium", 999, 5)).toBe(true);
  });

  it("getRemainingMessages returns correct count for free tier", () => {
    const { getRemainingMessages } = require("../src/services/usage.js");
    expect(getRemainingMessages("free", 3, 5)).toBe(2);
  });

  it("getRemainingMessages returns Infinity for premium tier", () => {
    const { getRemainingMessages } = require("../src/services/usage.js");
    expect(getRemainingMessages("premium", 50, 5)).toBe(Infinity);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/services/usage.test.ts`
Expected: FAIL — module not found

**Step 3: Write the implementation**

Create `src/services/usage.ts`:

```typescript
export function canSendMessage(
  tier: string,
  currentCount: number,
  dailyLimit: number
): boolean {
  if (tier === "premium") return true;
  return currentCount < dailyLimit;
}

export function getRemainingMessages(
  tier: string,
  currentCount: number,
  dailyLimit: number
): number {
  if (tier === "premium") return Infinity;
  return Math.max(0, dailyLimit - currentCount);
}
```

**Step 4: Run tests**

Run: `npx vitest run tests/services/usage.test.ts`
Expected: 5 tests PASS

**Step 5: Commit**

```bash
git add src/services/usage.ts tests/services/usage.test.ts
git commit -m "feat: add freemium usage limiter service"
```

---

## Task 7: Telegram Bot Setup + Commands

**Files:**
- Create: `src/bot/index.ts`
- Create: `src/bot/commands/start.ts`
- Create: `src/bot/commands/new.ts`
- Create: `src/bot/commands/switch.ts`
- Create: `src/bot/commands/list.ts`
- Create: `src/bot/commands/status.ts`
- Create: `src/bot/commands/help.ts`

**Step 1: Create bot setup**

Create `src/bot/index.ts`:

```typescript
import { Bot, webhookCallback } from "grammy";
import type { Env } from "../config/env.js";
import { registerCommands } from "./commands/start.js";

export function createBot(env: Env): Bot {
  const bot = new Bot(env.BOT_TOKEN);

  registerCommands(bot, env);

  bot.catch((err) => {
    console.error("Bot error:", err);
  });

  return bot;
}

export { webhookCallback };
```

**Step 2: Create /start command**

Create `src/bot/commands/start.ts`:

```typescript
import { Bot } from "grammy";
import type { Env } from "../../config/env.js";
import { findOrCreateUser } from "../../db/queries/users.js";
import { registerNewCommand } from "./new.js";
import { registerSwitchCommand } from "./switch.js";
import { registerListCommand } from "./list.js";
import { registerStatusCommand } from "./status.js";
import { registerHelpCommand } from "./help.js";

export function registerCommands(bot: Bot, env: Env): void {
  bot.command("start", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);

    await ctx.reply(
      `Welcome to Wingman! I'm here to help you have genuine, meaningful conversations.\n\n` +
      `Here's how to get started:\n` +
      `1. Use /new <name> to start tracking a conversation\n` +
      `2. Send me a screenshot or paste the text from your chat\n` +
      `3. I'll suggest thoughtful replies\n\n` +
      `You have ${env.FREE_DAILY_LIMIT} free messages per day. Use /status to check.\n\n` +
      `Type /help for all commands.`
    );
  });

  registerNewCommand(bot);
  registerSwitchCommand(bot);
  registerListCommand(bot);
  registerStatusCommand(bot, env);
  registerHelpCommand(bot);
}
```

**Step 3: Create /new command**

Create `src/bot/commands/new.ts`:

```typescript
import { Bot } from "grammy";
import { findOrCreateUser } from "../../db/queries/users.js";
import { createConversation, getConversationByName } from "../../db/queries/conversations.js";

export function registerNewCommand(bot: Bot): void {
  bot.command("new", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const name = ctx.match?.trim();
    if (!name) {
      await ctx.reply("Usage: /new <name>\nExample: /new Maria");
      return;
    }

    const user = await findOrCreateUser(telegramId, ctx.from?.username);
    const existing = await getConversationByName(user.id, name);

    if (existing) {
      await ctx.reply(`You already have a conversation with "${name}". Use /switch ${name} to go there.`);
      return;
    }

    await createConversation(user.id, name);
    await ctx.reply(`Started tracking conversation with "${name}". Now send me screenshots or text from your chat!`);
  });
}
```

**Step 4: Create /switch command**

Create `src/bot/commands/switch.ts`:

```typescript
import { Bot } from "grammy";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getConversationByName } from "../../db/queries/conversations.js";

// In-memory map of active conversation per user (telegramId -> conversationId)
export const activeConversations = new Map<number, string>();

export function registerSwitchCommand(bot: Bot): void {
  bot.command("switch", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const name = ctx.match?.trim();
    if (!name) {
      await ctx.reply("Usage: /switch <name>\nExample: /switch Maria");
      return;
    }

    const user = await findOrCreateUser(telegramId, ctx.from?.username);
    const conversation = await getConversationByName(user.id, name);

    if (!conversation) {
      await ctx.reply(`No conversation found with "${name}". Use /new ${name} to create one.`);
      return;
    }

    activeConversations.set(telegramId, conversation.id);
    await ctx.reply(`Switched to conversation with "${name}".`);
  });
}
```

**Step 5: Create /list command**

Create `src/bot/commands/list.ts`:

```typescript
import { Bot } from "grammy";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getConversationsByUser } from "../../db/queries/conversations.js";
import { activeConversations } from "./switch.js";

export function registerListCommand(bot: Bot): void {
  bot.command("list", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);
    const conversations = await getConversationsByUser(user.id);

    if (conversations.length === 0) {
      await ctx.reply("No conversations yet. Use /new <name> to start one.");
      return;
    }

    const activeId = activeConversations.get(telegramId);
    const lines = conversations.map(
      (c) => `${c.id === activeId ? "→ " : "  "}${c.girl_name}`
    );

    await ctx.reply(`Your conversations:\n${lines.join("\n")}\n\nUse /switch <name> to change.`);
  });
}
```

**Step 6: Create /status command**

Create `src/bot/commands/status.ts`:

```typescript
import { Bot } from "grammy";
import type { Env } from "../../config/env.js";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getTodayUsage } from "../../db/queries/usage.js";
import { getRemainingMessages } from "../../services/usage.js";

export function registerStatusCommand(bot: Bot, env: Env): void {
  bot.command("status", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);
    const usage = await getTodayUsage(user.id);
    const used = usage?.messages_used ?? 0;
    const remaining = getRemainingMessages(user.tier, used, env.FREE_DAILY_LIMIT);

    if (user.tier === "premium") {
      await ctx.reply(`Plan: Premium\nMessages today: ${used}\nRemaining: Unlimited`);
    } else {
      await ctx.reply(
        `Plan: Free\nMessages today: ${used}/${env.FREE_DAILY_LIMIT}\nRemaining: ${remaining}`
      );
    }
  });
}
```

**Step 7: Create /help command**

Create `src/bot/commands/help.ts`:

```typescript
import { Bot } from "grammy";

export function registerHelpCommand(bot: Bot): void {
  bot.command("help", async (ctx) => {
    await ctx.reply(
      `Wingman Commands:\n\n` +
      `/new <name> — Start tracking a new conversation\n` +
      `/switch <name> — Switch to a different conversation\n` +
      `/list — View all your conversations\n` +
      `/status — Check your daily usage\n` +
      `/help — Show this message\n\n` +
      `How to use:\n` +
      `1. Create a conversation with /new\n` +
      `2. Send a screenshot or paste text from your chat\n` +
      `3. I'll suggest genuine, thoughtful replies`
    );
  });
}
```

**Step 8: Commit**

```bash
git add src/bot/
git commit -m "feat: add Telegram bot setup with all commands (/start, /new, /switch, /list, /status, /help)"
```

---

## Task 8: Message Handlers (Text + Image)

**Files:**
- Create: `src/bot/handlers/text.ts`
- Create: `src/bot/handlers/image.ts`
- Modify: `src/bot/index.ts` — register handlers

**Step 1: Create text handler**

Create `src/bot/handlers/text.ts`:

```typescript
import { Context } from "grammy";
import type { Env } from "../../config/env.js";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getRecentMessages, addMessage } from "../../db/queries/messages.js";
import { incrementUsage, getTodayUsage } from "../../db/queries/usage.js";
import { canSendMessage } from "../../services/usage.js";
import { activeConversations } from "../commands/switch.js";
import type { LLMService } from "../../services/llm/huggingface.js";

export function createTextHandler(env: Env, llm: LLMService) {
  return async (ctx: Context) => {
    const telegramId = ctx.from?.id;
    const text = ctx.message?.text;
    if (!telegramId || !text) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);

    // Check usage limits
    const usage = await getTodayUsage(user.id);
    const usedCount = usage?.messages_used ?? 0;
    if (!canSendMessage(user.tier, usedCount, env.FREE_DAILY_LIMIT)) {
      await ctx.reply(
        "You've reached your daily limit. Upgrade to Premium for unlimited messages!"
      );
      return;
    }

    // Check active conversation
    const conversationId = activeConversations.get(telegramId);
    if (!conversationId) {
      await ctx.reply(
        "No active conversation. Use /new <name> to start one, or /switch <name> to select one."
      );
      return;
    }

    // Save user message
    await addMessage(conversationId, "user", text, "text");

    // Build context from history
    const history = await getRecentMessages(conversationId, 20);
    const conversationHistory = history.map((m) => ({
      role: m.role,
      content: m.role === "assistant" ? (m.suggested_reply ?? m.content) : m.content,
    }));

    // Generate reply
    await ctx.replyWithChatAction("typing");
    const reply = await llm.generateReply({ conversationHistory });

    // Save assistant message and track usage
    await addMessage(conversationId, "assistant", text, "text", reply);
    await incrementUsage(user.id, user.tier);

    await ctx.reply(reply);
  };
}
```

**Step 2: Create image handler**

Create `src/bot/handlers/image.ts`:

```typescript
import { Context } from "grammy";
import type { Env } from "../../config/env.js";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getRecentMessages, addMessage } from "../../db/queries/messages.js";
import { incrementUsage, getTodayUsage } from "../../db/queries/usage.js";
import { canSendMessage } from "../../services/usage.js";
import { activeConversations } from "../commands/switch.js";
import type { LLMService } from "../../services/llm/huggingface.js";
import type { OCRService } from "../../services/llm/ocr.js";

export function createImageHandler(env: Env, llm: LLMService, ocr: OCRService) {
  return async (ctx: Context) => {
    const telegramId = ctx.from?.id;
    const photo = ctx.message?.photo;
    if (!telegramId || !photo || photo.length === 0) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);

    // Check usage limits
    const usage = await getTodayUsage(user.id);
    const usedCount = usage?.messages_used ?? 0;
    if (!canSendMessage(user.tier, usedCount, env.FREE_DAILY_LIMIT)) {
      await ctx.reply(
        "You've reached your daily limit. Upgrade to Premium for unlimited messages!"
      );
      return;
    }

    // Check active conversation
    const conversationId = activeConversations.get(telegramId);
    if (!conversationId) {
      await ctx.reply(
        "No active conversation. Use /new <name> to start one, or /switch <name> to select one."
      );
      return;
    }

    await ctx.replyWithChatAction("typing");

    // Download the largest photo
    const file = await ctx.api.getFile(photo[photo.length - 1].file_id);
    const fileUrl = `https://api.telegram.org/file/bot${env.BOT_TOKEN}/${file.file_path}`;
    const response = await fetch(fileUrl);
    const imageBuffer = Buffer.from(await response.arrayBuffer());

    // Extract text via OCR
    const extractedText = await ocr.extractText(imageBuffer);

    if (!extractedText) {
      await ctx.reply("I couldn't read the text in that screenshot. Try sending the text directly.");
      return;
    }

    // Save user message (with extracted text)
    await addMessage(conversationId, "user", extractedText, "image");

    // Build context from history
    const history = await getRecentMessages(conversationId, 20);
    const conversationHistory = history.map((m) => ({
      role: m.role,
      content: m.role === "assistant" ? (m.suggested_reply ?? m.content) : m.content,
    }));

    // Generate reply
    const reply = await llm.generateReply({ conversationHistory });

    // Save assistant message and track usage
    await addMessage(conversationId, "assistant", extractedText, "image", reply);
    await incrementUsage(user.id, user.tier);

    await ctx.reply(reply);
  };
}
```

**Step 3: Update bot/index.ts to register handlers**

Modify `src/bot/index.ts`:

```typescript
import { Bot, webhookCallback } from "grammy";
import type { Env } from "../config/env.js";
import { registerCommands } from "./commands/start.js";
import { createTextHandler } from "./handlers/text.js";
import { createImageHandler } from "./handlers/image.js";
import type { LLMService } from "../services/llm/huggingface.js";
import type { OCRService } from "../services/llm/ocr.js";

export function createBot(env: Env, llm: LLMService, ocr: OCRService): Bot {
  const bot = new Bot(env.BOT_TOKEN);

  registerCommands(bot, env);

  // Message handlers
  bot.on("message:photo", createImageHandler(env, llm, ocr));
  bot.on("message:text", createTextHandler(env, llm));

  bot.catch((err) => {
    console.error("Bot error:", err);
  });

  return bot;
}

export { webhookCallback };
```

**Step 4: Commit**

```bash
git add src/bot/handlers/ src/bot/index.ts
git commit -m "feat: add text and image message handlers with OCR + LLM pipeline"
```

---

## Task 9: Wire Everything Together in index.ts

**Files:**
- Modify: `src/index.ts`

**Step 1: Write the full entry point**

Replace `src/index.ts`:

```typescript
import "dotenv/config";
import express from "express";
import { loadEnv } from "./config/env.js";
import { initSupabase } from "./db/client.js";
import { createBot, webhookCallback } from "./bot/index.js";
import { createHFService } from "./services/llm/huggingface.js";
import { createOCRService } from "./services/llm/ocr.js";

async function main() {
  const env = loadEnv();

  // Init services
  initSupabase(env);

  const llm = createHFService({
    apiToken: env.HF_API_TOKEN,
    endpointUrl: env.HF_INFERENCE_ENDPOINT,
  });

  const ocr = createOCRService({
    apiToken: env.HF_API_TOKEN,
    model: env.HF_OCR_MODEL,
  });

  // Init bot
  const bot = createBot(env, llm, ocr);

  // Express server
  const app = express();

  // Webhook endpoint
  app.use(express.json());
  app.post(`/webhook/${env.WEBHOOK_SECRET}`, webhookCallback(bot, "express"));

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.listen(env.PORT, () => {
    console.log(`Wingman server running on port ${env.PORT}`);
    console.log(`Webhook path: /webhook/${env.WEBHOOK_SECRET}`);
  });

  // Set webhook URL
  if (env.NODE_ENV === "production") {
    await bot.api.setWebhook(`${env.WEBHOOK_DOMAIN}/webhook/${env.WEBHOOK_SECRET}`);
    console.log(`Webhook set to ${env.WEBHOOK_DOMAIN}`);
  } else {
    // In dev, use long polling
    console.log("Starting bot in long polling mode (dev)...");
    bot.start();
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
```

**Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: No errors

**Step 3: Commit**

```bash
git add src/index.ts
git commit -m "feat: wire all services together in entry point (webhook + polling)"
```

---

## Task 10: Docker Setup

**Files:**
- Create: `Dockerfile`
- Create: `docker-compose.yml`
- Create: `.dockerignore`

**Step 1: Create Dockerfile**

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

**Step 2: Create docker-compose.yml**

```yaml
services:
  wingman:
    build: .
    ports:
      - "${PORT:-3000}:3000"
    env_file:
      - .env
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:3000/health"]
      interval: 30s
      timeout: 5s
      retries: 3
```

**Step 3: Create .dockerignore**

```
node_modules/
dist/
.env
.git/
tests/
training/
docs/
*.md
```

**Step 4: Verify Docker builds**

Run: `docker build -t wingman .`
Expected: Builds successfully

**Step 5: Commit**

```bash
git add Dockerfile docker-compose.yml .dockerignore
git commit -m "feat: add Docker setup for production deployment"
```

---

## Task 11: Logger Utility

**Files:**
- Create: `src/utils/logger.ts`

**Step 1: Create simple logger**

Create `src/utils/logger.ts`:

```typescript
type LogLevel = "debug" | "info" | "warn" | "error";

const LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel = (process.env.LOG_LEVEL as LogLevel) ?? "info";

function log(level: LogLevel, message: string, data?: unknown): void {
  if (LEVELS[level] < LEVELS[currentLevel]) return;

  const timestamp = new Date().toISOString();
  const entry = { timestamp, level, message, ...(data ? { data } : {}) };
  console[level === "debug" ? "log" : level](JSON.stringify(entry));
}

export const logger = {
  debug: (msg: string, data?: unknown) => log("debug", msg, data),
  info: (msg: string, data?: unknown) => log("info", msg, data),
  warn: (msg: string, data?: unknown) => log("warn", msg, data),
  error: (msg: string, data?: unknown) => log("error", msg, data),
};
```

**Step 2: Commit**

```bash
git add src/utils/logger.ts
git commit -m "feat: add structured JSON logger utility"
```

---

## Task 12: Rate Limit Middleware

**Files:**
- Create: `src/middleware/rateLimit.ts`
- Create: `tests/middleware/rateLimit.test.ts`

**Step 1: Write the failing test**

Create `tests/middleware/rateLimit.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRateLimiter } from "../src/middleware/rateLimit.js";

describe("rate limiter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("allows requests under limit", () => {
    const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 3 });
    expect(limiter.check("user-1")).toBe(true);
    expect(limiter.check("user-1")).toBe(true);
    expect(limiter.check("user-1")).toBe(true);
  });

  it("blocks requests over limit", () => {
    const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 2 });
    limiter.check("user-1");
    limiter.check("user-1");
    expect(limiter.check("user-1")).toBe(false);
  });

  it("resets after window expires", () => {
    const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 1 });
    limiter.check("user-1");
    expect(limiter.check("user-1")).toBe(false);

    vi.advanceTimersByTime(61000);
    expect(limiter.check("user-1")).toBe(true);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx vitest run tests/middleware/rateLimit.test.ts`
Expected: FAIL — module not found

**Step 3: Write the implementation**

Create `src/middleware/rateLimit.ts`:

```typescript
interface RateLimiterConfig {
  windowMs: number;
  maxRequests: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export function createRateLimiter(config: RateLimiterConfig) {
  const store = new Map<string, RateLimitEntry>();

  return {
    check(key: string): boolean {
      const now = Date.now();
      const entry = store.get(key);

      if (!entry || now >= entry.resetAt) {
        store.set(key, { count: 1, resetAt: now + config.windowMs });
        return true;
      }

      if (entry.count >= config.maxRequests) {
        return false;
      }

      entry.count++;
      return true;
    },
  };
}
```

**Step 4: Run tests**

Run: `npx vitest run tests/middleware/rateLimit.test.ts`
Expected: 3 tests PASS

**Step 5: Commit**

```bash
git add src/middleware/rateLimit.ts tests/middleware/rateLimit.test.ts
git commit -m "feat: add in-memory rate limiter middleware"
```

---

## Task 13: Training Pipeline Scaffolding

**Files:**
- Create: `training/README.md`
- Create: `training/dataset/prepare.py`
- Create: `training/train.py`
- Create: `training/eval.py`
- Create: `training/requirements.txt`

**Step 1: Create training requirements**

Create `training/requirements.txt`:

```
transformers>=4.40.0
datasets>=2.19.0
peft>=0.10.0
bitsandbytes>=0.43.0
accelerate>=0.29.0
trl>=0.8.0
huggingface_hub>=0.22.0
```

**Step 2: Create dataset preparation script**

Create `training/dataset/prepare.py`:

```python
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
```

**Step 3: Create training script**

Create `training/train.py`:

```python
"""
Fine-tune a base model for Wingman using QLoRA.

Usage:
  python train.py --base_model meta-llama/Llama-3.1-8B-Instruct \
                  --dataset training_data.jsonl \
                  --output_dir ./wingman-model \
                  --hub_model_id your-username/wingman-v1
"""

import argparse
from datasets import load_dataset
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from trl import SFTTrainer, SFTConfig
import torch


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base_model", type=str, required=True)
    parser.add_argument("--dataset", type=str, required=True)
    parser.add_argument("--output_dir", type=str, default="./wingman-model")
    parser.add_argument("--hub_model_id", type=str, default=None)
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch_size", type=int, default=4)
    parser.add_argument("--learning_rate", type=float, default=2e-4)
    parser.add_argument("--max_seq_length", type=int, default=2048)
    args = parser.parse_args()

    # QLoRA config
    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.bfloat16,
        bnb_4bit_use_double_quant=True,
    )

    # Load model
    model = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        quantization_config=bnb_config,
        device_map="auto",
        trust_remote_code=True,
    )

    tokenizer = AutoTokenizer.from_pretrained(args.base_model)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    model = prepare_model_for_kbit_training(model)

    # LoRA config
    lora_config = LoraConfig(
        r=16,
        lora_alpha=32,
        target_modules=["q_proj", "v_proj", "k_proj", "o_proj"],
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
    )

    model = get_peft_model(model, lora_config)
    model.print_trainable_parameters()

    # Load dataset
    dataset = load_dataset("json", data_files=args.dataset, split="train")

    # Training config
    training_config = SFTConfig(
        output_dir=args.output_dir,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=args.batch_size,
        learning_rate=args.learning_rate,
        max_seq_length=args.max_seq_length,
        logging_steps=10,
        save_strategy="epoch",
        push_to_hub=args.hub_model_id is not None,
        hub_model_id=args.hub_model_id,
    )

    # Train
    trainer = SFTTrainer(
        model=model,
        args=training_config,
        train_dataset=dataset,
        tokenizer=tokenizer,
    )

    trainer.train()
    trainer.save_model()

    if args.hub_model_id:
        trainer.push_to_hub()
        print(f"Model pushed to hub: {args.hub_model_id}")

    print(f"Training complete. Model saved to {args.output_dir}")


if __name__ == "__main__":
    main()
```

**Step 4: Create evaluation script**

Create `training/eval.py`:

```python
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
```

**Step 5: Commit**

```bash
git add training/
git commit -m "feat: add training pipeline scaffolding (dataset prep, QLoRA fine-tuning, eval)"
```

---

## Task 14: Run All Tests + Final Verification

**Step 1: Run the full test suite**

Run: `npx vitest run`
Expected: All tests PASS

**Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

**Step 3: Verify Docker builds**

Run: `docker build -t wingman .`
Expected: Build succeeds

**Step 4: Final commit if any fixes were needed**

```bash
git add -A
git commit -m "chore: fix any issues from final verification"
```

---

## Summary

| Task | Description | Key Files |
|------|-------------|-----------|
| 1 | Project scaffolding | package.json, tsconfig, .env.example |
| 2 | Environment config | src/config/env.ts |
| 3 | Supabase + DB queries | src/db/, supabase/migrations/ |
| 4 | HuggingFace LLM service | src/services/llm/huggingface.ts |
| 5 | OCR service | src/services/llm/ocr.ts |
| 6 | Usage limiter | src/services/usage.ts |
| 7 | Bot commands | src/bot/commands/ |
| 8 | Message handlers | src/bot/handlers/ |
| 9 | Entry point wiring | src/index.ts |
| 10 | Docker setup | Dockerfile, docker-compose.yml |
| 11 | Logger utility | src/utils/logger.ts |
| 12 | Rate limiter | src/middleware/rateLimit.ts |
| 13 | Training pipeline | training/ |
| 14 | Final verification | Run all tests + build |
