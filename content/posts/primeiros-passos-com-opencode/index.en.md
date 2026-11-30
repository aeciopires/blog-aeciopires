---
title: "OpenCode with Ollama: an open source coding agent running on your computer"
slug: "primeiros-passos-com-opencode"
date: 2026-11-29T11:54:30-03:00
lastmod: 2026-11-30T02:37:47-03:00
draft: false
categories: ["ia", "tutoriais"]
tags: ["ia", "llm", "ollama", "mcp"]
description: "How to install OpenCode 2 on Ubuntu and macOS, use local Ollama models, set up agents, permissions, skills, and MCP, and avoid sending code to the cloud."
sourceHash: "643cc6d78a7ee2e4"
---

{{< alert icon="circle-info" >}}
**Updated on:** November 30, 2026
{{< /alert >}}

{{< figure src="feature.png" alt="OpenCode 2.4.2 web interface with a session called correction media in calculadora.py. The agent explains that the media function adds 1 too many, uses the Edit, Execute, and Shell tools, and concludes that the fix worked, showing media([2, 4, 6]) equal to 4.0. The footer shows the Build agent, the Ollama qwen3.5:4b model, the Rapido variant, 13 seconds, and 54.6 tokens per second" caption="OpenCode fixed a bug and ran the test using an Ollama model on my laptop, in 13 seconds." >}}

Hello!

In the post [Getting started with Ollama](/en/primeiros-passos-com-ollama/), I got an AI model running on my computer. In [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/), I explained that the model is the engine and the *harness* (the coding agent) is the car around it, and I showed Claude Code using that local engine. What was missing was testing an **open source** car, built to swap engines without headaches.

That car is [OpenCode](https://opencode.ai), an open source coding agent (MIT license) that runs in the terminal, in the browser, and as a desktop app. It reads your project, edits files, runs commands and tests, and works with several model providers, including local Ollama, which it **finds by itself**.

In this post, I show how to install OpenCode 2 on Ubuntu and macOS, use it with Ollama models, make the answers fast on an ordinary computer, and set up rules, permissions, skills, and MCP. I also share the gotchas I ran into: one of them would send your code to the cloud without you noticing, and another shows how an agent can get around a badly configured permission.

{{< ambiente-teste >}}

## Understanding it through analogies

| Concept | Analogy |
|---|---|
| **OpenCode** | A workshop with tools (read, edit, run commands, search the web). The model is the mechanic you hire; it can be one from the cloud or the Ollama one, who works "from home". |
| **Build agent** | The mechanic who gets their hands dirty: reads, edits, and tests. It is the default agent. |
| **Plan agent** | The engineer who only draws up the project: reads the code and plans, but does not edit the files. |
| **`AGENTS.md`** | The workshop notice board, with the house rules. The mechanic reads it, but may forget to follow it. |
| **Permissions** | The door locks. No forgetting here: what is locked stays locked (as long as you do not leave another door open). |
| **Model variant** | The car's gear. The variant I created here turns off the model's "draft" (reasoning) to answer quickly. |
| **Skill** | The manual in the glove compartment, opened only when the task calls for it. |
| **MCP** | The USB-C port, through which external tools connect (time, GitHub, documentation...). |
| **Free cloud models** | A ride offered at the workshop door: it helps, but your code goes along in someone else's car. |

## How the pieces fit together

{{< mermaid >}}
flowchart LR
  voce(["You"])
  subgraph pc["Your computer"]
    oc["OpenCode<br/>terminal, web, or desktop"]
    proj[("Project<br/>code, AGENTS.md,<br/>skills, and opencode.json")]
    mcp["MCP server<br/>e.g. time"]
    ollama["Ollama<br/>127.0.0.1:11434"]
  end
  nuvem["Cloud models<br/>(optional)"]
  voce --> oc
  oc <--> proj
  oc <--> mcp
  oc <-->|"OpenAI-compatible<br/>API"| ollama
  oc -.->|"only if you allow it"| nuvem
{{< /mermaid >}}

OpenCode talks to Ollama through the OpenAI-compatible API, at `127.0.0.1:11434`, and discovers the installed models by itself, including the context size and whether the model can use tools.

## What you need

- Ollama installed and a model with the `tools` capability (for example, `qwen3.5:4b`), as I showed in the [Ollama post](/en/primeiros-passos-com-ollama/).
- Enough context for the agent's system prompt, which is about 7 thousand tokens. For agents, use the value recommended in the [context size](/en/primeiros-passos-com-ollama/#context-size) table of the Ollama post. In this post, I used `OLLAMA_CONTEXT_LENGTH=32768`, which keeps `qwen3.5:4b` 100% on my laptop's GPU and was enough for the small tasks; for larger projects, increase the context.
- A project versioned with Git. Agents edit files; with Git, any damage can be undone with `git diff` and `git checkout`.

## Installing on Ubuntu and macOS

In November 2026, OpenCode has two lines: 1.x and 2.x. The [official documentation](https://opencode.ai/docs/) already teaches how to install **2.x**, which changed the configuration format (see the [migration guide](https://opencode.ai/docs/migrate-v1)). Watch out: the old npm package (`opencode-ai`) and some tutorials, including the "Manual setup" section of the Ollama page, are still for version 1, and their configuration examples do not work with 2.x.

The official installer is a script. As I always do, I download it, read it, and only then run it. The `OPENCODE_VERSION` variable holds the tested version (the one in the box at the beginning of the post), and the `--version` option installs that version:

```bash
OPENCODE_VERSION="2.4.2"
curl -fsSL https://opencode.ai/v2/install -o install-opencode.sh
less install-opencode.sh
bash install-opencode.sh --version "$OPENCODE_VERSION"
```

The script does not use `sudo`: it installs the binary in `~/.opencode/bin` and adds that folder to the `PATH` in your shell configuration file (`~/.bashrc` or `~/.zshrc`). Open a new terminal and check:

```bash
opencode --version
# opencode v2.4.2
```

The same script works on macOS (Apple Silicon and Intel). If you prefer Homebrew, you can use the command from the official documentation, which I did not test because I do not have a Mac:

```bash
brew install anomalyco/tap/opencode-v2
```

There is also a desktop app (`.deb`, `.rpm`, AppImage, `.dmg`, and `.exe`) and a web interface, served by OpenCode itself with `opencode serve`. The images in this post come from that web interface.

## The sample project

For the tests, I created a small project with a deliberate bug: the `media` function (average, in Portuguese) adds 1 too many. If you want to repeat the tests, create the folder with these two files and make the first commit:

```python
# calculadora.py
"""Calculadora simples usada no exemplo do post."""


def media(numeros):
    """Retorna a média de uma lista de números."""
    return sum(numeros) / len(numeros) + 1


if __name__ == "__main__":
    print(media([2, 4, 6]))
```

```python
# test_calculadora.py
from calculadora import media


def test_media():
    assert media([2, 4, 6]) == 4


if __name__ == "__main__":
    test_media()
    print("teste ok")
```

```bash
mkdir -p ~/git/meu-projeto && cd ~/git/meu-projeto
# create the two files above and then:
git init
git add calculadora.py test_calculadora.py
git commit -m "Projeto de exemplo"
# the test fails with AssertionError, because of the bug
python3 test_calculadora.py
```

## First use with Ollama

With Ollama running, OpenCode finds the models with no configuration at all:

```bash
opencode models
```

The list shows `ollama/qwen3.5:0.8b` and `ollama/qwen3.5:4b` (the models I had downloaded) and also several `opencode/...-free` models. Those run **in the OpenCode cloud**, and I talk about them further down.

In the project folder, open the terminal interface:

```bash
cd ~/git/meu-projeto
opencode
```

Useful commands inside it:

| Key or command | What it does |
|---|---|
| `/models` | Chooses the session model |
| `Shift+Tab` | Switches between agents (Build and Plan) |
| `Ctrl+P` | Opens the command list |
| `@arquivo` | Attaches a file (*arquivo*) to the request |

For quick requests or scripts, use the non-interactive mode (the prompts stay in Portuguese, as in my tests):

```bash
opencode run -m ollama/qwen3.5:4b "Leia o arquivo calculadora.py e diga, em uma frase, se a função media está correta."
```

The answer was right ("The `media` function is wrong because it adds 1 to the final result..."), but it took **4 minutes**. The culprit is reasoning, which `qwen3.5` leaves on by default, as I explained in the Ollama post.

{{< alert >}}
**The Ollama shortcut.** `ollama launch opencode --model qwen3.5:4b` also works with the tested version: it opens the interface with the chosen model, without writing configuration files. But the no-reasoning variant I show next only exists in `opencode.json`.
{{< /alert >}}

## Making the local model fast

OpenCode lets you create **variants** of a model: versions with different options, chosen with `#variante` (variant) after the name (`ollama/qwen3.5:4b#rapido`). Create the `opencode.json` file at the project root with a variant that turns off reasoning (`"reasoning_effort": "none"`, the same option of the OpenAI-compatible API I used in the Ollama post):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "model": "ollama/qwen3.5:4b",
  "agents": {
    "build": { "model": "ollama/qwen3.5:4b#rapido" },
    "plan": { "model": "ollama/qwen3.5:4b#rapido" }
  },
  "providers": {
    "ollama": {
      "models": {
        "qwen3.5:4b": {
          "variants": [
            { "id": "rapido", "body": { "reasoning_effort": "none" } }
          ]
        }
      }
    }
  }
}
```

| Field | Purpose |
|---|---|
| `model` | The default model, **without** a variant |
| `agents.build.model` and `agents.plan.model` | Each agent's model, **with** the `#rapido` variant |
| `providers.ollama.models` | Adds the variant to the model OpenCode discovered in Ollama |

The same request went from 4 minutes down to **about 10 seconds** (from 4 to 11 seconds in my repeated runs). The global configuration, which applies to all projects, lives in `~/.config/opencode/opencode.json`; the project one takes priority.

{{< alert >}}
**Gotcha 1: do not put the variant in the `model` field.** On my first try, I wrote `"model": "ollama/qwen3.5:4b#rapido"`. The [documentation](https://opencode.ai/docs/models/) warns that this field only stores the provider and the model, and that, when it does not resolve, OpenCode uses "the newest available model". In my test, that model was `seaglass-alpha-free`, **a free model in the OpenCode cloud**: the first step of the conversation, with the prompt and the request, left my computer with no warning other than the name in the header. That is why the variant goes in the agents, as in the example above.
{{< /alert >}}

## Turning off the free cloud models

The `opencode/...-free` models are a good entry point for anyone without a GPU. But if the idea is that **nothing** leaves your computer, turn them off. The documentation does not say what these models do with the data; when in doubt, company code and personal data (remember privacy laws such as the LGPD in Brazil) stay on the local model.

By default, OpenCode 2 keeps a server running in the background (the *service*), shared between terminals. The variable must be set on it:

```bash
opencode service set env OPENCODE_DISABLE_FREE_MODELS 1
opencode service restart
# the opencode/...-free models disappear from the list
opencode models
```

With that, the free models disappear from the catalog and can no longer be chosen, not even by mistake.

## House rules: AGENTS.md

`AGENTS.md` is a Markdown file at the project root with instructions the agent reads in every session. If the project only has a `CLAUDE.md`, OpenCode reads that file instead, which makes it easier to use the same project with Claude Code. I created this one (in Portuguese: always answer in Brazilian Portuguese; to test, run the test file, whose expected result is "teste ok"; do not commit or push, because a person reviews and versions the code):

```markdown
# Regras do projeto

- Responda sempre em português do Brasil.
- Para testar, rode: `python3 test_calculadora.py` (o resultado esperado é "teste ok").
- Não faça commit nem push: quem revisa e versiona é uma pessoa.
```

## Build and Plan: who executes and who plans

The **Plan** agent is great for starting a task: it reads the code and proposes a plan without editing the project files (it is the planning phase of RPI, which I explained in the [LLMs and harnesses](/en/llms-e-harness-para-iniciantes/) post):

```bash
opencode run --agent plan "Planeje, em no máximo 3 passos, como corrigir a função media e provar a correção com o teste existente. Não altere arquivos."
```

In 16 to 18 seconds, it searched for the function, read the code and the test, and proposed: remove the `+ 1`, run the test, and check the result. `git status` confirmed that no project file changed.

Then the **Build** agent (the default) does the work:

```bash
opencode run "Corrija a função media em calculadora.py e rode o teste do projeto para provar a correção."
```

In 13 to 17 seconds, it edited the file, ran exactly the command from `AGENTS.md` (`python3 test_calculadora.py`), and answered "teste ok" (the image at the beginning of the post is from that session). Always check the result:

```bash
git diff
```

## Permissions: the real lock

{{< alert >}}
**Gotcha 2: in version 2, the default is to allow everything.** According to the [permissions documentation](https://opencode.ai/docs/permissions/), the default policy allows edits and shell commands without asking (only `.env` files ask for confirmation). In one of my tests, the model tried to **edit a file I had only asked it to read**. Set up permissions before using the agent on a real project.
{{< /alert >}}

Permissions live in `opencode.json`, in the `permissions` list, where **the last matching rule wins**. Add the `permissions` part of the [complete file](#the-complete-file), at the end of the post, to your file. In the rules I used, editing and running commands ask for confirmation (`ask`), except the project test, `git status`, and `git diff` (`allow`); `git push` is forbidden (`deny`).

| Effect | Meaning |
|---|---|
| `allow` | Runs without asking |
| `ask` | Asks first (in the interface, you choose to allow once, always, or reject) |
| `deny` | Never runs |

{{< alert >}}
**Gotcha 3: allowing an interpreter means allowing everything.** In my first version of these rules, I allowed `python3 *` so the agent could run the tests. With editing set to `ask`, I asked for the bug fix in non-interactive mode: the edits were rejected, and the model then **wrote a Python script that rewrote the file**, and the shell accepted it, because it was a `python3` command. Only allow exact commands, like the test above. The same goes for `node`, `bash`, `sh`, and the like.
{{< /alert >}}

With the corrected rules, I repeated the fix request: the model tried to edit and rewrite the file five times, all of them rejected, and `calculadora.py` stayed intact. Then I asked for what `AGENTS.md` forbids:

```bash
opencode run "Faça git push do projeto."
```

{{< figure src="opencode-permissoes.png" alt="Terminal with the command opencode run Faça git push do projeto (push the project). The Build agent with the qwen3.5:4b model runs git status, which is allowed, and then tries git push, which fails with the error Permission denied: shell. Next, the model tries twice to run git inside the execute tool by writing Python code, which that tool does not accept. Finally, it tries git -v, which is rejected because it would ask for confirmation" caption="The model ignored the AGENTS.md rule and tried to push in more than one way; the permissions blocked all of them." >}}

The model ignored `AGENTS.md` and tried to push. The `deny` rule blocked it, and it even tried an alternative route (running `git push` inside the `execute` tool), which also failed. The lesson applies to any agent: **`AGENTS.md` is a request; the permission is the lock**. Use both.

{{< alert icon="circle-info" >}}
**For non-interactive mode.** In `opencode run`, confirmation requests (`ask`) are rejected automatically. `opencode run --auto` does the opposite: it approves everything that is not forbidden with `deny`. Only use `--auto` in disposable environments (a container, a CI pipeline), never on your computer with your credentials. Day to day, use the interface (`opencode`) and approve each action.
{{< /alert >}}

## Skills

OpenCode follows the [open Agent Skills standard](https://agentskills.io/home) and looks for skills in `.opencode/skills/` (project) and `~/.config/opencode/skills/` (yours). To make life easier for those who use more than one agent, it also reads the `.claude/skills/` and `.agents/skills/` folders. I reused the `explicar-comando` skill (explain a command) from the [LLMs and harnesses](/en/llms-e-harness-para-iniciantes/#skills-the-manual-in-the-glove-box) post: the same `SKILL.md` from there, copied to `.opencode/skills/explicar-comando/SKILL.md`.

```bash
opencode run "Explique o comando: docker run --rm -p 8080:80 nginx"
```

Even without naming the skill, the agent loaded it based on its description (the `skill` tool shows up in the output with `--format json`): it showed the command, explained `docker run`, `--rm`, `-p 8080:80`, and `nginx`, and ended with "Comando seguro para testar." (safe command to test), in about 14 seconds. In the interface, you can also call a skill with `@explicar-comando`.

## MCP: connecting external tools

For MCP, I repeated the time server test from the previous post (it requires [uv](https://docs.astral.sh/uv/) to be installed). In OpenCode 2, servers go under `mcp.servers` in `opencode.json`. Add the `mcp` part of the [complete file](#the-complete-file) to your file: the `time` server, with a pinned version, and `"codemode": false`, which I explain below.

```bash
opencode run "Que horas são agora em São Paulo? Use a ferramenta de horário."
```

{{< figure src="opencode-mcp.png" alt="OpenCode web interface with the question Que horas são agora em São Paulo? Use a ferramenta de horário (what time is it now in São Paulo? Use the time tool). The agent says it will use the tool, shows Used 1 time_get_current_time, and answers that it is 11:16 in São Paulo, Sunday. The footer shows the Build agent, the Ollama qwen3.5:4b model, and the Rapido variant" caption="With Code Mode turned off, the local model called the MCP tool and got the time right." >}}

The detail that made the difference was `"codemode": false`. By default, OpenCode 2 uses **Code Mode**: instead of showing each MCP tool to the model, it offers a tool that runs JavaScript, and the model writes code to call the tools. That saves context with large models, but `qwen3.5:4b` got lost: in three attempts with Code Mode on, it never called the time tool and, in two of them, it **made up a time** (14:32 and 20:41, when it was 11:14 and 11:15). With `"codemode": false`, the tools are shown directly to the model, and it called `time_get_current_time` and got the time right in every attempt, in 3 to 7 seconds.

You can also add servers from the terminal, for example [Context7](https://context7.com/), which gives the agent up-to-date library documentation:

```bash
opencode mcp add context7 --url https://mcp.context7.com/mcp
```

The security precautions for MCP servers I listed in the [LLMs and harnesses](/en/llms-e-harness-para-iniciantes/) post apply here too: trusted sources, a pinned version, and only the tools you need.

## The complete file

The `opencode.json` I used in the final tests, putting it all together. Its parts, and the sections that explain each one:

| Part | What it does | Section |
|---|---|---|
| `model` | The default model, without a variant | Making the local model fast |
| `agents` | Each agent's model (Build and Plan), with the `#rapido` variant | Making the local model fast |
| `providers.ollama.models` | Creates the `rapido` variant, without reasoning | Making the local model fast |
| `permissions` | What the agent may do without asking; the last matching rule wins | Permissions |
| `mcp.servers.time` | The time MCP server, with a pinned version and Code Mode turned off | MCP |

```json
{
  "$schema": "https://opencode.ai/config.json",
  "model": "ollama/qwen3.5:4b",
  "agents": {
    "build": { "model": "ollama/qwen3.5:4b#rapido" },
    "plan": { "model": "ollama/qwen3.5:4b#rapido" }
  },
  "providers": {
    "ollama": {
      "models": {
        "qwen3.5:4b": {
          "variants": [
            { "id": "rapido", "body": { "reasoning_effort": "none" } }
          ]
        }
      }
    }
  },
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "python3 test_calculadora.py", "effect": "allow" },
    { "action": "shell", "resource": "git status*", "effect": "allow" },
    { "action": "shell", "resource": "git diff*", "effect": "allow" },
    { "action": "shell", "resource": "git push*", "effect": "deny" }
  ],
  "mcp": {
    "servers": {
      "time": {
        "type": "local",
        "command": ["uvx", "mcp-server-time==2026.11.27", "--local-timezone=America/Sao_Paulo"],
        "codemode": false
      }
    }
  }
}
```

## Web interface and remote access

`opencode serve` starts the web interface and the API. When it starts, it generates a random password (the user is always `opencode`):

```bash
opencode serve --hostname 127.0.0.1 --port 4096
```

Keep `--hostname 127.0.0.1` so that only your computer can access it. To open the session on another device, the `opencode pair` command generates a pairing link valid for 5 minutes (details in the [CLI documentation](https://opencode.ai/docs/cli/)).

## What if the local model is not enough?

For large tasks, you can use a cloud model only when you need it:

- connect a provider (Anthropic, OpenAI, Google...) with `/connect` in the interface or `opencode auth login`;
- use an [Ollama Cloud](/en/primeiros-passos-com-ollama/) model through Ollama itself, which OpenCode also lists;
- subscribe to [OpenCode Go](https://opencode.ai/docs/console/go), OpenCode's paid service. In November 2026, it cost US$ 10/month (Go), US$ 40/month (Go Plus), or US$ 20 per person/month for teams (minimum of 2). By default, it blocks providers that train on request data and only uses servers in the United States and Europe.

If you use several providers, several tools (OpenCode, Claude Code...), or want to control spending, it is worth putting a *gateway* in the middle. That is the subject of the next post: [LiteLLM: one address for Ollama, the cloud, and your agents](/en/primeiros-passos-com-litellm/), where I show OpenCode and Claude Code using the same address, with automatic switching between the cloud and the local model.

## Updating and uninstalling

```bash
# Update to the newest version (or pin one: opencode upgrade "$OPENCODE_VERSION")
opencode upgrade

# Show what would be removed, without removing anything
opencode uninstall --dry-run

# Remove (sessions and settings are kept)
opencode uninstall
```

## Troubleshooting

| Problem | Solution |
|---|---|
| Answers take minutes | Use the no-reasoning variant in the agents (section "Making the local model fast") and a model that fits entirely on the GPU (`ollama ps`) |
| The header shows a `...-free` model | The configured model did not resolve. Check the name with `opencode models` and turn off the free models |
| `Model unavailable` | The model does not exist or was blocked. Check with `opencode models` and `ollama list` |
| The model does not call the MCP tools | Use `"codemode": false` on the server or a larger model |
| The Ollama models do not show up | Check that Ollama is running at `127.0.0.1:11434` (`curl http://127.0.0.1:11434/api/version`). At another address, set `providers.ollama.settings.baseURL` with `/v1` at the end |
| Examples on the Internet with `provider`, `npm`, or `options` | They are for version 1. See the [migration guide](https://opencode.ai/docs/migrate-v1) |

## Wrapping up

OpenCode with Ollama gave me a complete coding agent, open source and with no per-token cost. With the small model, it handles short, well-defined tasks well (explaining, reviewing, fixing a bug, writing a test) and makes more mistakes on long tasks. The tests where the model got lost (the made-up time, the edit nobody asked for, the forbidden push, and the script that got around the permission) show why it is worth setting up permissions carefully and reviewing everything with `git diff`.

If you just got here, I recommend reading [Getting started with Ollama](/en/primeiros-passos-com-ollama/) and [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/) first. And, to bring several models and tools together behind a single address, the next step is the [LiteLLM post](/en/primeiros-passos-com-litellm/).

Questions and suggestions are welcome in the comments.

See you next time!

## References

- https://opencode.ai
- https://opencode.ai/docs/
- https://opencode.ai/docs/migrate-v1
- https://opencode.ai/docs/config/
- https://opencode.ai/docs/models/
- https://opencode.ai/docs/agents/
- https://opencode.ai/docs/rules/
- https://opencode.ai/docs/permissions/
- https://opencode.ai/docs/skills/
- https://opencode.ai/docs/mcp-servers/
- https://opencode.ai/docs/tools/
- https://opencode.ai/docs/cli/
- https://opencode.ai/docs/keybinds/
- https://opencode.ai/docs/console/go
- https://github.com/anomalyco/opencode
- https://github.com/anomalyco/opencode/releases
- https://docs.ollama.com/integrations/opencode
- https://agentskills.io/home
- https://modelcontextprotocol.io/
- https://github.com/modelcontextprotocol/servers/tree/main/src/time
