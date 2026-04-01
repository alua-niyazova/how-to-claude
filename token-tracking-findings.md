# Claude Code Token Tracking — How It Works

> A practical guide to understanding tokens, costs, and context windows in Claude Code. Written for developers who may be new to the Claude API.

## TL;DR

- **Tokens** are the unit of text (~4 characters) that Claude processes. Every API call is billed by token count — input tokens (what you send) and output tokens (what Claude generates).
- The **context window** (200K–1M tokens) is Claude's "working memory" — everything it can see at once. When it fills up, older messages get compressed.
- The Claude API is **stateless**: the full conversation is re-sent on every turn. **Prompt caching** (0.1x input price) makes this affordable by reusing previously processed content.
- On **API pricing**, you pay per token. On **subscription plans** (Pro/Max), you pay a flat monthly fee and are limited by rate limits instead.
- Use `cost.total_cost_usd` from the status line JSON for quick cost tracking, or the per-turn formula for a breakdown by token type.

---

## Table of Contents

1. [Key Concepts for Beginners](#key-concepts-for-beginners)
2. [Glossary](#glossary)
3. [What Is `context_window`?](#what-is-context_window)
4. [Context Window Fields](#context-window-fields)
5. [Key Finding: `total_input_tokens` Behavior](#key-finding-total_input_tokens-behavior)
6. [API Pricing](#api-pricing-per-1m-tokens-usd)
7. [What Gets Cached](#what-gets-cached)
8. [Where Do System Prompt Tokens Go?](#where-do-system-prompt-tokens-go)
9. [Session Cost Tracking](#session-cost-tracking)
10. [Cache Reads Are Billed Every Turn](#cache-reads-are-billed-every-turn)
11. [Extended Thinking & Tool Use Tokens](#extended-thinking--tool-use-tokens)
12. [Subscription Plans vs. API Pricing](#subscription-plans-vs-api-pricing)
13. [Practical Tips: Controlling Costs](#practical-tips-controlling-costs)
14. [How to Set Up the Statusline](#how-to-set-up-the-statusline)

---

## Key Concepts for Beginners

If you're new to Claude or LLM APIs, start here. These concepts underpin everything else in this document.

### What Is a Token?

A **token** is the basic unit of text that language models process. It's not exactly a word or a character — it's somewhere in between.

- ~4 characters per token in English
- ~0.75 words per token
- "Hello, world!" ≈ 4 tokens
- A typical 500-word email ≈ ~670 tokens

Everything Claude reads (your messages, system instructions, tool definitions) and everything Claude writes (responses, tool calls, thinking) is measured in tokens. Tokens are how usage is metered and billed.

**Ref:** [platform.claude.com/docs/en/about-claude/pricing](https://platform.claude.com/docs/en/about-claude/pricing) — *"Tokens are pieces of text that models process. As a rough estimate, 1 token is approximately 4 characters or 0.75 words in English."*

### What Is a Context Window?

The **context window** is Claude's "working memory" — all the text it can reference when generating a response. Think of it like a desk: everything on the desk can be read, but once it's full, something has to come off.

| Model | Context Window |
|-------|---------------|
| Claude Opus 4.6 | 1,000,000 tokens (~750K words) |
| Claude Sonnet 4.6 | 1,000,000 tokens (~750K words) |
| Claude Haiku 4.5 | 200,000 tokens (~150K words) |

**What counts toward the context window:**
- System prompt + tool definitions (sent every call)
- Full conversation history (all previous turns)
- Your latest message
- Cache read/write tokens
- Output tokens (Claude's response)

**What happens when it fills up:** In Claude Code, older messages are automatically **compressed** (summarized) to free up space. This keeps the conversation going but can lose detail from earlier turns. The status line's `used_percentage` tells you how close you are.

**Ref:** [platform.claude.com/docs/en/build-with-claude/context-windows](https://platform.claude.com/docs/en/build-with-claude/context-windows)

### What Is Prompt Caching?

Every Claude API call is **stateless** — there's no persistent conversation on Anthropic's servers. The client (Claude Code, claude.ai, your app) sends the **entire conversation** every single turn. Without optimization, this means reprocessing thousands of tokens that haven't changed.

**Prompt caching** solves this. Anthropic's servers remember content you've sent before and skip reprocessing it:

1. **First call**: Static content (system prompt, tool definitions, conversation history) is processed and cached → billed as **cache write** (1.25x input price for 5-min TTL)
2. **Subsequent calls**: Same content is served from cache → billed as **cache read** (0.1x input price — 90% savings)
3. **New content** (your latest message, new tool results) → billed as regular **input tokens** (1x)

Cache entries expire after **5 minutes of inactivity** (or 1 hour with extended caching). After expiry, the next call re-caches the content.

```
Turn 1: [system prompt + tools + message] → all cache WRITE (1.25x)
Turn 2: [system prompt + tools]           → cache READ (0.1x)
         [new message]                     → regular input (1x)
Turn 3: [system prompt + tools + history]  → cache READ (0.1x)
         [new message]                     → regular input (1x)
```

**Ref:** [platform.claude.com/docs/en/build-with-claude/prompt-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)

### What Is a System Prompt?

The **system prompt** is a set of instructions sent to Claude at the beginning of every API call. You never see it directly — it's injected by the application (Claude Code, claude.ai, etc.) before your message.

In Claude Code, the system prompt includes:
- Behavioral instructions (how to respond, what tools to use)
- Your `CLAUDE.md` project instructions
- Memory files
- Skills definitions
- Git status snapshot

In this project, the system prompt is ~5.9K tokens. **Tool definitions** (the schemas for Read, Write, Bash, Grep, etc.) add another ~7.9K tokens. These ~14K tokens are sent on *every single API call*, but thanks to prompt caching, they're typically served from cache at 0.1x cost after the first call.

### How a Single API Call Works

Here's what happens when you send a message in Claude Code:

```
┌─────────────────────────────────────────────────┐
│                  YOUR MESSAGE                    │
│              "fix the login bug"                 │
└──────────────────────┬──────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────┐
│            FULL API REQUEST (input)              │
│                                                  │
│  System prompt .............. ~5.9K tokens       │
│  Tool definitions ........... ~7.9K tokens       │
│  Memory / CLAUDE.md ......... ~2K tokens         │
│  Conversation history ....... varies             │
│  Your latest message ........ ~10 tokens         │
│                                                  │
│  Most of this is cache READ (0.1x price)         │
│  Only new content is full-price input            │
└──────────────────────┬──────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────┐
│           CLAUDE'S RESPONSE (output)             │
│                                                  │
│  Thinking tokens (if extended thinking) .. billed│
│  Text response .......................... billed │
│  Tool calls ............................. billed │
│                                                  │
│  All output tokens billed at output rate         │
└─────────────────────────────────────────────────┘
```

This entire cycle repeats for every turn in the conversation. The conversation history grows each turn, so cache reads increase over time.

---

## Glossary

Quick reference for abbreviations and terms used throughout this document.

| Term | Full Name | Meaning |
|------|-----------|---------|
| `in` | Input tokens | New (non-cached) input tokens sent to Claude |
| `cr` | Cache read | Input tokens served from Anthropic's prompt cache (0.1x price) |
| `cw` | Cache write | Input tokens being cached for the first time (1.25x or 2x price) |
| `out` | Output tokens | Tokens Claude generated (response text, tool calls, thinking) |
| MTok | Million tokens | Pricing unit — e.g., "$5/MTok" = $5 per 1,000,000 tokens |
| TTL | Time to live | How long a cache entry lasts before expiring (5 min or 1 hour) |
| ctx | Context window | The total "working memory" available to Claude (200K–1M tokens) |
| `used_percentage` | Context usage % | How full the context window is (0–100%) |
| `total_input_tokens` | Session input total | Cumulative input tokens across all API calls in the session |
| `total_output_tokens` | Session output total | Cumulative output tokens across all API calls in the session |
| `cost.total_cost_usd` | Session cost | Built-in session cost in USD provided by Claude Code |

---

## What Is `context_window`?

The `context_window` object is part of the JSON session data that Claude Code passes to status line scripts (and hooks) via stdin. It contains real-time token usage information for the current session.

**Where to find it:** Claude Code sends this data automatically to your [status line command](https://code.claude.com/docs/en/statusline) after each assistant message. You don't query it — your script receives it on stdin.

**Official docs:** [code.claude.com/docs/en/statusline](https://code.claude.com/docs/en/statusline) — covers setup, all available fields, and examples.

### Full JSON Schema (sent to status line scripts)

The `context_window` object is one part of a larger JSON payload. The full schema includes:

```json
{
  "cwd": "/current/working/directory",
  "session_id": "abc123...",
  "transcript_path": "/path/to/transcript.jsonl",
  "model": {
    "id": "claude-opus-4-6",
    "display_name": "Opus"
  },
  "workspace": {
    "current_dir": "/current/working/directory",
    "project_dir": "/original/project/directory"
  },
  "version": "1.0.80",
  "cost": {
    "total_cost_usd": 0.01234,
    "total_duration_ms": 45000,
    "total_api_duration_ms": 2300,
    "total_lines_added": 156,
    "total_lines_removed": 23
  },
  "context_window": {
    "total_input_tokens": 15234,
    "total_output_tokens": 4521,
    "context_window_size": 200000,
    "used_percentage": 8,
    "remaining_percentage": 92,
    "current_usage": {
      "input_tokens": 8500,
      "output_tokens": 1200,
      "cache_creation_input_tokens": 5000,
      "cache_read_input_tokens": 2000
    }
  },
  "exceeds_200k_tokens": false,
  "rate_limits": {
    "five_hour": {
      "used_percentage": 23.5,
      "resets_at": 1738425600
    },
    "seven_day": {
      "used_percentage": 41.2,
      "resets_at": 1738857600
    }
  }
}
```

**Key discovery:** `cost.total_cost_usd` is provided natively by Claude Code — no need to manually calculate session cost from token counts. However, manual calculation is still useful for understanding cost breakdown by token type.

**Fields that may be absent:**
- `rate_limits` — only present for Claude.ai subscribers (Pro/Max), not API key users
- `current_usage` — `null` before the first API call in a session
- `used_percentage` / `remaining_percentage` — may be `null` early in session

### How `used_percentage` Is Calculated

Per the docs: `used_percentage = (input_tokens + cache_creation_input_tokens + cache_read_input_tokens) / context_window_size`. It does **not** include `output_tokens`.

---

## Context Window Fields

The statusline receives a `context_window` object with these fields:

### Per-Call (`current_usage`)

| Field | Description |
|-------|-------------|
| `input_tokens` | New input tokens not in cache |
| `cache_read_input_tokens` | Input tokens served from Anthropic's prompt cache (90% cheaper) |
| `cache_creation_input_tokens` | Input tokens being cached for the first time (25% premium) |
| `output_tokens` | Tokens Claude generated in its response |

**Actual total input for a single call** = `input_tokens` + `cache_read` + `cache_creation`

### Session Cumulative

| Field | Description |
|-------|-------------|
| `total_input_tokens` | Sum of **only** `input_tokens` (uncached) across all calls |
| `total_output_tokens` | Sum of `output_tokens` across all calls |
| `used_percentage` | Current context window fill: `(input + cache_read + cache_creation) / max_context_size` |

## Key Finding: `total_input_tokens` Behavior

**Status: Contradictory evidence — handle with caution.**

Two separate experiments produced conflicting results for what `total_input_tokens` includes:

### Experiment 1: Mid-session (suggests excludes cache)

In a mid-session observation, `total_input_tokens` appeared to accumulate **only** uncached `input_tokens`:

| Call | in | cr | cw | out | total_in | total_out |
|------|-----|--------|------|------|----------|-----------|
| 1 | 1 | 42,096 | 1,131 | 387 | 36,090 | 24,273 |
| 2 | 1 | 43,227 | 442 | 145 | 36,091 | 24,418 |
| 3 | 1 | 43,669 | 330 | 39 | 36,092 | 24,457 |

- `total_in` increases by exactly `in` each call (+1 each)
- Cache reads/writes had no effect on `total_in`

### Experiment 2: Fresh session (suggests includes cache)

In a fresh session, `total_input_tokens` was 340 while `current_usage.input_tokens` was only 3 (for a "hi" message). The 340 value can't be explained by uncached input alone — it would include the system prompt, tools, memory, etc. that were sent as cached input.

### Resolution

The official Claude Code docs describe `total_input_tokens` as *"Cumulative token counts across the session"* without specifying whether cache tokens are included or excluded. The behavior may depend on Claude Code version or internal implementation details.

**Practical recommendation:** Don't rely on `total_input_tokens` for cost calculation. Instead:
- Use `cost.total_cost_usd` (built-in, always accurate)
- Or accumulate cost per-turn using `current_usage` fields (see [Session Cost Tracking](#session-cost-tracking))

## API Pricing (per 1M tokens, USD)

### All Models

| Token Type | Opus 4.6 | Sonnet 4.6 | Haiku 4.5 |
|------------|----------|------------|-----------|
| Input (uncached) | $5.00 | $3.00 | $1.00 |
| Cache write (5 min TTL) | $6.25 | $3.75 | $1.25 |
| Cache write (1 hr TTL) | $10.00 | $6.00 | $2.00 |
| Cache read | $0.50 | $0.30 | $0.10 |
| Output | $25.00 | $15.00 | $5.00 |

**Which model should I use?** Opus 4.6 is the most capable (best for complex coding, architecture, debugging). Sonnet 4.6 is a strong balance of speed and intelligence — good for most everyday tasks. Haiku 4.5 is fastest and cheapest — suitable for simple tasks, but has a smaller context window (200K vs 1M) and less capability on complex reasoning. Switch models in Claude Code with `/model`.

### Batch API (50% discount)

The Batch API lets you submit large batches of requests (up to thousands) that Anthropic processes asynchronously within 24 hours. The 50% discount comes from Anthropic scheduling the work during off-peak capacity. Use it for bulk data processing, evaluations, or large-scale content generation — not for real-time/interactive use like Claude Code.

| Token Type | Opus 4.6 | Sonnet 4.6 | Haiku 4.5 |
|------------|----------|------------|-----------|
| Input | $2.50 | $1.50 | $0.50 |
| Output | $12.50 | $7.50 | $2.50 |

### Other Costs

- **Web Search**: $10 per 1,000 searches (plus standard token costs)
- **Fast Mode** (Opus 4.6 only): $30 input / $150 output per MTok (6x standard)
- **Data Residency** (US-only): 1.1x multiplier on all token categories

### What Gets Cached

All three cache fields are **input** tokens — output is never cached.

1. **First call**: static parts of input (system prompt, tool definitions, earlier turns) get cached → counted as `cache_creation`
2. **Subsequent calls**: those same tokens are served from cache → counted as `cache_read`
3. **New content** (latest message, new tool results) → counted as `input_tokens`

Cache entries expire after 5 minutes of inactivity (1 hour with extended caching).

## Where Do System Prompt Tokens Go?

The system prompt (~5.9k tokens in this project) is sent as input on every API call but doesn't change between calls. So:

- **First call** → system prompt tokens counted as `cache_creation_input_tokens` (cached for the first time)
- **Every subsequent call** → served from cache as `cache_read_input_tokens`
- **Never in `output_tokens`** — that's only what Claude generates
- **Rarely in `input_tokens`** — only if the cache expires (5 min inactivity)

When you see `cr=43,669`, that includes the system prompt (~5.9k), tool definitions (~7.9k), memory files, skills, and earlier conversation turns — everything that was already sent in a previous call.

The `/context` command breaks down usage by category (system prompt, tools, messages, etc.), but this per-category split is **not available** in the `context_window` JSON that hooks/statusline receive.

## Implication for Cost Tracking

If you want true total input consumption for cost estimation, you need to sum all three input fields per call yourself — `total_input_tokens` alone may significantly underreport actual usage (see [Key Finding](#key-finding-total_input_tokens-behavior)). Alternatively, use `cost.total_cost_usd` which Claude Code calculates for you.

---

## Session Cost Tracking

### Per-Turn Cost Formula

Using the status line values (`last: in=N cr=N cw=N out=N`):

```
turn_cost = (in  × $5.00 / 1,000,000)     // non-cached input (1.0x base)
          + (cr  × $0.50 / 1,000,000)     // cache read (0.1x base)
          + (cw  × $6.25 / 1,000,000)     // cache write, 5-min TTL (1.25x base)
          + (out × $25.00 / 1,000,000)    // output
```

For 1-hour TTL cache writes, replace $6.25 with $10.00.

### Session Cost Formula

Since `sess.in` and `sess.out` are cumulative but cache read/write are only available per-turn, you must accumulate cache values yourself:

```
session_cost = Σ turn_cost (for each turn)
```

Or equivalently, maintain running totals:

```
total_cr += last.cr   (after each turn)
total_cw += last.cw   (after each turn)

session_cost = (sess.in × $5.00 / 1M)
             + (total_cr × $0.50 / 1M)
             + (total_cw × $6.25 / 1M)
             + (sess.out × $25.00 / 1M)
```

**Important:** Due to the ambiguity around what `sess.in` includes (see [Key Finding](#key-finding-total_input_tokens-behavior)), this second approach may double-count cache tokens. The per-turn summation approach is more reliable.

### Worked Example

Status line: `last: in=3 cr=19106 cw=332 out=472 | sess: in=349 out=1637`

Assuming this is the only turn with meaningful cache activity:

```
cost ≈ (349 × $5.00/1M) + (19,106 × $0.50/1M) + (332 × $6.25/1M) + (1,637 × $25.00/1M)
     = $0.001745 + $0.009553 + $0.002075 + $0.040925
     = ~$0.054 (~5.4 cents)
```

Output tokens dominate cost despite being fewer in count, because Opus 4.6 output ($25/MTok) is 5x the input price ($5/MTok).

### Recommended Approach: Per-Turn Accumulation

```javascript
const RATES = { in: 5, cr: 0.5, cw: 6.25, out: 25 }; // per 1M tokens, Opus 4.6

function turnCost({ in: inp, cr, cw, out }) {
  return (inp * RATES.in + cr * RATES.cr + cw * RATES.cw + out * RATES.out) / 1_000_000;
}

// After each turn:
sessionCost += turnCost(lastTurnValues);
```

This avoids any ambiguity about what `sess.in` includes — just sum each turn's cost independently.

---

## Cache Reads Are Billed Every Turn

A common misconception: "if the same cache is reused across turns, I only pay once." **Wrong.** Cache read tokens are billed on **every single API call** that reads from cache.

The Claude API is **stateless** — there is no persistent conversation on Anthropic's servers. Every turn, the client (Claude Code, claude.ai, your app) sends the **entire context** (system prompt, tool definitions, memory, full conversation history) as a fresh HTTP request.

Without caching, all those tokens would be billed at the full input rate every turn. With caching, they're billed at 0.1x — but **still billed**.

### Example: 10 turns with ~31k cached tokens (Opus 4.6)

```
Without cache: 10 × 31,703 × $5.00/1M  = $1.585
With cache:    10 × 31,703 × $0.50/1M  = $0.159
Savings: ~90%, but not free
```

As conversations grow (more history = more tokens resent each turn), the `cr` value increases every turn, meaning each subsequent turn costs more than the last. This is why long conversations get expensive.

### All Claude APIs Are Stateless

This applies to every Claude integration — the API, claude.ai, Claude Code, Bedrock, Vertex AI. The client always sends the full conversation. There are no exceptions.

---

## Extended Thinking & Tool Use Tokens

Two additional token sources that affect cost but aren't immediately obvious from the status line.

### Extended Thinking Tokens

Claude Opus 4.6 and Sonnet 4.6 support **extended thinking** — an internal chain-of-thought reasoning process that happens before the visible response. When enabled:

- **Thinking tokens are billed as output tokens** at the same rate ($25/MTok for Opus 4.6)
- You're charged for the **full thinking tokens generated**, not just the summary visible in the response
- The billed output token count **will not match** the visible response length — it includes thinking tokens you can't see
- Thinking tokens from previous turns are **automatically stripped** from context and not re-sent (they don't inflate your cache reads)

In Claude Code, extended thinking is used automatically when the model determines complex reasoning is needed. This means `out` in your status line may be higher than expected — the "invisible" thinking tokens are part of that count.

**Ref:** [platform.claude.com/docs/en/build-with-claude/extended-thinking](https://platform.claude.com/docs/en/build-with-claude/extended-thinking)

### Tool Use Token Overhead

Claude Code uses many tools (Read, Write, Bash, Grep, Glob, Edit, etc.). Each tool adds token overhead:

- **Tool system prompt**: 346 tokens added automatically when any tools are present (for `auto`/`none` tool choice)
- **Tool definitions**: Each tool's name, description, and parameter schema consume input tokens. In Claude Code, all tool definitions together are ~7.9K tokens — sent on every call (but cached after the first)
- **Tool calls and results**: When Claude calls a tool, the tool call (output tokens) and the result you send back (input tokens) are both billed

For a turn where Claude reads 3 files and runs a bash command, the token flow might look like:

```
Output: thinking + text response + 4 tool_use blocks     → billed as output
Input:  4 tool_result blocks (file contents, bash output) → billed as input (next turn)
```

This is why tool-heavy turns (research, debugging) cost more than simple Q&A turns.

**Ref:** [platform.claude.com/docs/en/about-claude/pricing#tool-use-pricing](https://platform.claude.com/docs/en/about-claude/pricing#tool-use-pricing)

### Rate Limits (Subscription Users)

The status line JSON includes a `rate_limits` object that's only present for Claude.ai subscribers (Pro/Max), **not** API key users:

```json
"rate_limits": {
  "five_hour": {
    "used_percentage": 23.5,
    "resets_at": 1738425600
  },
  "seven_day": {
    "used_percentage": 41.2,
    "resets_at": 1738857600
  }
}
```

- **`five_hour`**: Rolling 5-hour usage window. When `used_percentage` hits 100%, you're throttled to a smaller model or asked to wait.
- **`seven_day`**: Rolling 7-day usage window. A longer-term cap.
- **`resets_at`**: Unix epoch seconds when the window resets.

For subscription users, these limits are arguably **more important than cost tracking** — they determine when you can no longer use the model you want. You can display them in your status line:

```bash
FIVE_H=$(echo "$input" | jq -r '.rate_limits.five_hour.used_percentage // empty')
WEEK=$(echo "$input" | jq -r '.rate_limits.seven_day.used_percentage // empty')
```

**Note:** This field may be absent entirely before the first API response or if using an API key. Always use `// empty` fallbacks in jq.

---

## Subscription Plans vs. API Pricing

Token tracking and cost formulas above apply to **API pricing** (pay-per-token). Subscription plans work differently.

### API Pricing (pay-per-token)

- Billed for every input, cache read, cache write, and output token on every call
- Cost scales with conversation length and number of turns
- Use the per-turn cost formula above to track spend

### Subscription Plans (flat monthly fee)

| Plan | Price | Billing model |
|------|-------|---------------|
| Free | $0/mo | Rate-limited messages |
| Pro | $20/mo | Flat fee, usage limits |
| Team | $25/mo per seat | Flat fee, usage limits |
| Max | $100–200/mo | Flat fee, higher limits |
| Enterprise | Custom | Custom pricing |

- **No per-token billing** — you pay the flat monthly fee regardless of token consumption
- Usage is governed by **rate limits** (messages per time window), not token costs
- When you hit the limit, you get throttled to a smaller model or asked to wait — no extra charges
- Anthropic absorbs the per-token cost within the subscription fee

### Under the Hood: Still Stateless

Even on subscription plans, the API is still stateless. The full conversation is re-sent every turn, prompt caching still happens server-side. The difference is **who pays per-token**: on API pricing, you do; on subscriptions, Anthropic absorbs it.

### Claude Code on Subscriptions vs. API

Claude Code can use **either** a subscription (Pro/Max) or an API key:

- **Subscription**: draws from your plan's usage allowance — no per-token charges, but subject to rate limits
- **API key**: billed per-token using the rates in the pricing tables above

### When Token Tracking Matters

| Metric | API pricing | Subscription |
|--------|-------------|--------------|
| `in`, `cr`, `cw`, `out` | Track these for cost | Informational only |
| `sess.in`, `sess.out` | Cost accumulation | Informational only |
| `used_percentage` | Context window limit | **Still important** — context window limits apply regardless of billing model |

On subscriptions, the status line token info is still useful for understanding **context window usage** (how close you are to the 200k/1M limit), but not for billing.

---

## Practical Tips: Controlling Costs

### What Does a Typical Session Cost?

Real-world cost ranges for Claude Opus 4.6 on API pricing:

| Session Type | Turns | Approximate Cost |
|-------------|-------|-----------------|
| Quick question (1–3 turns) | 1–3 | $0.02–$0.10 |
| Bug fix / small feature | 10–20 | $0.30–$1.50 |
| Large feature with research | 30–50 | $1.00–$5.00 |
| Extended session (approaching context limit) | 50+ | $5.00–$15.00+ |

Output tokens dominate cost — Opus 4.6 output ($25/MTok) is 5x the input price ($5/MTok). Long responses and tool-heavy turns (where Claude calls Read, Grep, Bash, etc.) generate more output tokens.

### How to Keep Costs Down

1. **Start new sessions instead of extending long ones** — As conversation history grows, cache read tokens increase every turn. A fresh session resets this.
2. **Use Sonnet or Haiku for simpler tasks** — Sonnet 4.6 is 40% cheaper ($3/$15 vs $5/$25), Haiku 4.5 is 80% cheaper ($1/$5). Switch with `/model`.
3. **Avoid dumping large files into context unnecessarily** — Every token you paste in is resent on every subsequent turn (as cache reads).
4. **Be specific in your prompts** — Vague prompts lead to more tool calls and larger responses, which means more output tokens.
5. **Use `cost.total_cost_usd` in your status line** — Seeing the running cost helps you make informed decisions about when to start fresh.

### What Happens When the Context Window Fills Up?

When `used_percentage` approaches 100%, Claude Code automatically **compresses** (summarizes) older messages in the conversation. This is called **compaction**.

- **What gets compressed**: Earlier conversation turns are summarized into shorter representations
- **What's preserved**: Recent turns, system prompt, and tool definitions stay intact
- **The tradeoff**: Compression loses detail from earlier parts of the conversation — Claude may "forget" specifics from early in the session
- **How to monitor**: Watch `used_percentage` in your status line. Above ~80%, consider starting a fresh session if earlier context is important

Compaction happens automatically — you don't need to do anything. But being aware of it helps you decide when it's better to start a new conversation vs. continuing a long one.

**Ref:** [platform.claude.com/docs/en/build-with-claude/compaction](https://platform.claude.com/docs/en/build-with-claude/compaction)

---

## How to Set Up the Statusline

**Official docs:** [code.claude.com/docs/en/statusline](https://code.claude.com/docs/en/statusline)

The status line is a customizable bar at the bottom of Claude Code that runs any shell script you configure. It receives JSON session data on stdin and displays whatever your script prints.

### Quick Setup

1. **Create a script** at `~/.claude/statusline-command.sh` (or any path)
2. **Make it executable**: `chmod +x ~/.claude/statusline-command.sh`
3. **Register in settings.json** (`~/.claude/settings.json` for global, `.claude/settings.json` for project):

```json
{
  "statusLine": {
    "type": "command",
    "command": "~/.claude/statusline-command.sh"
  }
}
```

Alternatively, use `/statusline` in Claude Code to describe what you want in natural language — it generates and registers the script automatically.

### When It Updates

The script runs after each new assistant message, when permission mode changes, or when vim mode toggles. Updates are debounced at 300ms. If a new update triggers while the script is still running, the in-flight execution is cancelled.

### What Your Script Can Output

- **Multiple lines**: each `echo` produces a separate row
- **Colors**: ANSI escape codes (256-color supported, e.g. `\033[38;5;117m`)
- **Links**: OSC 8 escape sequences for clickable links (terminal-dependent)

The status line runs locally and does **not** consume API tokens.

### Why Track These Values?

Monitoring your statusline metrics isn't just about curiosity — it directly impacts how effectively you use Claude Code:

1. **Context window (`ctx`)** — When this approaches 100%, Claude Code compresses older messages, losing detail from earlier turns. Watching it lets you decide when to start a fresh session before important context gets lost.

2. **Rate limits (`5h`, `7d`)** — For subscription users (Pro/Max), these are your most critical metrics. They determine when you'll be throttled to a smaller model or blocked entirely. Seeing the percentage and reset countdown lets you pace your usage — e.g., save complex Opus tasks for when you have headroom, or switch to Sonnet/Haiku for simpler work to preserve your allowance.

3. **Cost** — For API key users, this is your billing meter. Even for subscription users, understanding cost helps you appreciate which actions are "expensive" (tool-heavy research turns, long responses) vs. cheap (short Q&A), informing how you structure prompts.

4. **Per-prompt tokens (`in`, `cr`, `cw`, `out`)** — These reveal what's actually happening under the hood:
   - High `cr` (cache read) is normal and means caching is working — you're paying 0.1x instead of full price for resent context.
   - High `cw` (cache write) means new content is being cached — expected on first turns or after cache expiry (5 min inactivity).
   - High `in` (uncached input) suggests new content that wasn't previously sent — large file reads, new tool results, etc.
   - High `out` means Claude generated a lot — long responses, extended thinking, or multiple tool calls.
   - Watching these per-prompt (not accumulated) helps you understand the cost of each individual interaction and adjust your prompting style accordingly.

5. **Reset countdowns** — Knowing exactly when your rate limit window resets lets you plan. If 5h resets in 20 minutes, you might wait rather than switching models. If 7d is at 90% with 5 days left, you know to be conservative.

### Example: Cost-Tracking Status Line With Pastel Colors (Current Version)

This is the current setup. It shows model, context %, rate limit usage with reset countdowns, built-in cost, and last-prompt token breakdown.

**Output:** `Opus 4.6 | ctx: 42% | 5h: 15% (3h22m) | 7d: 3% (4d12h) | cost: 12.5¢ | in:85.2K cr:80.1K cw:5.1K out:1.2K`

**Color scheme:** Pastel blue (model), pastel green (ctx %), pastel yellow (rate limits), pastel pink (cost), pastel purple (token labels), pastel orange (token values).

**Key features:**
- **Rate limit tracking** — shows both 5-hour and 7-day usage percentages with countdown to reset
- **Last-prompt tokens** — `in`, `cr`, `cw`, `out` show the most recent API call's token breakdown (not accumulated), so you can see the cost profile of each individual interaction
- **Built-in cost** — uses Claude Code's native `cost.total_cost_usd` for accurate session cost

```bash
#!/usr/bin/env bash
# Claude Code status line — model, ctx, rate limits, cost, last-prompt tokens

input=$(cat)

model=$(echo "$input" | jq -r '.model.display_name // ""')
used_pct=$(echo "$input" | jq -r '.context_window.used_percentage // empty')

# Rate limits
rl_5h=$(echo "$input" | jq -r '.rate_limits.five_hour.used_percentage // empty')
rl_5h_resets=$(echo "$input" | jq -r '.rate_limits.five_hour.resets_at // empty')
rl_7d=$(echo "$input" | jq -r '.rate_limits.seven_day.used_percentage // empty')
rl_7d_resets=$(echo "$input" | jq -r '.rate_limits.seven_day.resets_at // empty')

# --- Helper: format reset time as countdown (e.g. "2h13m") ---
fmt_reset() {
    local resets_at=$1
    if [ -z "$resets_at" ]; then return; fi
    local now=$(date +%s)
    local diff=$(( resets_at - now ))
    if [ "$diff" -le 0 ]; then echo "now"; return; fi
    local hours=$(( diff / 3600 ))
    local mins=$(( (diff % 3600) / 60 ))
    if [ "$hours" -gt 0 ]; then
        echo "${hours}h${mins}m"
    else
        echo "${mins}m"
    fi
}

# Built-in cost
builtin_cost=$(echo "$input" | jq -r '.cost.total_cost_usd // empty')

# Last prompt token counts
last_in=$(echo "$input" | jq -r '.context_window.current_usage.input_tokens // empty')
last_out=$(echo "$input" | jq -r '.context_window.current_usage.output_tokens // empty')
last_cw=$(echo "$input" | jq -r '.context_window.current_usage.cache_creation_input_tokens // empty')
last_cr=$(echo "$input" | jq -r '.context_window.current_usage.cache_read_input_tokens // empty')

# --- Helper: format token count as human-readable (122175 → 122.1K) ---
fmt_tokens() {
    local n=${1:-0}
    if [ "$n" -ge 1000000 ] 2>/dev/null; then
        echo "$(echo "scale=1; $n / 1000000" | bc)M"
    elif [ "$n" -ge 1000 ] 2>/dev/null; then
        echo "$(echo "scale=1; $n / 1000" | bc)K"
    else
        echo "$n"
    fi
}

# Format cost
cost_display=""
if [ -n "$builtin_cost" ] && [ "$builtin_cost" != "0" ]; then
    is_under_dollar=$(echo "$builtin_cost < 1" | bc)
    if [ "$is_under_dollar" -eq 1 ]; then
        cents=$(echo "$builtin_cost * 100" | bc)
        cost_display="$(printf '%.1f' "$cents")¢"
    else
        cost_display="\$$(printf '%.2f' "$builtin_cost")"
    fi
fi

# --- Pastel colors (256-color) ---
PASTEL_BLUE="\033[38;5;117m"
PASTEL_GREEN="\033[38;5;150m"
PASTEL_PINK="\033[38;5;218m"
PASTEL_PURPLE="\033[38;5;183m"
PASTEL_ORANGE="\033[38;5;216m"
PASTEL_YELLOW="\033[38;5;229m"
DIM="\033[2m"
BOLD="\033[1m"
RESET="\033[0m"

# --- Build output ---
parts=""

# Model (pastel blue)
parts="${PASTEL_BLUE}${BOLD}${model}${RESET}"

# Context % (pastel green)
if [ -n "$used_pct" ]; then
    parts="${parts} ${DIM}|${RESET} ${PASTEL_GREEN}ctx: ${used_pct}%${RESET}"
fi

# Rate limit 5h (pastel yellow)
if [ -n "$rl_5h" ]; then
    rl_5h_str="5h: ${rl_5h}%"
    reset_5h=$(fmt_reset "$rl_5h_resets")
    [ -n "$reset_5h" ] && rl_5h_str="${rl_5h_str} (${reset_5h})"
    parts="${parts} ${DIM}|${RESET} ${PASTEL_YELLOW}${rl_5h_str}${RESET}"
fi

# Rate limit 7d (pastel yellow)
if [ -n "$rl_7d" ]; then
    rl_7d_str="7d: ${rl_7d}%"
    reset_7d=$(fmt_reset "$rl_7d_resets")
    [ -n "$reset_7d" ] && rl_7d_str="${rl_7d_str} (${reset_7d})"
    parts="${parts} ${DIM}|${RESET} ${PASTEL_YELLOW}${rl_7d_str}${RESET}"
fi

# Cost (pastel pink)
if [ -n "$cost_display" ]; then
    parts="${parts} ${DIM}|${RESET} ${PASTEL_PINK}cost: ${cost_display}${RESET}"
fi

# Last prompt token breakdown (pastel purple labels, pastel orange values)
if [ -n "$last_in" ] && [ -n "$last_out" ]; then
    parts="${parts} ${DIM}|${RESET}"
    parts="${parts} ${PASTEL_PURPLE}in:${RESET}${PASTEL_ORANGE}$(fmt_tokens "$last_in")${RESET}"
    parts="${parts} ${PASTEL_PURPLE}cr:${RESET}${PASTEL_ORANGE}$(fmt_tokens "${last_cr:-0}")${RESET}"
    parts="${parts} ${PASTEL_PURPLE}cw:${RESET}${PASTEL_ORANGE}$(fmt_tokens "${last_cw:-0}")${RESET}"
    parts="${parts} ${PASTEL_PURPLE}out:${RESET}${PASTEL_ORANGE}$(fmt_tokens "$last_out")${RESET}"
fi

echo -e "$parts"
```

**Note on token display:** Unlike the previous version which accumulated `cr` and `cw` across the session, this version shows **last-prompt-only** values. This makes it easier to understand the cost profile of each individual turn. For session-wide cost, use the `cost:` display which comes from Claude Code's built-in `cost.total_cost_usd`.

**Note on rate limits:** The `rate_limits` object is only present for Claude.ai subscribers (Pro/Max). API key users won't see the `5h:` and `7d:` fields. The reset countdown converts the Unix epoch `resets_at` timestamp into a human-readable format (e.g., `3h22m`, `45m`, or `now` if already past).

### Simpler Alternative: Using Built-In Cost

If you don't need per-token-type breakdown, Claude Code already provides `cost.total_cost_usd` in the JSON payload. A minimal cost-tracking status line:

```bash
#!/usr/bin/env bash
input=$(cat)
MODEL=$(echo "$input" | jq -r '.model.display_name')
PCT=$(echo "$input" | jq -r '.context_window.used_percentage // 0' | cut -d. -f1)
COST=$(echo "$input" | jq -r '.cost.total_cost_usd // 0')
COST_FMT=$(printf '$%.2f' "$COST")
echo "[$MODEL] ctx: ${PCT}% | ${COST_FMT}"
```

### Troubleshooting

- **Status line not appearing**: check `chmod +x`, check script outputs to stdout (not stderr), run `claude --debug`
- **Shows `--` or empty**: fields are `null` before first API response — use `// 0` fallbacks in jq
- **ANSI escape issues**: use `echo -e` instead of `printf` for color codes; use `printf '%b'` for OSC 8 links
- **`disableAllHooks: true`** in settings also disables the status line
