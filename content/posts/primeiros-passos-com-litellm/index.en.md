---
title: "LiteLLM: one address for Ollama, the cloud, and your agents"
slug: "primeiros-passos-com-litellm"
date: 2026-11-29T11:55:30-03:00
lastmod: 2026-11-30T02:37:47-03:00
draft: false
categories: ["ia", "tutoriais"]
tags: ["ia", "llm", "ollama", "docker"]
description: "How to use LiteLLM as an AI gateway: one address for Ollama and the cloud, automatic model fallback, budgeted keys, Claude Code, and OpenCode."
sourceHash: "d3aa39dba044080c"
---

{{< alert icon="circle-info" >}}
**Updated on:** November 30, 2026
{{< /alert >}}

{{< figure src="feature.png" alt="Ubuntu 26.04 terminal with three commands. litellm --version shows version 1.111.1. A curl to the local-rapido model answers, in one sentence, what a proxy is. A curl to the nuvem (cloud) model answers what a fallback is, and the x-litellm-attempted-fallbacks: 1 header shows that the cloud model failed and the local model answered in its place" caption="LiteLLM received a request for the cloud model, which was unavailable, and delivered the local model's answer." >}}

Hello!

In the last posts, I built an AI setup on my computer: [Ollama](/en/primeiros-passos-com-ollama/) running the models, Claude Code using those models (in the post [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/)), and [OpenCode](/en/primeiros-passos-com-opencode/) as an open source agent. It worked, but an organization problem showed up: each tool had its own configuration, with the Ollama address, the model names, and the cloud service keys scattered across several files. Changing a model meant editing everything again.

[LiteLLM](https://www.litellm.ai/) solves that. It is an open source AI *gateway* (MIT license): a server that sits between your tools and the model providers (Ollama, OpenAI, Anthropic, Google, and more than a hundred others) and offers **a single address**, in the OpenAI API format and also in the Anthropic one. Through that address, it switches models automatically when one fails, controls who can use what, limits spending, and logs usage.

In this post, I show how to install LiteLLM on Ubuntu and macOS, connect the Ollama models, set up automatic switching between the cloud and the local model, use Claude Code and OpenCode through the same address, and create budgeted keys and a web dashboard with Docker Compose.

{{< ambiente-teste >}}

## Understanding it through analogies

| Concept | Analogy |
|---|---|
| **AI gateway (LiteLLM)** | The reception desk of an office building: you always come in through the same door, say who you want to talk to, and the reception sends you to the right floor. |
| **OpenAI-compatible API** | A universal plug adapter: any tool that "speaks OpenAI" can talk to any model. |
| **`model_name` (alias)** | A phone extension: you dial the "local-rapido" extension without needing to know which room (model and server) it rings in. |
| **Fallback** | The car's spare tire: if the main tire (the cloud) goes flat, the spare (the local model) keeps you going. |
| **Master key** | The building manager's key, which opens every door. You do not lend it. |
| **Virtual key** | A visitor badge: it only opens the allowed floors, has an expiration date and a credit limit, like a prepaid card. |
| **Postgres** | The reception's logbook, where the issued badges and how much each one spent are recorded. |

## How the pieces fit together

{{< mermaid >}}
flowchart LR
  subgraph ferramentas["Tools"]
    cc["Claude Code"]
    oc["OpenCode"]
    app["Scripts and apps<br/>(curl, Python...)"]
  end
  gw["LiteLLM<br/>127.0.0.1:4000"]
  db[("Postgres<br/>keys and spending")]
  subgraph modelos["Models"]
    ollama["Local Ollama<br/>qwen3.5"]
    nuvem["Cloud<br/>Ollama Cloud, OpenAI,<br/>Anthropic..."]
  end
  cc -->|"Anthropic format"| gw
  oc -->|"OpenAI format"| gw
  app --> gw
  gw <--> db
  gw --> ollama
  gw -.->|"when configured"| nuvem
{{< /mermaid >}}

## Security first: pin the version

On October 21, 2026, LiteLLM version **1.107.0** was published with malicious code on PyPI and in the Docker images (`v1.107.0`, `latest`, `main-latest`, and `main-stable`) for a few hours, after an attack on the project's release pipeline. The [official statement](https://docs.litellm.ai/blog/security-incident-oct-21-2026) explains what to check and which credentials to rotate if you installed that version; according to it, previous versions were not affected.

The case is a good reminder for any tool that holds your API keys:

- always install an **exact version** (in this post, the one in the "Test environment" box), never `latest`;
- follow the [release notes](https://docs.litellm.ai/release_notes) before upgrading;
- check the signature of the Docker images, as I show further down.

## What you need

- Ollama installed, with the `qwen3.5:4b` and `qwen3.5:0.8b` models, as I showed in the [Ollama post](/en/primeiros-passos-com-ollama/).
- [uv](https://docs.astral.sh/uv/), the Python package manager I already used for the MCP server in the [LLMs and harnesses](/en/llms-e-harness-para-iniciantes/) post. If needed, it downloads a compatible Python version by itself.
- For the virtual keys and web dashboard part: Docker with Docker Compose (see the post [Getting started with Docker](/en/primeiros-passos-com-docker/)).

## Installing with uv (Ubuntu and macOS)

The documentation recommends `uv tool install`, which installs LiteLLM in an isolated environment, without touching the system Python:

```bash
LITELLM_VERSION="1.111.1"
uv tool install "litellm[proxy]==${LITELLM_VERSION}"
litellm --version
# LiteLLM: Current Version = 1.111.1
```

In my test, uv picked Python 3.14 (LiteLLM accepts 3.10 through 3.15). The command is the same on macOS. If the terminal cannot find `litellm`, run `uv tool update-shell` and open a new terminal.

## Configuring the models

LiteLLM reads a `config.yaml` file. Each item in `model_list` creates an **alias** (`model_name`) for a real model (`litellm_params.model`). Create a folder for it and the file:

```bash
mkdir -p ~/litellm && cd ~/litellm
```

```yaml
# config.yaml
model_list:
  - model_name: local-rapido
    litellm_params:
      model: ollama_chat/qwen3.5:4b
      api_base: http://127.0.0.1:11434
      reasoning_effort: none
  - model_name: local-mini
    litellm_params:
      model: ollama_chat/qwen3.5:0.8b
      api_base: http://127.0.0.1:11434
      reasoning_effort: none

general_settings:
  master_key: os.environ/LITELLM_MASTER_KEY
```

| Field | Purpose |
|---|---|
| `model_name` | The alias the tools will use |
| `ollama_chat/` | Uses the Ollama chat API, which the [documentation](https://docs.litellm.ai/docs/providers/ollama) recommends over the `ollama/` prefix |
| `api_base` | The Ollama address |
| `reasoning_effort: none` | Turns off `qwen3.5` reasoning, for fast answers (I explained why in the Ollama post) |
| `master_key` | The master key, read from the `LITELLM_MASTER_KEY` environment variable |

The big advantage shows up here: the option that turns off reasoning lives **in one place**, and every tool that goes through LiteLLM gets fast answers without configuring anything.

## Starting the server

Generate a random master key (it must start with `sk-`) and start LiteLLM listening only on your computer:

```bash
export LITELLM_MASTER_KEY="sk-$(openssl rand -hex 16)"
# store the key in a password manager
echo "$LITELLM_MASTER_KEY"

litellm --config config.yaml --host 127.0.0.1 --port 4000
```

Leave that terminal open. In another terminal, export the same key and test (the prompts stay in Portuguese, as in my tests):

```bash
# the key generated above
export LITELLM_MASTER_KEY="sk-..."

# Available models (the aliases)
curl -s http://127.0.0.1:4000/v1/models \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" | jq -r '.data[].id'

# A request in the OpenAI format
curl -s http://127.0.0.1:4000/v1/chat/completions \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "local-rapido",
    "messages": [{"role": "user", "content": "Responda em uma frase: o que é um proxy?"}]
  }' | jq -r '.choices[0].message.content'
```

The first call lists `local-rapido` and `local-mini`. The second one answered, in 1 to 5 seconds in my tests, with a correct sentence about what a proxy is (the text changes on every run, as with any model). Without the key, LiteLLM rejects the request with a 401 error.

{{< alert >}}
**Do not expose port 4000.** `--host 127.0.0.1` makes LiteLLM reachable only from your computer. If it is going to serve other people, put it behind a reverse proxy with HTTPS and use virtual keys, never the master key.
{{< /alert >}}

## Fallback: from the cloud to the local model

A use case I really wanted: use a large model in the cloud and, when it fails (quota exhausted, Internet down, unstable service), fall back automatically to the local model. Add an [Ollama Cloud](/en/primeiros-passos-com-ollama/) model at the beginning of `model_list` and the fallback rule at the end of `config.yaml`:

```yaml
model_list:
  - model_name: nuvem
    litellm_params:
      model: ollama_chat/gpt-oss:120b-cloud
      api_base: http://127.0.0.1:11434
  # ... local-rapido and local-mini as before ...

router_settings:
  fallbacks: [{"nuvem": ["local-rapido"]}]
```

Restart LiteLLM (`Ctrl+C` and the same command) and ask the `nuvem` (cloud) model for an answer, saving the response headers:

```bash
curl -s -D cabecalhos.txt http://127.0.0.1:4000/v1/chat/completions \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "nuvem",
    "messages": [{"role": "user", "content": "Responda em uma frase: o que é um fallback?"}]
  }' | jq -r '.choices[0].message.content'

grep -i -E "x-litellm-(model-group|attempted-fallbacks)" cabecalhos.txt
```

In my test, Ollama was not connected to the Ollama Cloud account (`ollama signin`), so the cloud model answered `Unauthorized`. LiteLLM tried the spare and delivered the local model's answer in just over 1 second. The headers tell the story: `x-litellm-model-group: local-rapido` and `x-litellm-attempted-fallbacks: 1`. Once `ollama signin` is done, the same request goes to the cloud, and the local model only steps in when the cloud fails. The tool that made the request does not even notice the switch.

The same goes for any provider: replace `ollama_chat/gpt-oss:120b-cloud` with an OpenAI, Anthropic, or Google model, with the API key read from an environment variable (`api_key: os.environ/ANTHROPIC_API_KEY`), never written in the file. The list of providers and the format for each one are in the [documentation](https://docs.litellm.ai/docs/providers).

## Claude Code through LiteLLM

In the [LLMs and harnesses](/en/llms-e-harness-para-iniciantes/#using-a-harness-with-ollama) post, I created the `claude-local` function, which points Claude Code straight at Ollama. To go through LiteLLM, there is no need to repeat the function: this other one reuses `claude-local` and only changes the address, the key, and the model (add it to `~/.bashrc` or `~/.zshrc`, after `claude-local`):

```bash
# Claude Code using the LiteLLM models (requires the claude-local function)
claude-litellm() {
  (
    export CLAUDE_LOCAL_URL="http://127.0.0.1:4000"
    export CLAUDE_LOCAL_TOKEN="$LITELLM_MASTER_KEY"
    export OLLAMA_AGENT_MODEL="${LITELLM_AGENT_MODEL:-local-rapido}"
    claude-local "$@"
  )
}
```

LiteLLM receives the requests in the Anthropic format (`/v1/messages`) and translates them for the configured model. I tested it on the sample project from the [OpenCode post](/en/primeiros-passos-com-opencode/):

```bash
# on macOS: source ~/.zshrc
source ~/.bashrc
cd ~/git/meu-projeto
claude-litellm -p "Leia calculadora.py e diga, em uma frase, se a função media está correta." --allowedTools "Read"
```

The right answer ("The `media` function is **wrong** because it adds `+ 1` on line 6...") came in 13 to 48 seconds in my tests (the slowest was the first one, while the model was still loading). Going straight to Ollama, with the `claude-local` function, simple requests took 1 to 4 minutes, because reasoning stayed on. Here, it was turned off in `config.yaml`. Claude Code shows an `unrecognized_model` warning because it does not know the name `local-rapido`; it is only informational.

To use the cloud model with fallback to the local one, just pick the alias: `LITELLM_AGENT_MODEL=nuvem claude-litellm`.

## OpenCode through LiteLLM

In OpenCode 2, LiteLLM comes in as an OpenAI-compatible provider. In the project's `opencode.json` (or the global one, in `~/.config/opencode/opencode.json`):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "model": "litellm/local-rapido",
  "providers": {
    "litellm": {
      "name": "LiteLLM",
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "http://127.0.0.1:4000/v1",
        "apiKey": "{env:LITELLM_API_KEY}"
      },
      "models": {
        "local-rapido": {
          "capabilities": { "tools": true, "input": ["text"], "output": ["text"] },
          "limit": { "context": 32768, "output": 8192 }
        }
      }
    }
  }
}
```

```bash
export LITELLM_API_KEY="$LITELLM_MASTER_KEY"
opencode run "Leia o arquivo calculadora.py e diga, em uma frase, se a função media está correta."
```

It worked in 7 to 12 seconds, without needing the no-reasoning variant I created in the OpenCode post: LiteLLM already takes care of that. `{env:LITELLM_API_KEY}` makes OpenCode read the key from the environment variable, so it is not stored in the file. Adjust `limit.context` to the context you configured in Ollama.

{{< figure src="litellm-agentes.png" alt="Terminal with two tests. In the first, the claude-litellm function runs Claude Code with the local-rapido model; after an unrecognized_model warning, it answers that the media function is wrong because it adds 1 on line 6. In the second, opencode run with the litellm/local-rapido model reads the same file and reaches the same conclusion. At the end, the LiteLLM log shows the POST /v1/messages requests from Claude Code and the POST /v1/chat/completions requests from OpenCode, all with 200 OK" caption="Claude Code and OpenCode using the same LiteLLM address, each in its own format." >}}

## Virtual keys and web dashboard with Docker Compose

So far, everyone used the master key. To give access to other people or tools, with limits, LiteLLM creates **virtual keys**, which are stored in a Postgres database. With the database, you also get a web dashboard and per-key usage logs.

For this part, I use the official Docker image. First, stop the uv LiteLLM (`Ctrl+C`), because both would use port 4000.

### Checking the image

The images have been signed with [cosign](https://docs.sigstore.dev/) since version 1.83.0, and the [documentation](https://docs.litellm.ai/docs/proxy/docker_image_security) shows how to check the signature. Without installing anything, using the official cosign image:

```bash
# the same version installed with uv
LITELLM_VERSION="1.111.1"
docker pull "ghcr.io/berriai/litellm:v${LITELLM_VERSION}"

docker run --rm ghcr.io/sigstore/cosign/cosign:v3.1.6 verify \
  --certificate-identity https://github.com/BerriAI/project-releaser/.github/workflows/release.yml@refs/heads/main \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  "ghcr.io/berriai/litellm:v${LITELLM_VERSION}" > /dev/null
```

The output must contain `Verification for ghcr.io/berriai/litellm:v1.111.1` and the list of checks performed (signature, transparency log, and certificate). If the command fails, do not use the image.

### Running LiteLLM with Postgres

In the `~/litellm` folder, next to `config.yaml`, create the `compose.yaml` file:

```yaml
# LiteLLM with Postgres (virtual keys, budgets, and web dashboard)
name: litellm
services:
  db:
    image: postgres:19.0
    environment:
      POSTGRES_USER: litellm
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?defina no .env}
      POSTGRES_DB: litellm
    ports:
      - "127.0.0.1:5432:5432"
    volumes:
      - dados:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U litellm -d litellm"]
      interval: 5s
      retries: 10

  litellm:
    image: ghcr.io/berriai/litellm:v${LITELLM_VERSION:?defina no .env}
    # Linux: reaches Ollama and Postgres at 127.0.0.1
    network_mode: host
    command: ["--config", "/app/config.yaml", "--host", "127.0.0.1", "--port", "4000"]
    volumes:
      - ./config.yaml:/app/config.yaml:ro
    environment:
      LITELLM_MASTER_KEY: ${LITELLM_MASTER_KEY:?defina no .env}
      DATABASE_URL: postgresql://litellm:${POSTGRES_PASSWORD}@127.0.0.1:5432/litellm
    depends_on:
      db:
        condition: service_healthy

volumes:
  dados:
```

The version and the passwords go in a `.env` file, read by Docker Compose, with permission for your user only (if the folder is a Git repository, add `.env` to `.gitignore`). The "defina no .env" text in the file is the error message Docker Compose shows when a variable is missing ("set it in .env"). Run it in the same terminal where you checked the image, where the `LITELLM_VERSION` variable is already set:

```bash
printf 'LITELLM_VERSION=%s\nLITELLM_MASTER_KEY=sk-%s\nPOSTGRES_PASSWORD=%s\n' "$LITELLM_VERSION" "$(openssl rand -hex 16)" "$(openssl rand -hex 16)" > .env
chmod 600 .env

docker compose up -d
# wait for "Application startup complete" and exit with Ctrl+C
docker compose logs -f litellm
```

The first time, LiteLLM creates the database tables ("All migrations have been successfully applied").

{{< alert icon="circle-info" >}}
**On macOS.** `network_mode: host` is the simplest way on Linux, because Ollama installed by the official script only accepts connections from `127.0.0.1`. On Docker Desktop for macOS, replace that line with `ports: ["127.0.0.1:4000:4000"]`, use `--host 0.0.0.0` in `command`, `api_base: http://host.docker.internal:11434` in `config.yaml`, and `@db:5432` instead of `@127.0.0.1:5432` in `DATABASE_URL`. I did not test this variation because I do not have a Mac.
{{< /alert >}}

### Creating a virtual key

Load the `.env` variables into the terminal and create a key for, say, an intern (*estagiaria*, in Portuguese): only the `local-mini` model, a US$ 1 budget, up to 10 requests per minute, and valid for 30 days:

```bash
set -a; . ./.env; set +a

curl -s http://127.0.0.1:4000/key/generate \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{"models": ["local-mini"], "max_budget": 1, "rpm_limit": 10, "key_alias": "estagiaria", "duration": "30d"}' | jq -r .key
```

The response is a new key, starting with `sk-`. I tested with it:

```bash
# the key generated above
CHAVE="sk-..."

# Allowed model: answers normally
curl -s http://127.0.0.1:4000/v1/chat/completions \
  -H "Authorization: Bearer $CHAVE" -H "Content-Type: application/json" \
  -d '{"model": "local-mini", "messages": [{"role": "user", "content": "Diga oi em uma palavra."}]}' | jq -r '.choices[0].message.content'

# Model not allowed: rejected
curl -s http://127.0.0.1:4000/v1/chat/completions \
  -H "Authorization: Bearer $CHAVE" -H "Content-Type: application/json" \
  -d '{"model": "local-rapido", "messages": [{"role": "user", "content": "oi"}]}' | jq -r '.error.code'

# How much the key has spent so far
curl -s http://127.0.0.1:4000/key/info -H "Authorization: Bearer $CHAVE" | jq '.info | {spend, max_budget, models}'
```

`local-mini` answered, `local-rapido` was rejected with code `403` ("The requested model 'local-rapido' is not available for this API key"), and spending stayed at zero, because local models have no per-token cost. The budget matters with cloud models: LiteLLM knows the price of each one and blocks the key when the limit runs out.

### The web dashboard

The dashboard is at [http://127.0.0.1:4000/ui](http://127.0.0.1:4000/ui). On the first access, the user is `admin` and the password is the master key.

{{< figure src="litellm-painel.png" alt="LiteLLM 1.111.1 web dashboard, on the Virtual Keys page. A red banner at the top says Environment-credential login is enabled. The table lists a key called estagiaria, with the value masked as sk-...FegA and the Active status, created and used on November 29, 2026. The side menu shows Home, Virtual Keys, Playground, Models + Endpoints, MCP Servers, Skills Hub, Guardrails, Usage, and other options" caption="The LiteLLM dashboard with the virtual key created from the terminal; the key value is masked." >}}

The red "Environment-credential login is enabled" banner shows up because I logged in with the master key. The [dashboard documentation](https://docs.litellm.ai/docs/proxy/ui) recommends using that login only for the first access: create an administrator user and then turn that login off with `disable_env_credential_login: true` under `general_settings`.

From the dashboard, you can create keys, teams, and users, test models in the *Playground*, see usage and spending per key, and connect MCP servers, which LiteLLM can also centralize (see the [MCP Gateway documentation](https://docs.litellm.ai/docs/mcp)).

## Telemetry and outbound connections

According to the [telemetry documentation](https://docs.litellm.ai/docs/proxy/telemetry), LiteLLM **does not send telemetry by default**: nothing is collected until you choose what to collect and where to send it. To make sure it stays that way, set `LITELLM_TELEMETRY_DISABLED=true`.

It makes other requests to the Internet, such as downloading the model price table and checking for a new version. The `LITELLM_OFFLINE_MODE=true` variable turns those requests off (the full list is on the [outbound requests](https://docs.litellm.ai/docs/proxy/outbound_requests) page). Requests to the providers you configured, of course, continue.

## Is it worth it for me?

| Situation | My choice |
|---|---|
| One person, one tool, only local Ollama | Ollama directly, no LiteLLM |
| Several tools (Claude Code, OpenCode, scripts) with the same models | LiteLLM with uv |
| A cloud model with the local one as a spare | LiteLLM with fallback |
| A team sharing models and API keys, with spending limits | LiteLLM with Postgres and virtual keys |

## Stopping and removing

```bash
# Docker Compose: stop (the data stays in the volume)
docker compose down

# Docker Compose: stop and delete the database with the keys and the history
docker compose down -v

# uv installation
uv tool uninstall litellm
```

## Troubleshooting

| Problem | Solution |
|---|---|
| `401` on every call | Check the `Authorization: Bearer` header and whether the `LITELLM_MASTER_KEY` variable is exported in the terminal |
| `No connected db.` when creating keys | Virtual keys need Postgres (`DATABASE_URL`). Use Docker Compose |
| Slow answers with `qwen3.5` | Check `reasoning_effort: none` in `config.yaml` |
| LiteLLM in Docker cannot reach Ollama | On Linux, use `network_mode: host`; on macOS, `host.docker.internal` (see the note above) |
| The fallback does not happen | The alias in `fallbacks` must match the `model_name`, and LiteLLM must be restarted after editing `config.yaml` |

## Wrapping up

LiteLLM became the "reception desk" of my AI setup: the tools know a single address, and I decide in a single file which model answers each alias, when to use the cloud, and when to stay on the computer. The setting I liked the most was the fallback from the cloud to the local model, which keeps the work going when the quota runs out or the Internet goes down.

This post closes the series that started with [Getting started with Ollama](/en/primeiros-passos-com-ollama/) and went through [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/) and [OpenCode](/en/primeiros-passos-com-opencode/). If you just got here, it is worth starting with them.

Questions and suggestions are welcome in the comments.

See you next time!

## References

- https://www.litellm.ai/
- https://github.com/BerriAI/litellm
- https://docs.litellm.ai/docs/
- https://docs.litellm.ai/docs/proxy/quick_start
- https://docs.litellm.ai/docs/proxy/configs
- https://docs.litellm.ai/docs/providers/ollama
- https://docs.litellm.ai/docs/providers
- https://docs.litellm.ai/docs/proxy/reliability
- https://docs.litellm.ai/docs/proxy/virtual_keys
- https://docs.litellm.ai/docs/proxy/ui
- https://docs.litellm.ai/docs/proxy/docker_image_security
- https://docs.litellm.ai/docs/proxy/telemetry
- https://docs.litellm.ai/docs/proxy/outbound_requests
- https://docs.litellm.ai/docs/tutorials/claude_responses_api
- https://docs.litellm.ai/docs/mcp
- https://docs.litellm.ai/blog/security-incident-oct-21-2026
- https://docs.litellm.ai/release_notes
- https://docs.sigstore.dev/
- https://docs.astral.sh/uv/
- https://opencode.ai/docs/models/
