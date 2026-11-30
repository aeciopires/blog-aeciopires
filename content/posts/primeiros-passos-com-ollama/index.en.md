---
title: "Getting started with Ollama: AI on your own computer (Ubuntu and macOS)"
slug: "primeiros-passos-com-ollama"
date: 2026-11-29T09:31:25-03:00
lastmod: 2026-11-30T02:37:47-03:00
draft: false
categories: ["ia", "tutoriais"]
tags: ["ia", "ollama", "llm", "linux"]
description: "How to install, configure, and use Ollama to run AI models on Ubuntu and macOS, pick the right model, and when Ollama Cloud is worth it."
sourceHash: "3950215248d098fa"
---

{{< alert icon="circle-info" >}}
**Updated on:** November 30, 2026
{{< /alert >}}

{{< figure src="feature.png" alt="Ubuntu 26.04 terminal with three commands: ollama -v, which answers ollama version is 0.40.19; ollama run qwen3.5:4b with the --think=false option, which explains in one sentence, in Portuguese, what a container is; and ollama ps, which shows the qwen3.5:4b model using 3.1 GB and running 100% on the GPU" caption="A conversation with a model running on my laptop, with no Internet connection and without paying anything for it." >}}

Hello!

Since I started my MBA in Software Engineering with AI (I mentioned it in the post [Getting started with LangChain](/en/primeiros-passos-com-langchain/)), I have been using AI assistants every day. One situation kept repeating itself: my subscription tokens ran out in the middle of a task, and I was stuck waiting for the limit to reset. Also, not everything I write should leave my computer, and there is not always an Internet connection around.

That is how I started using [Ollama](https://ollama.com), an open source tool (MIT license) that downloads and runs open large language models (LLMs) **on your own computer**. In this post, I show how to install, configure, and use Ollama on Ubuntu (22.04, 24.04, and 26.04, amd64) and on macOS (Apple Silicon and Intel), how to choose a model that fits your machine, and when the paid cloud service is worth it.

This post is for beginners. If you already know what an LLM is, you can jump straight to the [installation](#installing-on-ubuntu-2204-2404-and-2604).

{{< ambiente-teste >}}

## Understanding the concepts through analogies

Before the commands, it is worth understanding the terms you will see. These analogies helped me:

| Concept | Analogy |
|---|---|
| **Model (LLM)** | An already trained "brain," saved in a large file (from 1 GB to hundreds of GB). Each model is good at different things, like professionals from different fields. |
| **Ollama** | A music player: you choose the "record" (model), it downloads and "plays" (runs) it, and any program can request a song through the API. |
| **Parameters (e.g., 4b)** | The number of "connections" in the brain, in billions. More parameters usually mean better answers, but they need more memory and are slower. |
| **Quantization (e.g., `Q4_K_M`)** | Like an MP3 compared to a CD: the file gets much smaller, with little loss of quality. |
| **GPU and VRAM** | A small and very fast workbench. If the model fits entirely on it, the answer comes out fast. |
| **CPU and RAM** | The warehouse: it holds much more, but fetching things from it is slower. A model larger than the VRAM is split between the workbench and the warehouse. |
| **Context (tokens)** | The size of the meeting table: how much text (conversation, code, files) the model can "see" at once. A bigger table takes more memory. |
| **Token** | A piece of a word. In English, a word is usually 1 to 2 tokens. |
| **Thinking (reasoning)** | The "draft" some models write before answering. It improves hard answers, but takes longer. |
| **Tools** | The model's "hands": the ability to ask a program to perform actions (read files, run commands, search the web). Agents need this. |

## How the pieces fit together

{{< mermaid >}}
flowchart LR
  voce(["You"])
  subgraph pc["Your computer"]
    cli["Terminal<br/>ollama run"]
    apps["Programs and agents<br/>(curl, Python, Claude Code, OpenCode)"]
    servidor["Ollama server<br/>127.0.0.1:11434"]
    modelos[("Downloaded models<br/>(GGUF files)")]
    hw["GPU (VRAM) or CPU (RAM)"]
  end
  biblioteca[("ollama.com/library<br/>model library")]
  nuvem[("Ollama Cloud<br/>(optional, with an account)")]

  voce --> cli
  voce --> apps
  cli --> servidor
  apps -->|"Native, OpenAI, and Anthropic APIs"| servidor
  servidor <--> modelos
  servidor --> hw
  servidor -->|"ollama pull"| biblioteca
  servidor -.->|"-cloud models"| nuvem
{{< /mermaid >}}

In short: Ollama is a **server** that keeps running in the background at `127.0.0.1:11434` (only your machine can reach it). The `ollama` command in the terminal, your scripts, and coding agents talk to this server. It loads the model on the GPU (if there is a compatible one) or on the CPU and returns the answer.

## What you need

| Item | Ubuntu (amd64) | macOS |
|---|---|---|
| System | 22.04, 24.04, or 26.04 | macOS 14 (Sonoma) or newer |
| GPU (optional, but recommended) | NVIDIA with driver 550 or newer, or AMD with ROCm v7 | Apple Silicon (M1 and later) uses the GPU through Metal; Intel Macs use the CPU only |
| Memory | 8 GB of RAM for small models; 16 GB or more is much better | 8 GB of unified memory for small models; 16 GB or more is much better |
| Disk | About 5 GB for Ollama and a small model | Same |

It also works without a GPU, just slower. To check the NVIDIA GPU and the driver version on Ubuntu:

```bash
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv
```

On my laptop (the machine is in the "Test environment" box at the beginning of the post), the output was:

```text
name, memory.total [MiB], driver_version
NVIDIA GeForce RTX 3050 6GB Laptop GPU, 6144 MiB, 595.99.02
```

{{< alert icon="circle-info" >}}
The Ollama documentation requires **compute capability 5.0 or higher and driver 550 or newer** for NVIDIA GPUs (cards with compute capability from 5.0 to 6.2 need driver 570 or newer). Check your card on the [CUDA GPUs](https://developer.nvidia.com/cuda-gpus) page and the full list in [Ollama's GPU support](https://docs.ollama.com/gpu). With an older driver, Ollama still works, but only on the CPU.
{{< /alert >}}

## Installing on Ubuntu (22.04, 24.04, and 26.04)

The official way is the Ollama install script. It downloads the program to `/usr/local`, creates the `ollama` system user, and a systemd service that starts with the computer.

**1. Install the dependencies.** The current installer downloads a `.tar.zst` file and **fails** if the `zstd` package is not installed (I tested it on all three Ubuntu versions and the error is the same):

```bash
sudo apt update
sudo apt install -y curl zstd
```

**2. Download and read the script before running it.** I recommend this habit for any `curl ... | sh` command, since it will run with `sudo`:

```bash
curl -fsSL https://ollama.com/install.sh -o install-ollama.sh
less install-ollama.sh
```

**3. Run the script:**

```bash
sh install-ollama.sh
```

If you prefer the one-line command from the [official documentation](https://docs.ollama.com/linux), it does exactly the same thing:

```bash
curl -fsSL https://ollama.com/install.sh | sh
```

{{< figure src="instalacao-ubuntu.png" alt="Output of the Ollama install script on Ubuntu 26.04: first an error saying this version requires zstd; after installing zstd, the messages Installing ollama to /usr/local, Downloading ollama-linux-amd64.tar.zst, The Ollama API is now available at 127.0.0.1:11434, and Install complete" caption="Test in an Ubuntu 26.04 container: without zstd, the installer stops with an error; after installing it, the installation finishes normally. The GPU warning shows up because the container has no GPU; on a machine with the NVIDIA driver installed, the message is NVIDIA GPU installed." >}}

**4. Check the installation:**

```bash
ollama -v
systemctl status ollama --no-pager
```

The expected output of the first command looks like `ollama version is 0.40.19` (the tested version, shown in the box at the beginning of the post). The second command should show the service as `active (running)`.

To pin a specific version (useful to repeat the same installation on several machines), use the `OLLAMA_VERSION` variable:

```bash
curl -fsSL https://ollama.com/install.sh | OLLAMA_VERSION=0.40.19 sh
```

{{< alert icon="lightbulb" >}}
**NVIDIA card:** if the driver is already installed (`nvidia-smi` works), the script detects the GPU and installs nothing else. If it finds an NVIDIA card without a driver, it tries to install the CUDA driver from the NVIDIA repository. On Ubuntu, I prefer to install the driver first, using the "Software & Updates" app ("Additional Drivers" tab) or `sudo ubuntu-drivers install`, and only then run the Ollama installer.
{{< /alert >}}

## Installing on macOS (Apple Silicon and Intel)

On macOS, Ollama is an app with an icon in the menu bar. The method described in the [official documentation](https://docs.ollama.com/macos) is:

1. Download the `Ollama.dmg` file from [ollama.com/download](https://ollama.com/download).
2. Open the file and drag Ollama to the **Applications** folder.
3. Open Ollama. On the first run, it asks for permission to create the `ollama` command link in `/usr/local/bin`. Accept it.

There are also two alternatives from the terminal:

```bash
# Official script (the same one as on Linux; on macOS, it installs the app in /Applications)
curl -fsSL https://ollama.com/install.sh | sh

# Homebrew (official ollama-app cask, requires macOS 14 or newer)
brew install --cask ollama-app
```

After installing, open Terminal and check:

```bash
ollama -v
```

{{< alert icon="circle-info" >}}
**Apple Silicon vs. Intel:** on Macs with an M1, M2, M3, M4, or newer chip, Ollama uses the GPU through Metal and the unified memory (RAM and VRAM are the same memory). On Intel Macs, it uses **only the CPU**, so prefer small models. Ollama on macOS updates itself and starts with your session. To change that, search for "Login Items" in System Settings and turn Ollama off under "Allow in the Background."
{{< /alert >}}

## First conversation

With Ollama installed, download a model and talk to it. I started with `qwen3.5:4b` (3.3 GB), which understands Portuguese and English, fits on a 6 GB GPU, and also runs on the CPU alone (more slowly):

```bash
# Download the model (only the first time)
ollama pull qwen3.5:4b

# Chat in interactive mode (type /bye to exit)
ollama run qwen3.5:4b
```

Inside interactive mode, besides asking questions, you can use commands that start with `/`: `/?` shows the help, `/set think` and `/set nothink` turn reasoning on and off, and `/bye` exits.

You can also ask a single question straight from the terminal (I wrote the prompts in Portuguese; ask in your own language):

```bash
ollama run qwen3.5:4b --think=false "Explique em pt-BR, em até 3 frases, a diferença entre ENTRYPOINT e CMD em um Dockerfile."
```

{{< alert icon="lightbulb" >}}
**Why `--think=false`?** `qwen3.5` is a model with reasoning (*thinking*) turned on by default. In my first test, without this option, it spent more than 2 minutes writing its "draft" (thousands of tokens) before answering a simple question. With `--think=false`, the answer came in about 5 seconds. Leave reasoning on for hard problems (logic, math, debugging) and off for direct questions. The `--hidethinking` option only **hides** the draft; the model keeps thinking (and taking its time).
{{< /alert >}}

An important detail: in the answer to the test above, the model said that `CMD` is overridden by `docker run --entrypoint`, which is **wrong** (`--entrypoint` overrides `ENTRYPOINT`; `CMD` is overridden by the arguments passed after the image name). Small models make mistakes more often than large ones. **Always check** the answer, especially commands and code, before using it.

## Everyday commands

| What to do | Command |
|---|---|
| Download or update a model | `ollama pull qwen3.5:4b` |
| Chat | `ollama run qwen3.5:4b` |
| List downloaded models | `ollama list` |
| See the models loaded in memory (and whether they are on the GPU or the CPU) | `ollama ps` |
| See model details (context, capabilities, license) | `ollama show qwen3.5:4b` |
| Unload a model from memory | `ollama stop qwen3.5:4b` |
| Remove a model from disk | `ollama rm qwen3.5:4b` |
| Help | `ollama --help` and `ollama run --help` |

`ollama ps` is the command I use the most. The `PROCESSOR` column shows where the model is running:

{{< figure src="ollama-ps.png" alt="Output of the ollama ps command in three situations on the laptop with a 6 GB RTX 3050: with a 4096-token context, the qwen3.5:4b model uses 3.1 GB and runs 100% on the GPU; with a 32768-token context, it uses 3.7 GB and still runs 100% on the GPU; with a 65536-token context, it uses 4.6 GB and is split into 4% CPU and 96% GPU" caption="The same model with three context sizes: the bigger the \"meeting table,\" the more memory it uses." >}}

- `100% GPU`: the model fit entirely on the graphics card. This is the fastest scenario (on my laptop, about 47 tokens per second with `qwen3.5:4b`).
- `100% CPU`: no compatible GPU (or no driver). It works, but it is much slower.
- Something like `4%/96% CPU/GPU`: the model did not fit entirely in VRAM, and part of it stayed in RAM. The more on the GPU, the better.

Models are stored in `/usr/share/ollama/.ollama/models` on Linux and in `~/.ollama/models` on macOS.

## Choosing the right model

The model library is at [ollama.com/library](https://ollama.com/library) (and at [ollama.com/search](https://ollama.com/search), with filters such as *tools*, *thinking*, and *vision*). Each model comes in several sizes, called **tags**: `qwen3.5:0.8b`, `qwen3.5:4b`, `qwen3.5:9b`, and so on. Choosing well is what separates a good experience from a frustrating one. I follow four questions:

**1. What will I use it for?** Chat and explanations, programming, translation, coding agents, or images (*vision*) call for different models.

**2. Does it fit on my machine?** Rule of thumb: the download size, plus 20% to 50% for the context, must fit in the GPU's VRAM (or in the Mac's unified memory). If it does not fit, Ollama splits it between GPU and CPU, and it gets slower. On the CPU, the limit is the free RAM.

| Available memory (VRAM or unified memory) | Model size that usually fits well |
|---|---|
| No GPU, 8 GB of RAM | Up to ~2 GB (e.g., `qwen3.5:0.8b`, `qwen3.5:2b`) |
| 6 to 8 GB | Up to ~4 GB (e.g., `qwen3.5:4b`, `translategemma:4b`) |
| 12 to 16 GB | Up to ~8 GB (e.g., `qwen3.5:9b`, `gemma4:12b`) |
| 24 GB or more | Up to ~20 GB (e.g., `gpt-oss:20b`, `qwen3-coder:30b`) |

**3. Does it have the capabilities I need?** For agents (Claude Code, OpenCode), the model needs the `tools` capability. Check it with `ollama show MODELO`, in the `Capabilities` section.

**4. Does the license allow my use?** `ollama show` and the model page show the license (Apache 2.0, MIT, custom terms, etc.). Read it before using the model at work.

The models I tested or recommend to get started (sizes from the Ollama library in November 2026):

| Use | Model | Download | Notes |
|---|---|---|---|
| Modest machines, quick tests | `qwen3.5:0.8b` | 1.2 GB | Fast, but makes a lot of mistakes (in my comparison, it got 1 of 3 commands right) |
| Chat, explanations, and short code in Portuguese and English | `qwen3.5:4b` | 3.3 GB | tools, thinking, and vision; fits on a 6 GB GPU |
| Better chat quality (slower) | `qwen3.5:9b` | 6.6 GB | tools, thinking, and vision |
| Translation (55 languages) | `translategemma:4b` | 3.3 GB | From Google, built only for translation, with its own prompt format (see the model page) |
| Google's general-purpose model | `gemma4:12b` | 7.7 GB | Text and images, context of up to 256 thousand tokens |
| Coding agents | `qwen3-coder:30b` or `north-mini-code-1.0` | 19 GB | *Mixture-of-Experts* models: 30 billion parameters, but only ~3 billion active per token |
| Reasoning, OpenAI's open-weight model | `gpt-oss:20b` | 14 GB | Needs 16 GB or more |

{{< alert icon="lightbulb" >}}
**The Mixture-of-Experts (MoE) analogy:** it is a company with 30 specialists where each question is answered by only 3 of them. The company takes up a large building (memory), but the work on each answer is done by a small team (speed). That is why MoE models remain usable even when part of them stays in RAM.
{{< /alert >}}

Finally, the best model is the one that solves **your** problem. Test two or three candidates with your own questions. In the post [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/), I show how to compare models automatically with promptfoo and Ollama.

## Configuring Ollama

### Context size

This is the setting that makes the biggest difference. According to the [context length documentation](https://docs.ollama.com/context-length), Ollama picks the default context based on VRAM: **4 thousand tokens** with less than 24 GB, 32 thousand from 24 to 48 GB, and 256 thousand with 48 GB or more. On my laptop, the log confirmed it: `default_num_ctx=4096`.

Which context to use (this table is the reference for the other posts in this series):

| Use | Context (tokens) | On my laptop, with `qwen3.5:4b` |
|---|---|---|
| Short questions and chat | `4096` (the default with less than 24 GB of VRAM) | 100% on the GPU |
| Pasting large files, long conversations | `32768` | 100% on the GPU |
| Coding agents (Claude Code, OpenCode) | `65536` or more, as the [Ollama documentation](https://docs.ollama.com/integrations/opencode) recommends | 4% on the CPU and 96% on the GPU, slower |

Four thousand tokens are enough for short questions, but too little to paste a large file or to use agents. A larger context uses more memory, as the `ollama ps` image above showed. These are the most useful server variables (*flash attention* and context quantization help save memory):

| Variable | Example | What it does |
|---|---|---|
| `OLLAMA_CONTEXT_LENGTH` | `32768` | Default context, in tokens |
| `OLLAMA_FLASH_ATTENTION` | `1` | Turns on *flash attention*, which reduces the memory used by the context |
| `OLLAMA_KV_CACHE_TYPE` | `q8_0` | Quantizes the context: `f16` (default), `q8_0` (about half the memory), or `q4_0` (about 1/4). Requires *flash attention* |
| `OLLAMA_KEEP_ALIVE` | `10m` | How long the model stays in memory after the last use (default: 5 minutes; `-1` keeps it loaded, `0` unloads it right away) |
| `OLLAMA_HOST` | `127.0.0.1:11434` | Server address and port (default: only your machine) |
| `OLLAMA_MODELS` | `/dados/ollama/models` | Folder where models are stored |

**On Ubuntu**, the variables go in the systemd service:

```bash
sudo systemctl edit ollama
```

In the editor that opens, add the lines below between the indicated comments, then save and close:

```ini
[Service]
Environment="OLLAMA_CONTEXT_LENGTH=32768"
Environment="OLLAMA_FLASH_ATTENTION=1"
Environment="OLLAMA_KV_CACHE_TYPE=q8_0"
```

Then restart the service and check the log:

```bash
sudo systemctl daemon-reload
sudo systemctl restart ollama
journalctl -u ollama --no-pager | grep "server config" | tail -1
```

**On macOS**, use `launchctl` and restart the Ollama app (quit it from the menu bar and open it again):

```bash
launchctl setenv OLLAMA_CONTEXT_LENGTH 32768
launchctl setenv OLLAMA_FLASH_ATTENTION 1
launchctl setenv OLLAMA_KV_CACHE_TYPE q8_0
```

To change the context for a single conversation only, without touching the server, use `/set parameter num_ctx 32768` inside `ollama run`.

{{< alert >}}
**Security:** do not change `OLLAMA_HOST` to `0.0.0.0` unless you need to. The Ollama API **has no authentication**: anyone on the same network could use your models (and your GPU). If you need to access it from another machine, prefer an SSH tunnel (`ssh -L 11434:127.0.0.1:11434 usuario@servidor`).
{{< /alert >}}

### Creating your own model with a Modelfile

A **Modelfile** is a "recipe" that starts from an existing model and saves your preferences: the system instruction (the "personality"), the context, and the temperature (the lower, the more predictable). It is like ordering a dish "the usual way" without repeating the details every time. Create the `Modelfile` file (my example asks for answers in Brazilian Portuguese):

```dockerfile
FROM qwen3.5:4b
PARAMETER num_ctx 32768
PARAMETER temperature 0.3
SYSTEM """Você é um assistente de DevOps. Responda sempre em português do Brasil, de forma curta e com exemplos de comando quando fizer sentido."""
```

Create the model and use it:

```bash
ollama create assistente-devops -f Modelfile
ollama run assistente-devops --think=false "Como vejo os containers em execução?"
```

{{< figure src="modelfile.png" alt="Terminal showing the ollama create assistente-devops command ending with success, ollama list with the assistente-devops:latest and qwen3.5:4b models, and the assistant's answer, in Portuguese, explaining the docker ps and docker ps -a commands" caption="The assistente-devops model reuses the qwen3.5:4b files (it does not download them again) and already answers in the format I asked for." >}}

The new model takes up almost no disk space, because it reuses the `qwen3.5:4b` files. To see the recipe of any model: `ollama show assistente-devops --modelfile`. The full reference is in the [Modelfile documentation](https://docs.ollama.com/modelfile).

## Using the API

The Ollama server has three APIs at the same address: the [native one](https://docs.ollama.com/api/introduction), one [compatible with OpenAI](https://docs.ollama.com/api/openai-compatibility), and one [compatible with Anthropic](https://docs.ollama.com/api/anthropic-compatibility). In practice, many programs built for ChatGPT or Claude work with Ollama just by changing the address. The examples below use `jq` to show only the text of the answer (`sudo apt install -y jq` or `brew install jq`):

```bash
# Server version
curl -s http://127.0.0.1:11434/api/version

# Native API
curl -s http://127.0.0.1:11434/api/chat -d '{
  "model": "qwen3.5:4b",
  "think": false,
  "stream": false,
  "messages": [{"role": "user", "content": "Responda em uma frase: o que é um container?"}]
}' | jq -r .message.content

# OpenAI-compatible API
curl -s http://127.0.0.1:11434/v1/chat/completions -H 'Content-Type: application/json' -d '{
  "model": "qwen3.5:4b",
  "reasoning_effort": "none",
  "messages": [{"role": "user", "content": "Diga olá em uma frase curta."}]
}' | jq -r '.choices[0].message.content'
```

In the native API, reasoning is turned off with `"think": false`; in the OpenAI-compatible one, with `"reasoning_effort": "none"`. Without it, the same "hello" from the last example used 1,664 tokens in my test, almost all of them for reasoning.

## What about coding agents?

Ollama works with several coding agents (Claude Code, OpenCode, Codex, among others). The `ollama launch` command configures and opens these tools already pointing to Ollama:

```bash
# Interactive menu to choose the tool and the model
ollama launch

# List of supported integrations
ollama launch --help
```

Agents need a model with the `tools` capability and much more context than the default (see the table in [Context size](#context-size)). What an agent (and a *harness*) is, how to choose one, and how to use skills and MCP with local models are covered in the post [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/), where I show the tests I ran with Claude Code and Ollama. Later, I wrote a step-by-step guide to [OpenCode](/en/primeiros-passos-com-opencode/), an open source coding agent that finds the Ollama models by itself.

## Ollama Cloud: when your computer cannot handle it

Some models do not fit on any home computer: `gpt-oss:120b`, for example, is 65 GB, and others go beyond hundreds of GB. For these cases, Ollama offers [Ollama Cloud](https://docs.ollama.com/cloud): the models run on Ollama's servers, but you use the **same commands and the same API**. It is like renting an industrial kitchen for a big dinner and still using your own recipes.

### Plans and prices

In November 2026, the [pricing page](https://ollama.com/pricing) showed the plans below (in US dollars; always check the page before subscribing, because prices and limits change):

| Plan | Price | What it includes |
|---|---|---|
| Pay as you go | US$ 0 | Pay per token used on cloud models, no subscription; up to 3 concurrent requests |
| Pro | US$ 20/month or US$ 200/year | US$ 60 in usage credits per month, access to larger models; up to 3 concurrent requests |
| Max | US$ 100/month | US$ 300 in credits per month, early access to new models; up to 10 concurrent requests |
| Team | US$ 500/month (early access) | Unlimited users, US$ 1,000 in credits per month shared across the team, centralized administration |
| Enterprise | Custom | Contact the sales team |

Some important details from the same page:

- **Local** models remain unlimited and free on every plan.
- Included credits renew every month and **do not roll over**.
- Prices are per million tokens and vary by model. Examples from the table: `gpt-oss:120b` at US$ 0.15 for input and US$ 0.60 for output; `gemma4` at US$ 0.14 and US$ 0.40. There is a discount outside peak hours (outside 12:00 to 18:00 UTC on weekdays and all day on weekends).

### How to use it

```bash
# Sign in to your ollama.com account (opens the browser to authorize)
ollama signin

# Use a cloud model: the -cloud (or :cloud) suffix means it runs on Ollama's servers
ollama run gpt-oss:120b-cloud

# Sign out
ollama signout
```

The models available in the cloud are listed at [ollama.com/search?c=cloud](https://ollama.com/search?c=cloud). To call the cloud API directly, without local Ollama, create a key at [ollama.com/settings/keys](https://ollama.com/settings/keys) and export it without saving it to files:

```bash
read -r -s -p "OLLAMA_API_KEY: " OLLAMA_API_KEY && export OLLAMA_API_KEY

curl -s https://ollama.com/api/chat \
  -H "Authorization: Bearer $OLLAMA_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gemma4:31b",
    "messages": [{"role": "user", "content": "Why is the sky blue?"}],
    "stream": false
  }' | jq -r .message.content
```

### Privacy and how to turn the cloud off

According to the [cloud documentation](https://docs.ollama.com/cloud) and the pricing page, Ollama processes prompts and responses only to serve the requests, **does not store them or use them to train models**, and the servers are mainly in the United States (with possible use of capacity in Europe). Even so, my rule is simple: sensitive data, secrets, and personal information (remember privacy laws such as Brazil's LGPD) stay on local models.

If you want to make sure nothing leaves your machine, turn off the cloud features with `OLLAMA_NO_CLOUD=1` (in `systemctl edit ollama` on Linux, or with `launchctl setenv` on macOS) and restart Ollama. This also turns off the [web search API](https://docs.ollama.com/capabilities/web-search), another feature that requires an account.

### Local or cloud?

| Situation | My choice |
|---|---|
| Sensitive data, no Internet, learning, and testing | Local |
| Short and well-defined tasks (explain, review, translate) | Local |
| A model too large for your machine, agents with long tasks | Cloud |
| Occasional use of large models | Pay as you go |
| Daily use with agents | Pro or Max, after measuring your usage |

And you do not have to pick only one: in the [LiteLLM](/en/primeiros-passos-com-litellm/) post, I show how to use a cloud model with the local model as a spare, switching automatically when the cloud fails.

## Updating

- **Ubuntu:** run the installer again (`curl -fsSL https://ollama.com/install.sh | sh`). Downloaded models are kept.
- **macOS:** the app updates itself (or `brew upgrade --cask ollama-app`, if you installed it with Homebrew).
- **Models:** `ollama pull MODELO` downloads only what changed.

What's new in each version is in the [Ollama releases on GitHub](https://github.com/ollama/ollama/releases).

## Troubleshooting

| Symptom | Likely cause and solution |
|---|---|
| `ERROR: This version requires zstd for extraction` | The `zstd` package is missing: `sudo apt install -y zstd` and run the installer again |
| `ollama ps` shows `100% CPU` with an NVIDIA GPU | Old driver (older than 550) or no driver. Check it with `nvidia-smi` and look for the `inference compute` line in `journalctl -u ollama` |
| The GPU disappears after suspending the laptop | A known NVIDIA driver issue on Linux. The documentation suggests `sudo rmmod nvidia_uvm && sudo modprobe nvidia_uvm` and then `sudo systemctl restart ollama` |
| `Error: could not connect to ollama server` | The server is not running: `sudo systemctl start ollama` (Ubuntu) or open the app (macOS) |
| Very slow answers | The model did not fit on the GPU (see `PROCESSOR` in `ollama ps`), the context is too large, or reasoning is on. Use a smaller model, reduce the context, or use `--think=false` |
| The model "forgets" the beginning of the conversation or of a file | The default context (4 thousand tokens) is small. Increase `OLLAMA_CONTEXT_LENGTH` |
| The agent does not edit files or run commands | The model lacks the `tools` capability or the context is too small for agents (see [Context size](#context-size)) |

## Uninstalling

**Ubuntu** (commands from the [official documentation](https://docs.ollama.com/linux)):

```bash
sudo systemctl stop ollama
sudo systemctl disable ollama
sudo rm /etc/systemd/system/ollama.service
sudo rm -r $(which ollama | tr 'bin' 'lib')
sudo rm $(which ollama)
sudo userdel ollama
sudo groupdel ollama
sudo rm -r /usr/share/ollama
```

**macOS** (quit Ollama from the menu bar first; commands from the [official documentation](https://docs.ollama.com/macos)):

```bash
sudo rm -rf /Applications/Ollama.app
sudo rm /usr/local/bin/ollama
rm -rf ~/Library/Application\ Support/Ollama
rm -rf ~/Library/Saved\ Application\ State/com.electron.ollama.savedState
rm -rf ~/Library/Caches/com.electron.ollama/
rm -rf ~/Library/Caches/ollama
rm -rf ~/Library/WebKit/com.electron.ollama
rm -rf ~/.ollama
```

The last command also deletes all downloaded models.

## Wrapping up

Having a model running on my own computer changed the way I use AI: I can test, make mistakes, and learn without worrying about the bill, the Internet connection, or what I am sending out. Local models do not replace the large cloud models on complex tasks, but they handle everyday work very well, especially when you pick the right model for your machine and review what it answers.

As a next step, I recommend the post [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/), where I talk about prompts, skills, MCP, model comparisons, and how to put all of that together with Ollama. After that, see [OpenCode](/en/primeiros-passos-com-opencode/), an open source coding agent to use with local models, and [LiteLLM](/en/primeiros-passos-com-litellm/), which puts Ollama, the cloud, and your agents behind a single address.

If this post was useful, share it with someone who is also getting started. Questions and suggestions are welcome in the comments.

See you next time!

## References

- https://ollama.com
- https://github.com/ollama/ollama
- https://github.com/ollama/ollama/releases
- https://docs.ollama.com/quickstart
- https://docs.ollama.com/linux
- https://docs.ollama.com/macos
- https://docs.ollama.com/gpu
- https://docs.ollama.com/faq
- https://docs.ollama.com/context-length
- https://docs.ollama.com/modelfile
- https://docs.ollama.com/cli
- https://docs.ollama.com/capabilities/thinking
- https://docs.ollama.com/api/introduction
- https://docs.ollama.com/api/openai-compatibility
- https://docs.ollama.com/api/anthropic-compatibility
- https://docs.ollama.com/cloud
- https://docs.ollama.com/capabilities/web-search
- https://docs.ollama.com/integrations
- https://ollama.com/library
- https://ollama.com/pricing
- https://formulae.brew.sh/cask/ollama-app
- https://developer.nvidia.com/cuda-gpus
