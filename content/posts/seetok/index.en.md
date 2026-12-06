---
title: "seetok: see how many tokens your AI agents use, without leaving your computer"
slug: "seetok"
date: 2026-12-06T06:23:11-03:00
lastmod: 2026-12-06T06:23:11-03:00
draft: false
categories: ["ia", "go"]
tags: ["ia", "llm", "golang", "observability"]
description: "Open source, 100% local tool that shows the tokens and estimated cost of Claude Code, OpenCode, and Cursor, by model, project, and session."
sourceHash: "eaefbac052516381"
---

{{< figure src="feature.png" alt="Overview screen of the seetok dashboard in the dark theme, with sample data. At the top, period filters (Today, 7 d, 30 d, This month, Last month, All, Custom) and tool, provider, model, and project lists. Below, notices that Cursor shows activity only and that one call has no known price, and cards with total tokens, estimated cost in dollars, sessions, active hours, cache hit ratio, and tokens per hour. Further down, charts of tokens per day, cumulative cost, the models, projects, and tools that used the most tokens, and a heat map of activity by hour of the week" caption="Overview of the seetok dashboard (sample data from the repository itself)." >}}

Hello!

Over the last few weeks, I have used AI coding agents a lot. I wrote about it in [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/) and in [OpenCode with Ollama](/en/primeiros-passos-com-opencode/). One day, I got curious: **how many tokens am I using?** And, if I paid for API usage instead of the subscription, **how much would it cost?**

The answer was on my own computer. Claude Code, OpenCode, and Cursor already store the usage of every model call locally. The problem is that this information is scattered across JSONL files and SQLite databases, each tool with its own format. And there is a catch: Claude Code deletes transcripts after 30 days, so the history keeps disappearing.

To solve this, I created [seetok](https://github.com/aeciopires/seetok) this weekend (*see tokens*). It is an open source tool, written in the [Go language](/en/primeiros-passos-com-go/), that runs **100% on your computer** and shows how many tokens your agents use and how much that would cost at the providers' list prices, by tool, provider, model, project, session, and period.

## Understanding it with an analogy

Think of seetok as the **utility meter reader**. The AI tools are the meters: they already write down every model call on your computer. seetok walks by, reads the numbers, writes them in its own notebook (the **catalog**), and multiplies them by the **tariff sheet** (the price table). It never opens the meter's cover: it does not change or delete anything in the tools' files.

## How it works

{{< mermaid >}}
flowchart LR
  subgraph pc["Your computer"]
    cc["Claude Code<br/>~/.claude/projects"]
    oc["OpenCode<br/>opencode.db"]
    cu["Cursor<br/>state.vscdb"]
    st["seetok"]
    cat[("Catalog<br/>~/seetok")]
    nav["Dashboard in the browser<br/>127.0.0.1:8742"]
    html["seetok.html<br/>offline report"]
  end
  precos["Price table<br/>published on GitHub"]
  cc -->|read-only| st
  oc -->|read-only| st
  cu -->|read-only| st
  precos -.->|at most every 30 days| st
  st --> cat
  cat --> nav
  cat --> html
{{< /mermaid >}}

On the first run, seetok reads each tool's files and builds the catalog in `~/seetok`. After that, every minute, it reads only what changed. SQLite databases are copied before reading, so nothing in the tools' folders is changed. If you delete the `~/seetok` folder, the next run rebuilds everything from the files the tools still keep; only the history that existed solely in the catalog is lost.

## Main features

- **Reads, never writes** to the tools' files.
- **Metadata only:** token counts, models, timestamps, session ids, and working directories. Never prompts, answers, code, or secrets.
- **Local dashboard** that refreshes every minute, with views by period, tool, provider, model, project, and session, in light and dark themes.
- **Offline report:** a single `seetok.html` file that works without a network, to keep or share.
- **Estimated cost** from a price table that the project itself builds from the official pricing pages of Anthropic, OpenAI, and Google. A model without a known price is shown as "price unknown": seetok never invents a price.
- **Currencies:** US dollars by default, Brazilian reais from the Banco Central do Brasil PTAX rate, or any currency with a rate you provide.
- **Diagnostics** with `seetok doctor` and metrics in the [Prometheus](/en/primeiros-passos-com-o-prometheus/) format.

| Tool | What seetok reads | Cost |
| --- | --- | --- |
| Claude Code | `~/.claude/projects/**/*.jsonl` (usage fields only) | Estimated from Anthropic's prices |
| OpenCode | `opencode.db` (SQLite) and the legacy JSON files | Estimated from the provider's prices |
| Cursor | `state.vscdb` (local SQLite) | Activity only: Cursor does not store billed usage locally |

Each tool is an independent "brick": you can add another one without touching the rest of seetok, as the [adding a collector](https://github.com/aeciopires/seetok/blob/main/docs/collectors/adding-a-collector.md) guide explains.

## Installing seetok

seetok runs on Linux and macOS (amd64 and arm64); Windows is not supported. Install it with [mise](https://mise.jdx.dev/), which downloads the right binary for your system from the [releases page](https://github.com/aeciopires/seetok/releases):

```bash
SEETOK_VERSION="1.0.0"
mise use -g "github:aeciopires/seetok@${SEETOK_VERSION}"
seetok version
```

To update, just run `mise use -g` again with the new version.

## First run

Just run seetok without arguments:

```bash
seetok
```

It collects the data, starts a server that listens only on your computer, and prints the address:

```text
Dashboard: http://127.0.0.1:8742/#token=3f9c...e41a
```

Open the **whole** address in your browser. The `#token=...` part is a session key created at every run, like Jupyter Notebook's: without it, no data is served (I tested it, and the API answers `401`). This protects your usage data from other users and programs on the same computer. If port 8742 is busy, seetok uses the next free one; if it is already running, a second run only prints the address of the open one. To stop it, press `Ctrl+C`.

Prefer a table in the terminal? This command collects once and prints a summary per day:

```bash
seetok collect --summary
```

To see the amounts in Brazilian reais, using the Banco Central PTAX rate:

```bash
seetok --currency BRL
```

This is where I got a scare. On my laptop, seetok found about 9,700 model calls in a little over 40 days, almost all of them in Claude Code. At the API list prices, that would come to a few hundred dollars. Since I use a subscription, I did not pay that amount, but now I know how much each session "weighs" and in which projects it is worth using a smaller or [local](/en/primeiros-passos-com-ollama/) model.

## Sharing a report

```bash
seetok export --anonymize --out relatorio.html
```

`relatorio.html` is a single file with everything inside: it works without a network and makes no requests. Projects appear as `project-3f2a9c1e` instead of folder paths, and `--anonymize` also replaces the session and project ids. Even without prompts or code, the report shows when you worked, which models you used, and how much it cost; share it with that in mind. To make the file readable only by you, add `--private`.

## Running with Docker

There is also a Docker image, non-root and with a minimal set of files. Mount each tool's folder **read-only** and publish the port on your computer only. In my tests on Ubuntu, I had to run the container as my own user (`--user`), because only the owner can read the `~/.claude` folder, and keep the catalog in a folder of mine:

```bash
SEETOK_VERSION="1.0.0"
mkdir -p -m 700 ~/seetok-docker
docker run -d --name seetok --user "$(id -u):$(id -g)" \
  -p 127.0.0.1:8742:8080 \
  -v ~/.claude:/sources/claude:ro \
  -e SEETOK_CLAUDE_PATHS=/sources/claude \
  -e SEETOK_NO_DEFAULT_PATHS=1 \
  -v ~/seetok-docker:/data \
  "aeciopires/seetok:${SEETOK_VERSION}"
docker logs seetok
```

`docker logs` prints the address with the token, but with the container's internal port (`8080`): replace it with `8742` when you open it in the browser. For OpenCode and Cursor, mount their folders the same way, as [docs/docker.md](https://github.com/aeciopires/seetok/blob/main/docs/docker.md) shows. To stop it: `docker rm -f seetok`.

## Privacy

I wrote seetok with privacy first:

- No telemetry, no update check, no account, and no data upload.
- The only outbound requests are plain `GET`s: the price table published on GitHub (at most every 30 days) and, when you ask for reais, the Banco Central rate (at most every 6 hours). `--offline` turns both off.
- The dashboard listens only on `127.0.0.1`, and every data request needs the session token.
- seetok never reads, asks for, or stores credentials.
- To erase the whole history, use `seetok catalog delete` (it asks you to type `yes`).

The details are in [docs/privacy.md](https://github.com/aeciopires/seetok/blob/main/docs/privacy.md) and [docs/security.md](https://github.com/aeciopires/seetok/blob/main/docs/security.md).

## Most used commands

| I want to... | Command |
| --- | --- |
| open the dashboard | `seetok` |
| see a summary in the terminal | `seetok collect --summary` |
| see costs in Brazilian reais | `seetok --currency BRL` |
| create the offline report | `seetok export --out relatorio.html` |
| list models without a known price | `seetok prices show --unknown` |
| diagnose paths, formats, prices, and currency | `seetok doctor` |
| read an old copy of Claude Code's data | `seetok --claude-path /caminho/da/copia/.claude` |
| run without network access | `seetok --offline` |
| back up the catalog | `seetok catalog backup` |
| erase the whole history | `seetok catalog delete` |

Every option, environment variable, and configuration file key is in [docs/configuration.md](https://github.com/aeciopires/seetok/blob/main/docs/configuration.md).

## Conclusion

With seetok, I can see where the tokens my AI agents use come from, without sending anything off my computer, and keep that history even after the tools delete their own files.

The project is open source (GPL-3.0 license). Suggestions, issues, and pull requests are welcome in the repository: [https://github.com/aeciopires/seetok](https://github.com/aeciopires/seetok).

If you are getting started with AI, also check out the [LLMs and harnesses for beginners](/en/llms-e-harness-para-iniciantes/) post.
