create extension if not exists "uuid-ossp";

create table users (
  id uuid primary key default uuid_generate_v4(),
  telegram_id bigint unique not null,
  username text,
  tier text not null default 'free' check (tier in ('free', 'premium')),
  daily_message_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table conversations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id) on delete cascade,
  girl_name text not null,
  context_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content_type text not null default 'text' check (content_type in ('text', 'image')),
  content text not null,
  suggested_reply text,
  created_at timestamptz not null default now()
);

create table usage_tracking (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id) on delete cascade,
  date date not null default current_date,
  messages_used int not null default 0,
  tier_at_time text not null,
  unique (user_id, date)
);

create index idx_users_telegram_id on users(telegram_id);
create index idx_conversations_user_id on conversations(user_id);
create index idx_messages_conversation_id on messages(conversation_id);
create index idx_messages_created_at on messages(created_at);
create index idx_usage_tracking_user_date on usage_tracking(user_id, date);

alter table users enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table usage_tracking enable row level security;
