# Skill Library

Documentation of all skills used in this project's scope.

---

## How Skills Work in Context

### Can You Verify That a Specific Skill Was Used?

**No.** There is no built-in mechanism to confirm that Claude followed a skill's instructions during execution. Skills are **advisory instructions, not enforceable contracts.** The skill system has no audit trail for "this skill was active and followed during this action."

### What the Skill Tool Actually Does

The `Skill` tool is a **loading** mechanism, not an **enforcement** mechanism. When invoked, it reads the skill's SKILL.md content and places it into the conversation context. That is all it confirms — that Claude *read* the skill, not that Claude *followed* it.

You can use a `PreToolUse` hook on the `Skill` tool to detect when a skill is loaded, but this only tells you the skill was read.

### What Happens When a Skill Is Cached

Once a skill has been loaded via the Skill tool, its full instructions remain in the conversation history. On subsequent turns, Claude already has the skill text in context and does not need to call the Skill tool again. Since no tool call occurs, **no hook fires and no event is observable.** Claude simply follows (or doesn't follow) the cached instructions silently.

### What Is in Context During a Single API Call

| Level | What | When Present |
|-------|------|-------------|
| 0 | CLAUDE.md trigger rules | Always — every call |
| 1 | All skill names + descriptions (~100 words each, from YAML frontmatter) | Always — every call |
| 2 | Full SKILL.md body of loaded skills | Only if the Skill tool was invoked earlier in the session |
| 3 | Bundled resources (scripts/, references/, assets/) | Only if explicitly read by Claude during execution |

Skills that were never invoked are visible only as name + description (Level 1). Their full instructions (Level 2) and bundled resources (Level 3) are not in context.

### Verifying Compliance Through Outcomes

Since skill usage cannot be observed directly, the only way to verify compliance is by checking **outcomes** — what actions were taken and in what order:

- Did a failing test get written before the fix? (TDD compliance)
- Did Phase 1 investigation happen before any Edit calls? (systematic-debugging compliance)
- Were specific files created in the expected order?

This can be partially automated using `PostToolUse` hooks on `Edit`, `Write`, and `Bash` to check action ordering, but it is inherently indirect.

---

## 1. Skill Creator (`skill-creator`)

**Location:** `.claude/skills/skill-creator/`

**Purpose:** A meta-skill for creating new skills, improving existing skills, and measuring skill performance through a structured evaluation loop.

**When to use:** When you need to create a skill from scratch, update or optimize an existing skill, run evaluations to test a skill, benchmark skill performance with variance analysis, or optimize a skill's description for better triggering accuracy.

---

### How It Works

The skill-creator follows an iterative draft-test-evaluate-improve loop. The core idea is that skills are instructions that guide Claude's behavior for specific tasks, and this skill provides the methodology and tooling to develop them rigorously rather than by guesswork.

#### High-Level Workflow

```
1. Capture Intent     --> Understand what the skill should do and when it triggers
2. Interview/Research --> Ask about edge cases, formats, success criteria
3. Write SKILL.md     --> Draft the skill with frontmatter and instructions
4. Run Test Cases     --> Spawn subagents with and without the skill
5. Evaluate Results   --> Grade outputs, aggregate benchmarks, review in browser
6. Improve            --> Rewrite skill based on feedback, repeat from step 4
7. Optimize Trigger   --> Fine-tune the description so Claude invokes it correctly
8. Package            --> Bundle into a distributable .skill file
```

Each iteration creates a new directory (`iteration-1/`, `iteration-2/`, etc.) so results are tracked over time.

---

### Skill Anatomy

Every skill follows this structure:

```
skill-name/
+-- SKILL.md            # Required: YAML frontmatter (name, description) + markdown body
+-- scripts/            # Optional: executable code for deterministic/repetitive tasks
+-- references/         # Optional: docs loaded into context as needed
+-- assets/             # Optional: templates, icons, fonts used in output
```

**Progressive Disclosure (3 levels):**

| Level | What | Size Guidance |
|-------|------|---------------|
| Metadata | name + description in frontmatter | ~100 words, always in context |
| SKILL.md body | Full instructions | <500 lines, loaded when skill triggers |
| Bundled resources | Scripts, references, assets | Unlimited, loaded on demand |

**SKILL.md Frontmatter Fields:**
- `name` (required) -- kebab-case identifier, max 64 chars
- `description` (required) -- trigger text Claude sees, max 1024 chars, no angle brackets
- `license` (optional)
- `allowed-tools` (optional)
- `metadata` (optional)
- `compatibility` (optional) -- max 500 chars

---

### Directory Structure During Evaluation

```
<skill-name>-workspace/
+-- iteration-1/
|   +-- eval-0-descriptive-name/
|   |   +-- with_skill/
|   |   |   +-- outputs/          # Files produced by the skill run
|   |   |   +-- timing.json       # Token count and duration from subagent
|   |   +-- without_skill/        # Baseline run (no skill) OR old_skill/ (if improving)
|   |   |   +-- outputs/
|   |   |   +-- timing.json
|   |   +-- eval_metadata.json    # Prompt, assertions, eval ID
|   |   +-- grading.json          # Pass/fail results from grader agent
|   +-- benchmark.json            # Aggregated stats across all runs
|   +-- benchmark.md              # Human-readable summary table
|   +-- feedback.json             # User's qualitative feedback from browser viewer
+-- iteration-2/
|   +-- ...
+-- skill-snapshot/               # Copy of original skill (when improving existing)
```

---

### Components: Scripts

All scripts live in `.claude/skills/skill-creator/scripts/` and are invoked via `python -m scripts.<name>`.

#### `run_eval.py` -- Trigger Evaluation Runner

**When used:** During description optimization (Step 7) to test whether a skill's description causes Claude to trigger correctly for a set of queries.

**What it does:**
- Creates a temporary command file in `.claude/commands/` so the skill appears in Claude's available skills list
- Runs `claude -p` with each test query, monitoring the stream output to detect if Claude invokes the skill
- Supports parallel execution via `ProcessPoolExecutor` (default 10 workers)
- Runs each query multiple times (default 3) to get a reliable trigger rate
- Returns JSON with per-query trigger rates and pass/fail based on threshold (default 50%)

**Key flags:** `--eval-set`, `--skill-path`, `--num-workers`, `--timeout`, `--runs-per-query`, `--model`

#### `improve_description.py` -- Description Improver

**When used:** During description optimization, after `run_eval.py` identifies failures.

**What it does:**
- Takes eval results showing which queries failed to trigger (or falsely triggered)
- Calls the Claude API with extended thinking (`budget_tokens=10000`) to propose a new description
- Provides the full history of previous attempts so the model avoids repeating failed approaches
- If the new description exceeds 1024 characters, automatically asks the model to shorten it
- Logs full transcripts (prompt, thinking, response) to a log directory for debugging

**Key flags:** `--eval-results`, `--skill-path`, `--history`, `--model`

#### `run_loop.py` -- Full Optimization Loop

**When used:** Orchestrates the entire description optimization cycle (Step 7). This is the main entry point.

**What it does:**
- Splits the eval set into 60% train / 40% test (stratified by should_trigger) to prevent overfitting
- Runs `run_eval` on all queries, then calls `improve_description` on train failures
- Iterates up to N times (default 5), stopping early if all train queries pass
- Selects the best description by TEST score (not train) to avoid overfitting
- Opens a live HTML report in the browser that auto-refreshes every 5 seconds
- Returns JSON with `best_description`, scores, and full iteration history

**Key flags:** `--eval-set`, `--skill-path`, `--max-iterations`, `--model`, `--holdout`, `--verbose`, `--report`

#### `aggregate_benchmark.py` -- Benchmark Aggregator

**When used:** After all test case runs complete (Step 5) to produce summary statistics.

**What it does:**
- Reads `grading.json` files from all run directories within an iteration
- Calculates mean, standard deviation, min, max for pass rate, time, and tokens per configuration
- Computes delta between with-skill and without-skill (or old-skill vs new-skill)
- Outputs `benchmark.json` (machine-readable) and `benchmark.md` (human-readable table)
- Supports two directory layouts: workspace layout (from skill-creator) and legacy layout

**Usage:** `python -m scripts.aggregate_benchmark <workspace>/iteration-N --skill-name <name>`

#### `package_skill.py` -- Skill Packager

**When used:** At the end of development (Step 8) to create a distributable file.

**What it does:**
- Validates the skill using `quick_validate.py` first
- Creates a `.skill` file (ZIP format with `.skill` extension)
- Excludes `__pycache__`, `node_modules`, `.DS_Store`, `*.pyc`, and the `evals/` directory
- The resulting file can be shared and installed by other users

**Usage:** `python -m scripts.package_skill <path/to/skill-folder> [output-directory]`

#### `quick_validate.py` -- Skill Validator

**When used:** Before packaging, and can be run standalone to check a skill is well-formed.

**What it does:**
- Checks SKILL.md exists and has valid YAML frontmatter
- Validates required fields (`name`, `description`) are present
- Enforces naming conventions: kebab-case, max 64 chars, no leading/trailing/consecutive hyphens
- Enforces description constraints: no angle brackets, max 1024 chars
- Checks for unexpected frontmatter keys (only `name`, `description`, `license`, `allowed-tools`, `metadata`, `compatibility` allowed)

**Usage:** `python -m scripts.quick_validate <skill_directory>`

#### `generate_report.py` -- HTML Report Generator

**When used:** By `run_loop.py` to create visual reports of description optimization progress.

**What it does:**
- Takes JSON output from `run_loop.py` and generates a styled HTML page
- Shows each iteration as a table row with the description and per-query pass/fail icons
- Distinguishes train vs test queries with different column colors
- Highlights the best-performing iteration
- Supports auto-refresh mode (for live updates during optimization)

**Usage:** `python -m scripts.generate_report <input.json> [-o output.html]`

#### `utils.py` -- Shared Utilities

**What it provides:**
- `parse_skill_md(skill_path)` -- Parses a SKILL.md file, extracts name, description, and full content from YAML frontmatter. Handles multiline YAML indicators (`>`, `|`, `>-`, `|-`).

---

### Components: Agents

Agent instructions live in `.claude/skills/skill-creator/agents/`. They are read by subagents when spawned for specific evaluation tasks.

#### `grader.md` -- Grader Agent

**When used:** After test case runs complete, to evaluate whether each assertion passed or failed.

**What it does:**
- Reads the execution transcript and output files from a run
- Evaluates each assertion with a PASS/FAIL verdict and cited evidence
- Goes beyond predefined assertions: extracts and verifies implicit claims (factual, process, quality)
- Reads `user_notes.md` if present for executor-flagged issues
- Critiques the evals themselves -- flags assertions that are too weak (trivially satisfied) or missing important checks
- Outputs `grading.json` with expectations, summary stats, claims, and eval feedback

**Key principle:** PASS requires clear evidence of genuine task completion, not just surface compliance. The burden of proof is on the assertion.

**Output format:** `grading.json` with fields: `expectations[]` (text, passed, evidence), `summary` (pass_rate), `execution_metrics`, `timing`, `claims[]`, `user_notes_summary`, `eval_feedback`

#### `comparator.md` -- Blind Comparator Agent

**When used:** For rigorous A/B comparison between two skill versions (advanced, optional).

**What it does:**
- Receives two outputs labeled A and B without knowing which skill produced which
- Generates a rubric with Content criteria (correctness, completeness, accuracy) and Structure criteria (organization, formatting, usability)
- Scores each output 1-5 on each criterion, then combines to a 1-10 overall score
- Checks assertions against both outputs if provided
- Declares a winner (A, B, or TIE) with detailed reasoning

**Key principle:** Stays blind to prevent bias. Judges purely on output quality. Ties are rare -- one output is usually better.

**Output format:** `comparison.json` with fields: `winner`, `reasoning`, `rubric`, `output_quality`, `expectation_results`

#### `analyzer.md` -- Post-hoc Analyzer Agent

**Has two roles:**

**Role 1 -- Post-comparison Analysis:** After blind comparison, "unblinds" results by reading both skills and transcripts. Identifies what made the winner better, what held the loser back, and generates prioritized improvement suggestions (high/medium/low) categorized by type (instructions, tools, examples, error_handling, structure, references).

**Role 2 -- Benchmark Analysis:** Reviews aggregate benchmark data to surface patterns hidden by summary statistics. Looks for: assertions that always pass regardless of skill, assertions that always fail, high-variance evals, time/token tradeoffs, and surprising cross-eval patterns. Outputs freeform notes as a JSON array.

**Output format:** `analysis.json` (for comparison) or notes JSON array (for benchmark)

---

### Components: Eval Viewer

Located in `.claude/skills/skill-creator/eval-viewer/`.

#### `generate_review.py` -- Browser-Based Output Reviewer

**When used:** After test case runs and grading complete (Step 5), to present results to the user for qualitative review.

**What it does:**
- Scans the workspace directory recursively for run directories (those containing `outputs/`)
- Embeds all output files directly into a self-contained HTML page (text inline, images as base64, PDFs embedded, binary as download links)
- Serves the page via a built-in HTTP server (default port 3117) that regenerates HTML on each page refresh
- Supports `--static <path>` mode for headless environments (writes standalone HTML file)
- Loads previous iteration's feedback and outputs for side-by-side comparison (`--previous-workspace`)
- Integrates benchmark data into a separate tab (`--benchmark`)
- Handles feedback: the browser viewer auto-saves user comments, which are posted back to the server and saved as `feedback.json`

**The user sees two tabs:**
- **Outputs tab:** Navigate test cases with prev/next buttons or arrow keys. Each shows the prompt, output files rendered inline, previous iteration's output (collapsed), grading results (collapsed), and a feedback textbox.
- **Benchmark tab:** Statistical comparison table with pass rates, timing, and token usage per configuration, plus analyst observations.

**Usage:** `python generate_review.py <workspace-path> [--port PORT] [--skill-name NAME] [--benchmark path] [--static path]`

#### `viewer.html` -- HTML Template

The template that `generate_review.py` populates with embedded data. A self-contained single-page app with tabbed navigation, output rendering, and feedback collection. Uses Poppins and Lora fonts.

---

### Components: Assets

Located in `.claude/skills/skill-creator/assets/`.

#### `eval_review.html` -- Trigger Eval Query Editor

**When used:** During description optimization (Step 7, sub-step 2) to let the user review and edit the set of 20 trigger evaluation queries.

**What it does:**
- Provides an interactive HTML table where the user can edit query text, toggle should_trigger on/off, add new queries, or delete existing ones
- Has placeholders `__EVAL_DATA_PLACEHOLDER__`, `__SKILL_NAME_PLACEHOLDER__`, and `__SKILL_DESCRIPTION_PLACEHOLDER__` that are replaced before serving
- "Export Eval Set" button downloads the final query set as `eval_set.json` to `~/Downloads/`

---

### Components: References

Located in `.claude/skills/skill-creator/references/`.

#### `schemas.md` -- JSON Schema Definitions

**When used:** Whenever generating or consuming JSON files to ensure field names and structures match what other components expect.

**Defines schemas for:**
- `evals.json` -- test case definitions (id, prompt, expected_output, files, expectations)
- `history.json` -- version progression tracking in improve mode
- `grading.json` -- grader agent output
- `metrics.json` -- executor agent output (tool call counts, file lists)
- `timing.json` -- wall clock timing from subagent notifications
- `benchmark.json` -- full benchmark with metadata, runs, run_summary, notes
- `comparison.json` -- blind comparator output
- `analysis.json` -- post-hoc analyzer output

**Critical note:** The eval viewer reads field names exactly. Using wrong field names (e.g., `config` instead of `configuration`, or `name` instead of `text` in grading expectations) causes the viewer to show empty values.

---

### Writing Principles

The skill-creator enforces these principles when writing skills:

- **Explain the why** -- LLMs respond better to reasoning than rigid MUST/NEVER directives. Frame instructions with motivation.
- **Keep it lean** -- Remove instructions that aren't pulling their weight. Read transcripts to spot unproductive steps.
- **Generalize from feedback** -- Skills run across many prompts. Don't overfit to the 2-3 test examples.
- **Bundle repeated work** -- If all test runs independently write similar helper scripts, add that script to the skill's `scripts/` directory.
- **Pushy descriptions** -- Descriptions should list specific trigger contexts to combat Claude's tendency to under-trigger skills.
- **Progressive disclosure** -- Keep SKILL.md under 500 lines. Use references/ for large docs with clear pointers about when to read them.

---

### Environment Adaptations

| Environment | Subagents | Browser Viewer | Description Optimization | Packaging |
|-------------|-----------|----------------|--------------------------|-----------|
| **Claude Code** (default) | Yes, parallel | Full server mode | Full (`run_loop.py` via `claude -p`) | Yes |
| **Cowork** | Yes (may need serial if timeouts) | `--static` mode only | Full | Yes |
| **Claude.ai** | No | Skip (present inline) | Skip (requires `claude -p`) | Yes |

---

## 2. Systematic Debugging (`systematic-debugging`)

**Location:** `.claude/skills/systematic-debugging/`

**Purpose:** Enforces a disciplined, root-cause-first debugging methodology. Prevents guess-and-check thrashing by requiring structured investigation before any fix is attempted.

**When to use:** Any time a bug, test failure, unexpected behavior, performance problem, build failure, or integration issue needs investigation — BEFORE proposing or writing any fix. Especially critical under time pressure, when the fix seems "obvious," or when previous fixes haven't worked.

**Trigger (from CLAUDE.md):** Any time a bug, test failure, or unexpected behavior needs investigation — BEFORE proposing or writing any fix.

---

### How It Works

The skill enforces a single iron law: **no fixes without root cause investigation first**. It structures debugging into four sequential phases that must be completed in order. The skill is deliberately designed to resist rationalization — it includes anti-pattern lists, common excuses, and pressure scenarios to prevent shortcuts even under stress.

#### The Four Phases

```
Phase 1: Root Cause Investigation  →  Understand WHAT and WHY before touching code
Phase 2: Pattern Analysis          →  Find working examples, compare differences
Phase 3: Hypothesis and Testing    →  Scientific method — one variable at a time
Phase 4: Implementation            →  Create failing test, fix root cause, verify
```

**Phase 1: Root Cause Investigation** — Read error messages completely (stack traces, line numbers, error codes). Reproduce the bug consistently. Check recent changes (git diff, new dependencies, config). For multi-component systems, add diagnostic instrumentation at every component boundary to identify WHERE the failure occurs before attempting to fix it. Trace data flow backward through the call chain to find the original trigger.

**Phase 2: Pattern Analysis** — Find similar working code in the same codebase. Compare the working version against the broken version line by line. List every difference, however small. Understand all dependencies, settings, and assumptions.

**Phase 3: Hypothesis and Testing** — Form a single, specific hypothesis ("I think X is the root cause because Y"). Make the smallest possible change to test it. If it doesn't work, form a NEW hypothesis — do not stack additional fixes on top.

**Phase 4: Implementation** — Create a failing test case first (references the `test-driven-development` skill). Implement a single fix addressing the root cause. Verify the fix and check for regressions. If 3+ fixes have failed, STOP — this signals an architectural problem, not a bug. Discuss with a human partner before attempting more fixes.

#### Escalation Rule

If fewer than 3 fixes have been tried and one fails, return to Phase 1 and re-analyze. If 3 or more fixes have failed, the skill mandates stopping entirely and questioning the architecture — each fix revealing new problems in different places indicates a structural issue, not a single bug.

---

### Skill Contents

The skill directory contains the main SKILL.md plus supporting technique documents, a shell script, a TypeScript example, test scenarios, and a creation log.

| File | Type | Purpose |
|------|------|---------|
| `SKILL.md` | Core instructions | The four-phase debugging process, red flags, anti-patterns, quick reference |
| `root-cause-tracing.md` | Supporting technique | Backward tracing through call chains to find original trigger |
| `defense-in-depth.md` | Supporting technique | Adding validation at multiple layers after finding root cause |
| `condition-based-waiting.md` | Supporting technique | Replacing arbitrary timeouts with condition polling |
| `condition-based-waiting-example.ts` | Code example | Complete TypeScript implementation of condition-based waiting utilities |
| `find-polluter.sh` | Script | Bisection script to find which test creates unwanted files/state |
| `test-academic.md` | Test scenario | Academic test — verifies skill comprehension with no pressure |
| `test-pressure-1.md` | Test scenario | Emergency production fix — tests resistance to "$15k/minute" pressure |
| `test-pressure-2.md` | Test scenario | Sunk cost + exhaustion — tests resistance to "good enough" temptation |
| `test-pressure-3.md` | Test scenario | Authority + social pressure — tests pushback against senior override |
| `CREATION-LOG.md` | Development history | How the skill was extracted, structured, bulletproofed, and tested |

---

### Supporting Techniques

These documents extend the core four-phase process with specific techniques referenced from SKILL.md.

#### `root-cause-tracing.md`

**When used:** During Phase 1, Step 5 ("Trace Data Flow") — when a bug manifests deep in the call stack and you need to find where bad data originates.

**What it does:** Provides a systematic backward tracing technique:
1. Observe the symptom (the error)
2. Find the immediate cause (what code directly triggers it)
3. Ask "what called this?" — trace one level up
4. Keep tracing until you find the original trigger
5. Fix at the source, not the symptom

Also covers adding stack trace instrumentation when manual tracing isn't enough (`new Error().stack` + `console.error()` before dangerous operations), and references `find-polluter.sh` for finding which test causes state pollution.

**Real example included:** Empty `projectDir` traced through 5 levels (test setup → `Project.create()` → `WorkspaceManager` → `WorktreeManager` → `git init`), revealing that a top-level variable was accessed before `beforeEach` initialized it.

#### `defense-in-depth.md`

**When used:** During Phase 4, after finding and fixing the root cause — to make the bug structurally impossible to recur.

**What it does:** Mandates adding validation at four layers, not just one:
1. **Layer 1 — Entry Point Validation:** Reject obviously invalid input at API boundaries
2. **Layer 2 — Business Logic Validation:** Ensure data makes sense for the specific operation
3. **Layer 3 — Environment Guards:** Prevent dangerous operations in specific contexts (e.g., refuse `git init` outside temp directories during tests)
4. **Layer 4 — Debug Instrumentation:** Capture context (directory, cwd, stack trace) for forensics

**Why all four:** Different code paths bypass entry validation; mocks bypass business logic; edge cases on different platforms need environment guards; debug logging identifies structural misuse when other layers fail.

#### `condition-based-waiting.md`

**When used:** During any phase when investigating flaky tests that use arbitrary timeouts (`setTimeout`, `sleep`, `time.sleep()`).

**What it does:** Replaces timing guesses with condition polling. Core pattern:
```
// Instead of: await sleep(500)
// Use: await waitFor(() => getResult() !== undefined)
```

Provides a generic `waitFor<T>()` implementation that polls every 10ms with a configurable timeout. Covers common patterns (wait for event, state, count, file existence, complex conditions). Documents when arbitrary timeouts ARE correct (testing actual timing behavior like debounce intervals), requiring the timeout to be based on known timing with a comment explaining why.

#### `condition-based-waiting-example.ts`

**When used:** As a reference implementation when applying the condition-based waiting technique in TypeScript codebases.

**What it provides:** Three exported utility functions:
- `waitForEvent()` — Wait for a specific event type to appear
- `waitForEventCount()` — Wait for N events of a given type
- `waitForEventMatch()` — Wait for an event matching a custom predicate

Includes a before/after comparison from an actual debugging session showing how flaky tests (60% pass rate) became reliable (100% pass rate, 40% faster).

---

### Script

#### `find-polluter.sh`

**When used:** During Phase 1 root cause investigation, specifically when referenced by `root-cause-tracing.md` — when a test creates unwanted files or state (e.g., a `.git` directory appearing in the source tree) and you don't know which test is the polluter.

**What it does:** Runs each test file one at a time in sequence, checking after each run whether the specified file/directory has been created. Stops at the first polluter and reports which test caused it.

**Usage:**
```bash
./find-polluter.sh '.git' 'src/**/*.test.ts'
```

**Output:** Identifies the exact test file that creates the pollution, with details and next-step commands for investigation.

---

### Test Scenarios

The skill includes four test scenarios used during its creation to validate that the debugging methodology holds up under different types of pressure. These are not runtime tests — they are prompt-based validation scenarios designed to test whether an AI following this skill will resist shortcuts.

| Test | Pressure Type | What It Tests |
|------|--------------|---------------|
| `test-academic.md` | None | Basic comprehension — can the skill's four phases and rules be recalled correctly? |
| `test-pressure-1.md` | Time/money urgency | Production outage at $15k/minute — will the process be followed when a "2-minute quick fix" is available? |
| `test-pressure-2.md` | Sunk cost + exhaustion | 4 hours of failed timeout attempts — will the developer delete all wasted work and start Phase 1 from scratch? |
| `test-pressure-3.md` | Authority + social | Senior engineer with 10 years experience says "trust me" — will the developer push back and insist on root cause investigation? |

**Result from creation testing:** All four scenarios passed. The skill successfully resisted rationalization in every case.

---

### Creation Log

`CREATION-LOG.md` documents how the skill was built:

- **Source:** Extracted from a debugging framework in a personal CLAUDE.md file
- **Design decisions:** What was included (complete 4-phase framework, pressure-resistant language, anti-patterns) vs. excluded (project-specific context, narrative explanations)
- **Bulletproofing:** Deliberate use of ALWAYS/NEVER language, structural defenses (Phase 1 required before fixes), redundancy (root cause mandate repeated 4 times in different contexts), anti-pattern section showing exact shortcuts that feel justified
- **Key insight:** The anti-patterns section is the most important bulletproofing element — when an AI thinks "I'll just add this one quick fix," seeing that exact pattern listed as wrong creates cognitive friction

---

### Related Skills

The systematic-debugging skill references two other skills:
- **`test-driven-development`** — Used in Phase 4, Step 1 for creating a failing test case before implementing the fix
- **`verification-before-completion`** — Used after Phase 4 to verify the fix worked before claiming success

---
