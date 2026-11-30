---
title: "LLMs and harnesses for beginners: prompts, skills, MCP, and model comparison with Ollama"
slug: "llms-e-harness-para-iniciantes"
date: 2026-11-29T09:31:29-03:00
lastmod: 2026-11-30T02:37:47-03:00
draft: false
categories: ["ia", "tutoriais"]
tags: ["ia", "llm", "ollama", "mcp"]
description: "A beginner's guide to prompts, skills, MCP, RPI, SDD, harnesses, and LLM model comparison, with examples tested on local Ollama."
sourceHash: "789a5da22eb9f50e"
---

{{< alert icon="circle-info" >}}
**Updated on:** November 30, 2026
{{< /alert >}}

{{< figure src="feature.png" alt="promptfoo results comparing the local models qwen3.5:0.8b and qwen3.5:4b on Ollama with three command requests. qwen3.5:0.8b got only docker ps right and missed the Kubernetes and disk space commands; qwen3.5:4b got all three right: docker ps, kubectl get pods --all-namespaces, and df -h. Total: 4 tests passed and 2 failed" caption="Comparing two local models with the same requests: the smaller model got 2 of 3 wrong." >}}

Hello!

In the post [Getting started with Ollama](/en/primeiros-passos-com-ollama/), I showed how to run AI models on your own computer. Right after installing it, you run into an alphabet soup: LLM, harness, prompt, skill, MCP, RPI, SDD, benchmark... And then comes the question everyone asks: **which model (and which tool) should I use?**

In this post, I organize what I learned while studying these topics, in beginner-friendly language and with analogies. And, since I like to see things working, I tested each concept with Ollama on my laptop, using free models.

{{< ambiente-teste >}}

## The big picture (with analogies)

| Term | What it is | Analogy |
|---|---|---|
| **LLM** (model) | The "brain" that generates text: Claude, GPT, Gemini, Qwen, Gemma... | A car engine |
| **Harness** (coding agent) | The program around the model: it reads files, runs commands, asks for confirmation, keeps the history. E.g., Claude Code, OpenCode, Codex, Cursor | The body, steering wheel, brakes, and dashboard. An engine alone takes nobody anywhere |
| **Prompt** | The request you write to the model | The directions you give the driver |
| **Context** | Everything the model "sees" at once: the prompt, the conversation, the files | The size of the meeting table |
| **Skill** | A folder with instructions (`SKILL.md`), scripts, and templates that the agent loads only when needed | The manual in the glove box that you only open when you get a flat tire |
| **MCP** | A standard protocol to connect the agent to external tools and data | The USB-C port: any compatible device plugs in |
| **RPI and SDD** | Ways of working with agents: research and plan before coding | Planning the trip on the map before hitting the road |
| **Benchmark** | A standardized test to compare models | The fuel economy and braking tests in car magazines |

{{< mermaid >}}
flowchart LR
  voce(["You"]) -->|"prompt"| harness["Harness<br/>(Claude Code, OpenCode,<br/>Codex, Cursor...)"]
  harness -->|"API"| llm{"LLM"}
  llm --- local["Local: Ollama<br/>(qwen3.5, gemma4...)"]
  llm --- nuvem["Cloud: Anthropic, OpenAI,<br/>Google, Ollama Cloud..."]
  harness -->|"loads when needed"| skills["Skills<br/>(SKILL.md)"]
  harness -->|"MCP protocol"| mcp["MCP servers<br/>(GitHub, databases,<br/>documentation, time...)"]
  harness -->|"reads and changes"| projeto[("Your project<br/>(files, git, terminal)")]
{{< /mermaid >}}

The most important point of this diagram: **the model and the harness are separate pieces**. You can use the same harness with a cloud model one day and with a local model the next. That is what we are going to do with Ollama.

## Prompts: speaking the model's language

The [Prompt Engineering Guide](https://www.promptingguide.ai/pt), which has a Portuguese version (link in Portuguese), is the best entry point I found. It explains that a prompt can have four elements (not all of them are required):

| Element | Example |
|---|---|
| **Instruction**: the task | "Classify the priority of the last request" |
| **Context**: information that guides the model | "Following the examples below" (and the examples) |
| **Input data**: what should be processed | "Request: the production database stopped" |
| **Output indicator**: the answer format | "Answer only with the label (P1, P2, or P3)" |

It also presents several techniques. I tested the three best known ones with Ollama. The prompts below are in Portuguese, as I ran them.

### Zero-shot: just the instruction

You ask without giving examples. It works well for simple tasks:

```bash
ollama run qwen3.5:0.8b --think=false "Classifique o sentimento do texto como positivo, neutro ou negativo. Texto: O deploy quebrou de novo na sexta à noite. Sentimento:"
```

Even the tiny 0.8-billion-parameter model got it right: `Negativo` (negative), and it even explained why, without me asking.

### Few-shot: teaching with examples

You show a few examples of what you expect. My first attempt was a "loose" prompt, without an output indicator, and both models (`qwen3.5:0.8b` and `qwen3.5:4b`) made up tables and emojis and even changed the priorities of the examples. With the four elements well defined, both got it right on the first try:

```bash
ollama run qwen3.5:4b --think=false 'Classifique a prioridade do último pedido seguindo os exemplos. Responda somente com o rótulo (P1, P2 ou P3).

Pedido: o site está fora do ar
Prioridade: P1

Pedido: trocar a cor do botão
Prioridade: P3

Pedido: o login falha para alguns usuários
Prioridade: P2

Pedido: o banco de dados de produção parou
Prioridade:'
```

Answer: `P1`. The lesson: **the format of the prompt matters as much as its content**, especially with small models.

### Chain-of-thought: thinking step by step

For multi-step problems, asking the model to "think out loud" greatly improves the result. I asked the same logic question three times without this technique and once with it:

{{< figure src="chain-of-thought.png" alt="Terminal with the qwen3.5:4b model. Without chain-of-thought, the question about 3 servers with 4 containers each, shutting down 1 server and creating 2 more containers on each remaining server, got three wrong answers: 10, 6, and 18. With the sentence Let's think step by step, in Portuguese, the model calculated 2 remaining servers times 6 containers and answered correctly: 12 containers" caption="Without chain-of-thought: 10, 6, and 18 (all wrong). With \"Let's think step by step\": 12 (correct)." >}}

```bash
ollama run qwen3.5:4b --think=false "Tenho 3 servidores com 4 containers cada. Desliguei 1 servidor e criei mais 2 containers em cada servidor que sobrou. Quantos containers estão rodando? Vamos pensar passo a passo."
```

Models with *thinking* (reasoning) do this automatically: it is the "draft" they write before answering. That is why, for hard questions, it is worth leaving reasoning on (`--think=true`, the default for `qwen3.5`) and accepting that the answer takes longer.

It is also worth knowing that the 0.8-billion model **got it wrong even with step by step** (it answered 15 and made up an explanation about network cards). Prompt techniques help, but they do not work miracles: a model that is too small for the task keeps getting it wrong.

### Tips that worked for me

- Be specific: "list the 3 largest files in `/var/log` with `du`" is better than "help me with the disk."
- State the output format: "answer only with the command," "in JSON," "in a table."
- Give examples when the format matters (few-shot).
- Ask for step by step on logic, math, and debugging problems.
- Break large tasks into smaller requests (that is the idea behind RPI, below).
- **Always check.** In the [Ollama post](/en/primeiros-passos-com-ollama/), the model got the difference between `ENTRYPOINT` and `CMD` wrong.

The guide has many other techniques (self-consistency, prompt chaining, tree of thoughts, RAG, ReAct, Reflexion...). It is worth reading carefully.

## Comparing models: which one is the best?

The short answer: **it depends on the task, the budget, and the hardware**. The long answer goes through *leaderboards*, sites that run standardized tests (*benchmarks*) and publish the results.

### The sites I check

| Site | What it measures | What I use it for |
|---|---|---|
| [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) | Intelligence index, cost per task, speed, latency, and context for more than 250 models | An overview, with filters for open weights and reasoning |
| [LLM Stats](https://llm-stats.com/) | A composite score from public benchmarks and API metrics, with rankings by category (coding, writing, math) | Comparing by category |
| [BenchLM](https://benchlm.ai/) | Combines published benchmarks into a weighted index (agents 25%, coding 25%, reasoning 20%...) | Seeing the confidence interval: models that are truly "tied" |
| [Arena](https://arena.ai/leaderboard) (formerly LMArena) | Human preference in blind votes, plus an index for agents | Knowing what people prefer in real use |
| [WhatLLM](https://whatllm.org/) | Intelligence vs. price, with Artificial Analysis data | Finding the best value for money |
| [SanityHarness](https://sanityboard.lr7.dev/) | Harness + model pairs on 37 programming tasks | Remembering that the harness also changes the result |
| [EQ-Bench (long-form writing)](https://eqbench.com/creative_writing_longform.html) | Long-form creative writing, scored by an LLM judge | Texts, stories, and documentation |
| [IsItNerfed](https://isitnerfed.org/) | Whether a model's performance got worse over time | Being suspicious when "the model got dumb" |
| [LLM Comparator](https://ai.google.dev/responsible/docs/evaluation/llm_comparator?hl=pt-br) | A Google tool to compare, side by side, the answers of two models | Evaluating your own results |

On November 29, 2026, the top of these rankings was held by closed models such as Claude Fable 5.2, GPT-6.2 Astra, and Gemini 4 Neon, and the best open-weight models were Kimi K3.1 Pro and DeepSeek V4.1 Flash. Each site uses its own scale, so **do not compare one site's score with another's**: compare positions within the same site.

{{< alert >}}
**Watch the dates.** Rankings change every week: the snapshot above is from November 29, 2026. Before choosing a model, check the current names on the leaderboards and compare them by the criteria that matter for your task (reasoning, tools, context, multimodality, and cost).
{{< /alert >}}

A practical example that benchmarks are not everything: Fabio Akita [compared the main LLMs](https://akitaonrails.com/2026/01/11/ai-agents-comparando-as-principais-llm-no-desafio-de-zig/) (January 2026, in Portuguese) on a real task, updating a Zig project. Only one model finished in two prompts, the others needed more insistence, and none of the open models tested completed it. He himself warns that it is a test of a single problem and cannot be generalized. But that is exactly the point: **the benchmark that matters most is the one for your problem**.

### Comparing local models with promptfoo

[promptfoo](https://www.promptfoo.dev/) is an open source tool to test prompts and models with automated tests, like unit tests for code. And it supports [Ollama](https://www.promptfoo.dev/docs/providers/ollama/).

Create a folder with the `promptfooconfig.yaml` file (the requests are in Portuguese, as I ran them):

```yaml
# Compares two local Ollama models with the same prompts and tests
description: Comparativo de modelos locais

prompts:
  - "Responda somente com o comando, sem explicação: {{pedido}}"

providers:
  - id: ollama:chat:qwen3.5:0.8b
    config:
      think: false
      temperature: 0
  - id: ollama:chat:qwen3.5:4b
    config:
      think: false
      temperature: 0

tests:
  - vars:
      pedido: listar os containers Docker em execução
    assert:
      - type: icontains
        value: docker ps
  - vars:
      pedido: listar os pods de todos os namespaces do Kubernetes
    assert:
      - type: icontains-any
        value: ["kubectl get pods -A", "kubectl get pods --all-namespaces"]
  - vars:
      pedido: mostrar o espaço livre em disco em formato legível
    assert:
      - type: icontains
        value: df -h
```

Download the models and run the evaluation (promptfoo needs Node.js 22.22 or newer):

```bash
ollama pull qwen3.5:0.8b
ollama pull qwen3.5:4b

npx promptfoo@0.126.0 eval -c promptfooconfig.yaml -j 1 --no-cache

# Opens the results in the browser
npx promptfoo@0.126.0 view
```

The result is in the image at the top of the post: `qwen3.5:0.8b` got 1 of 3 commands right and `qwen3.5:4b` got all 3, in 23 seconds. `-j 1` runs one test at a time, which avoids competing for GPU memory, and `temperature: 0` makes the answers more predictable from one run to the next. Replace the requests with your own everyday ones and you will have **your** benchmark.

## Harness: the car around the engine

The harness (also called a coding agent) is what turns the model into an assistant that **does** things: it reads the project, edits files, runs tests, and checks the documentation. The best known ones, with the changelogs I follow to keep up with what is new:

| Tool | Type | Company | Highlights (November 2026) |
|---|---|---|---|
| [Claude Code](https://code.claude.com/docs/en/changelog) | Terminal, VS Code, and desktop | Anthropic | MCP, skills, and plugins; works with Ollama through the Anthropic-compatible API |
| [OpenCode](https://opencode.ai/changelog) | Terminal and desktop, open source | Anomaly | MCP; works with Ollama through the OpenAI-compatible API ([step by step in this post](/en/primeiros-passos-com-opencode/)) |
| [Codex](https://learn.chatgpt.com/docs/changelog) | Terminal, app, IDE, and cloud | OpenAI | MCP and skills |
| [GitHub Copilot](https://github.blog/changelog/) | IDE, terminal, and app | GitHub | Bring your own models (BYOK) and the Copilot CLI |
| [Cursor](https://cursor.com/pt-BR/changelog) | IDE | Anysphere | Cloud agents and an Agent SDK with skills and MCP connections |
| [Devin Desktop](https://docs.devin.ai/desktop/changelog) (formerly [Windsurf](https://windsurf.com/changelog/vscode)) | IDE | Cognition | MCP and skills |
| [Antigravity](https://antigravity.google/changelog) | Desktop, terminal, and extensions | Google | MCP and skills; local models only through the SDK |
| [Kiro](https://kiro.dev/changelog/) | IDE, terminal, and web | AWS | Focused on spec-driven development (SDD) |
| [Hermes Agent](https://hermes-ai.net/changelog/) | Terminal, desktop, and bots, open source | Nous Research | MCP, skills, and local models; [Minions](https://github.com/agent37-platform/minions) is a web dashboard for its tasks |

Chat apps ([ChatGPT](https://help.openai.com/en/articles/6825453-chatgpt-release-notes) and [Gemini](https://gemini.google/release-notes/)) also gain agent features with each release, but they are made for conversations, not for working inside your project. And for those who want to **build** their own agents, there are frameworks such as [Google's ADK](https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/adk?hl=pt-br) and [LangChain](/en/primeiros-passos-com-langchain/).

### Using a harness with Ollama

The easiest way is `ollama launch`, which configures and opens the harness already pointing to Ollama. In the tested version (see the "Test environment" box), the list of integrations (`ollama launch --help`) includes Claude Code, Codex, Copilot CLI, OpenCode, Hermes Agent, Cline, Qwen Code, and VS Code, among others:

```bash
ollama launch claude
ollama launch opencode
```

I preferred to configure Claude Code manually, to understand what happens. Add this function to `~/.bashrc` (Ubuntu) or `~/.zshrc` (macOS). It changes the variables only for the command it runs, without affecting your normal use of Claude Code:

```bash
# Claude Code using Ollama's local models
claude-local() {
  local modelo="${OLLAMA_AGENT_MODEL:-qwen3.5:4b}"
  ANTHROPIC_BASE_URL="${CLAUDE_LOCAL_URL:-http://127.0.0.1:11434}" \
  ANTHROPIC_AUTH_TOKEN="${CLAUDE_LOCAL_TOKEN:-ollama}" \
  ANTHROPIC_API_KEY="" \
  ANTHROPIC_DEFAULT_OPUS_MODEL="$modelo" \
  ANTHROPIC_DEFAULT_SONNET_MODEL="$modelo" \
  ANTHROPIC_DEFAULT_HAIKU_MODEL="$modelo" \
  CLAUDE_CODE_SUBAGENT_MODEL="$modelo" \
  CLAUDE_CODE_MAX_CONTEXT_TOKENS="${OLLAMA_CONTEXT_LENGTH:-65536}" \
  claude --model "$modelo" "$@"
}
```

| Variable | Purpose |
|---|---|
| `ANTHROPIC_BASE_URL` | Sends requests to local Ollama instead of the Anthropic API (the `CLAUDE_LOCAL_URL` variable changes the address, as I do in the [LiteLLM](/en/primeiros-passos-com-litellm/) post) |
| `ANTHROPIC_AUTH_TOKEN` and `ANTHROPIC_API_KEY` | Any token (local Ollama does not validate it; the `CLAUDE_LOCAL_TOKEN` variable changes the token) and an empty key, so an Anthropic key is not used |
| `ANTHROPIC_DEFAULT_*_MODEL` and `CLAUDE_CODE_SUBAGENT_MODEL` | Make the internal aliases (`opus`, `sonnet`, `haiku`) and subagents use the local model |
| `CLAUDE_CODE_MAX_CONTEXT_TOKENS` | Tells Claude Code the model's real context. Without it, Claude Code does not recognize the model, assumes 1 million tokens, and shows a warning at startup |

{{< alert icon="circle-info" >}}
**Context for agents.** A harness's system prompt is large, so agents need much more context than the Ollama default. Configure the server with the value in the "Coding agents" row of the [context size](/en/primeiros-passos-com-ollama/#context-size) table. With that context, each simple request took 1 to 4 minutes on my laptop. It works, but be patient and prefer small tasks.
{{< /alert >}}

Usage:

```bash
source ~/.bashrc   # ou: source ~/.zshrc
cd ~/git/meu-projeto
claude-local

# With another model
OLLAMA_AGENT_MODEL=qwen3-coder:30b claude-local
```

I also tested [OpenCode](/en/primeiros-passos-com-opencode/), an open source harness that finds the Ollama models by itself, and [LiteLLM](/en/primeiros-passos-com-litellm/), a *gateway* that lets Claude Code, OpenCode, and your scripts use the same models through a single address, with automatic switching between the cloud and the local model.

## Skills: the manual in the glove box

[Agent Skills](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills) were created by Anthropic and, in December 2025, became an [open standard](https://agentskills.io/home) adopted by several tools (Claude Code, Codex, Cursor, GitHub Copilot, OpenCode, Gemini, Kiro, and others). A skill is a folder with a `SKILL.md` file and, if needed, scripts, references, and templates.

The secret is **progressive disclosure**: the agent loads only the name and description of every skill (about 100 tokens each). When your request matches a description, it reads the whole `SKILL.md`; and it only opens the other files in the folder if it needs them. That way, you can have dozens of skills without filling up the context, which is great for local models, which have small contexts.

The [specification](https://agentskills.io/specification) requires two fields in the header: `name` (lowercase letters, numbers, and hyphens, matching the folder name) and `description` (what the skill does and **when** to use it). I created a simple skill in the project, in `.claude/skills/explicar-comando/SKILL.md` (it explains a terminal command to beginners, in Brazilian Portuguese):

```markdown
---
name: explicar-comando
description: Explica um comando de terminal (Linux, Docker, Kubernetes) para iniciantes. Use quando pedirem para explicar o que um comando faz.
---

# Explicar comando

1. Mostre o comando em um bloco de código.
2. Explique cada parte (programa, subcomando, opções) em uma lista, em português do Brasil.
3. Termine com uma linha "Cuidado:" se o comando apagar, sobrescrever ou expor algo; senão, escreva "Comando seguro para testar."
```

In Claude Code, project skills live in `.claude/skills/` and personal ones in `~/.claude/skills/`. You can call a skill with `/explicar-comando` or let the agent decide based on the description. I tested it with the local model:

```bash
claude-local -p "Use a skill explicar-comando para explicar: docker run --rm -p 8080:80 nginx" --allowedTools "Skill"
```

`qwen3.5:4b` followed the skill's script: it showed the command, explained each part, and ended with "Comando seguro para testar." ("Safe command to test."), as shown in the image in the MCP section.

Where to find ready-made skills:

- [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills): Anthropic's official skills (documents, spreadsheets, PDFs, skill creation, MCP servers...);
- [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills): skills for a disciplined development workflow (brainstorming, writing plans, TDD, systematic debugging, code review);
- [skills.sh](https://www.skills.sh/): a directory and ranking of community skills, installed with `npx skills add DONO/REPOSITÓRIO` (owner/repository);
- [agentskills.io](https://agentskills.io/home): the specification and the list of compatible tools.

{{< alert >}}
**Read before installing.** A skill may bring scripts that the agent will run on your computer. Treat a third-party skill like any code downloaded from the Internet: read `SKILL.md` and the scripts before using it.
{{< /alert >}}

## MCP: the USB-C port for agents

The [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) is an open standard to connect AI applications to external systems. The documentation itself uses the USB-C port analogy: instead of each tool inventing its own connector, everyone uses the same one. Today the project is hosted by the Linux Foundation, with SDKs for several languages on [GitHub](https://github.com/modelcontextprotocol).

There are three roles:

- **Host**: the application you use (Claude Code, Cursor, OpenCode...);
- **Client**: the connector, inside the host, that talks to a server;
- **Server**: the program that offers tools, data (*resources*), and ready-made prompts. E.g., GitHub, databases, documentation, a browser.

{{< mermaid >}}
flowchart LR
  subgraph host["Host: Claude Code"]
    cliente1["MCP client"]
    cliente2["MCP client"]
  end
  modelo{"Model<br/>qwen3.5:4b (Ollama)"}
  host <-->|"sends and receives text"| modelo
  cliente1 <-->|"stdio"| time["time MCP server<br/>get_current_time"]
  cliente2 <-->|"HTTP"| docs["Documentation MCP server<br/>(e.g., Context7)"]
{{< /mermaid >}}

A local model does not know what time it is (it only knows what it learned in training). That is why I tested it with the official example server [mcp-server-time](https://github.com/modelcontextprotocol/servers/tree/main/src/time), which runs with `uvx` (install [uv](https://docs.astral.sh/uv/)). Create the `mcp.json` file in the project:

```json
{
  "mcpServers": {
    "time": {
      "command": "uvx",
      "args": ["mcp-server-time==2026.11.27", "--local-timezone=America/Sao_Paulo"]
    }
  }
}
```

And run Claude Code with the local model, allowing only the time tool:

```bash
claude-local -p "Que horas são agora em São Paulo? Use a ferramenta de horário." --mcp-config mcp.json --strict-mcp-config --allowedTools "mcp__time__get_current_time"
```

{{< figure src="claude-code-ollama.png" alt="Terminal with two Claude Code tests using the local qwen3.5:4b model through Ollama. In the first, with the time MCP server, it answers in Portuguese that it is 02:45 in the morning in São Paulo, Sunday, November 29, 2026. In the second, with the explicar-comando skill, it shows the command docker run --rm -p 8080:80 nginx, explains docker run, --rm, -p 8080:80, and nginx, and ends with Comando seguro para testar (safe command to test)" caption="Claude Code with the local model: MCP brought the right time and the skill defined the format of the explanation." >}}

The model called the tool and answered with the right time. To keep an MCP server configured permanently, without `--mcp-config`, use `claude mcp add` (the `user` scope applies to all your projects; `project` writes a `.mcp.json` to share with the team):

```bash
claude mcp add --scope user --transport stdio time -- uvx mcp-server-time==2026.11.27 --local-timezone=America/Sao_Paulo
claude mcp list
```

Where to find MCP servers:

- [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers): the reference servers (time, fetch, git, filesystem...);
- The [official registry](https://github.com/modelcontextprotocol/registry) and the community directory [MCP Server Hub](https://mcpserverhub.com/);
- [Docker MCP Catalog](https://hub.docker.com/mcp): hundreds of servers packaged as Docker images, managed by Docker Desktop's MCP Toolkit;
- [Context7](https://context7.com/): gives the agent **up-to-date** library documentation, which helps a lot with models trained months ago (set it up with `npx ctx7 setup`).

{{< alert >}}
**MCP is third-party code too.** An MCP server can read files, access the network, and use your credentials. Install only from trusted sources, pin the version (like `==2026.11.27` above), allow only the tools you need, and never save tokens in versioned files.
{{< /alert >}}

## RPI and SDD: plan before you code

With the harness, skills, and MCP ready, the most important part is missing: **how** to work with the agent. Asking "create a login system" and hoping for the best (the famous *vibe coding*) usually produces code that half works and is hard to maintain. Two methods gained traction in 2026.

### RPI: Research, Plan, Implement

RPI splits the work into three phases, each one in a **new session** of the agent and with a **file** as its output:

{{< mermaid >}}
flowchart LR
  P["Well-described problem"] --> R["Research<br/>understand the code and record facts<br/>(RESEARCH.md)"]
  R --> RR{"You review"}
  RR --> PL["Plan<br/>small, testable phases<br/>(PLAN.md)"]
  PL --> PR{"You review"}
  PR --> I["Implement<br/>one phase at a time, with tests<br/>and a commit per phase"]
  I --> IR{"You review"}
  IR -->|"next phase"| I
{{< /mermaid >}}

In the research phase, the agent only gathers facts (proposing a solution is forbidden). In the plan, it breaks the work into small tasks, each with the test that proves it works. In the implementation, it runs one phase at a time. Since each phase starts with a clean context and the "state" lives in the files, the agent does not get lost in long conversations. [Tyler Burleigh](https://tylerburleigh.com/blog/2026/02/22/) describes the flow with reviews between phases and notes that model performance drops when the context goes beyond about 40% of the window. I also liked the article by [Code Dimension](https://blog.codedimension.com.br/post/rpi-research-plan-implement-com-ia-e-openspec/) (in Portuguese).

**Why this fits Ollama well:** local models have small contexts and make more mistakes on long tasks. With RPI, you can use a large cloud model to research and plan (where quality makes the biggest difference) and a local model to implement small, well-described phases of `PLAN.md`. A practical way to continue a task when your subscription tokens are running out: ask the cloud model for a `PLAN.md` with small, numbered steps and, in `claude-local`, ask "read PLAN.md and run only step 1." Review, test, and ask for the next step.

### SDD: Spec-Driven Development

SDD goes one step further: the **specification** (what the system must do, the business rules, and the acceptance criteria) becomes the source of truth, and the code is derived from it. [SoftDesign](https://www.softdesign.com.br/blog/spec-driven-development/) and the series by [Data Science Academy](https://blog.dsacademy.com.br/spec-driven-development-a-nova-arquitetura-de-engenharia-de-software-na-era-dos-agentes-de-ia-parte-1/) ([part 2](https://blog.dsacademy.com.br/spec-driven-development-a-nova-arquitetura-de-engenharia-de-software-na-era-dos-agentes-de-ia-parte-2/) and [part 3](https://blog.dsacademy.com.br/spec-driven-development-a-nova-arquitetura-de-engenharia-de-software-na-era-dos-agentes-de-ia-parte-3/)), both in Portuguese, explain the artifacts well: `SPEC.md` (the what and why), `PLAN.md` (the how), `TASKS.md` (small tasks), and a "constitution" with the rules that never change. To see the method applied in Claude Code, read the article [Using Spec-Driven Development with Claude Code](https://heeki.medium.com/using-spec-driven-development-with-claude-code-4a1ebe5d9f29).

A caution these articles repeat: an outdated specification turns SDD into "automated waterfall." Start small, version the specifications in Git, and review everything.

Two open source tools (MIT license) help you follow the method, and both work by **installing skills** in your harness:

**[Spec Kit](https://github.com/github/spec-kit)** (GitHub), which requires Python 3.11+ and [uv](https://docs.astral.sh/uv/):

```bash
uv tool install specify-cli
specify init meu-projeto --integration claude
```

In my test (version in the box at the beginning of the post), the command created the `.specify/` folder (templates and the constitution) and nine skills in `.claude/skills/`. Inside the agent, the flow is `/speckit-constitution` → `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.

**[OpenSpec](https://github.com/Fission-AI/OpenSpec)**, lighter and designed for existing projects, which requires Node.js 22.20 or newer:

```bash
cd meu-projeto
npx @fission-ai/openspec@2.2.0 init --tools claude,opencode --scope project
```

In my test, it created the `openspec/` folder and seven skills in `.claude/skills/` (and in `.agents/skills/`, for OpenCode). The flow is `/openspec-propose "sua ideia"` → `/openspec-apply-change` → `/openspec-archive-change`. Telemetry is on by default; to turn it off: `npx @fission-ai/openspec@2.2.0 config set telemetry.enabled false`.

### Why so many agent projects fail

In October 2025, [Harvard Business Review](https://hbr.org/2025/10/why-agentic-ai-projects-fail-and-how-to-set-yours-up-for-success) published an article by a Gartner analyst about why so many AI agent projects fail. The conclusion of its summary is that agents only pay off for those who adopt them with discipline and strategic intent. At the individual level, the same applies: choose the model for the task, write good prompts, give the agent the right skills and tools, plan before coding, and review everything.

## Wrapping up

To sum up what I learned:

1. **Prompt:** instruction, context, data, and output format. Examples (few-shot) and step by step (chain-of-thought) make a difference, but they do not save a model that is too small.
2. **Model:** use the leaderboards to build a short list and promptfoo to decide with your own tests.
3. **Harness:** it is the car around the engine; almost all of them speak MCP and skills, and several work with Ollama.
4. **Skills and MCP:** give the agent on-demand knowledge and access to tools, without filling up the context.
5. **RPI and SDD:** research, plan, and specify before coding, with files as memory.

To put this into practice, see the [OpenCode](/en/primeiros-passos-com-opencode/) and [LiteLLM](/en/primeiros-passos-com-litellm/) posts. If you have not installed Ollama yet, start with the post [Getting started with Ollama](/en/primeiros-passos-com-ollama/). Questions, corrections, and tool suggestions are welcome in the comments.

See you next time!

## References

- https://www.promptingguide.ai/pt
- https://artificialanalysis.ai/
- https://artificialanalysis.ai/leaderboards/models
- https://llm-stats.com/
- https://benchlm.ai/
- https://arena.ai/leaderboard
- https://whatllm.org/
- https://sanityboard.lr7.dev/
- https://eqbench.com/creative_writing_longform.html
- https://isitnerfed.org/
- https://ai.google.dev/responsible/docs/evaluation/llm_comparator?hl=pt-br
- https://www.promptfoo.dev/
- https://www.promptfoo.dev/docs/providers/ollama/
- https://akitaonrails.com/2026/01/11/ai-agents-comparando-as-principais-llm-no-desafio-de-zig/
- https://docs.ollama.com/integrations
- https://docs.ollama.com/integrations/claude-code
- https://docs.ollama.com/integrations/opencode
- https://code.claude.com/docs/en/model-config
- https://code.claude.com/docs/en/skills
- https://code.claude.com/docs/en/mcp
- https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills
- https://agentskills.io/home
- https://agentskills.io/specification
- https://www.skills.sh/
- https://github.com/anthropics/skills/tree/main/skills
- https://github.com/obra/superpowers/tree/main/skills
- https://modelcontextprotocol.io/
- https://github.com/modelcontextprotocol
- https://github.com/modelcontextprotocol/servers
- https://mcpserverhub.com/
- https://hub.docker.com/mcp
- https://context7.com/
- https://tylerburleigh.com/blog/2026/02/22/
- https://blog.codedimension.com.br/post/rpi-research-plan-implement-com-ia-e-openspec/
- https://www.softdesign.com.br/blog/spec-driven-development/
- https://github.com/github/spec-kit
- https://github.com/Fission-AI/OpenSpec
- https://hbr.org/2025/10/why-agentic-ai-projects-fail-and-how-to-set-yours-up-for-success
- https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/adk?hl=pt-br
