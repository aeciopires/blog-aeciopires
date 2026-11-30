---
title: "LLMs e harness para iniciantes: prompts, skills, MCP e comparativo de modelos com Ollama"
slug: "llms-e-harness-para-iniciantes"
date: 2026-11-29T09:31:29-03:00
lastmod: 2026-11-30T02:37:47-03:00
draft: false
categories: ["ia", "tutoriais"]
tags: ["ia", "llm", "ollama", "mcp"]
description: "Guia para iniciantes sobre prompts, skills, MCP, RPI, SDD, harness e comparativo de modelos de LLM, com exemplos testados no Ollama local."
---

{{< alert icon="circle-info" >}}
**Atualizado em:** 30/11/2026
{{< /alert >}}

{{< figure src="feature.png" alt="Resultado do promptfoo comparando os modelos locais qwen3.5:0.8b e qwen3.5:4b no Ollama com três pedidos de comando. O qwen3.5:0.8b acertou só o docker ps e errou o comando do Kubernetes e o do espaço em disco; o qwen3.5:4b acertou os três: docker ps, kubectl get pods --all-namespaces e df -h. Total: 4 testes aprovados e 2 reprovados" caption="Comparando dois modelos locais com os mesmos pedidos: o modelo menor errou 2 de 3." >}}

Olá!

No post [Primeiros passos com Ollama](/primeiros-passos-com-ollama/), mostrei como rodar modelos de IA no próprio computador. Logo depois de instalar, a gente esbarra numa sopa de letrinhas: LLM, harness, prompt, skill, MCP, RPI, SDD, benchmark... E aparece a pergunta que todo mundo faz: **qual modelo (e qual ferramenta) eu devo usar?**

Neste post, organizo o que aprendi estudando esses temas, em linguagem de iniciante e com analogias. E, como gosto de ver as coisas funcionando, testei cada conceito com o Ollama no meu notebook, usando modelos gratuitos.

{{< ambiente-teste >}}

## O mapa da mina (com analogias)

| Termo | O que é | Analogia |
|---|---|---|
| **LLM** (modelo) | O "cérebro" que gera texto: Claude, GPT, Gemini, Qwen, Gemma... | O motor de um carro |
| **Harness** (agente de código) | O programa em volta do modelo: lê arquivos, roda comandos, pede confirmação, guarda o histórico. Ex.: Claude Code, OpenCode, Codex, Cursor | A carroceria, o volante, os freios e o painel. Um motor sozinho não leva ninguém a lugar nenhum |
| **Prompt** | O pedido que você escreve para o modelo | As instruções que você dá ao motorista |
| **Contexto** | Tudo o que o modelo "vê" de uma vez: o prompt, a conversa, os arquivos | O tamanho da mesa de reunião |
| **Skill** | Uma pasta com instruções (`SKILL.md`), scripts e modelos que o agente carrega só quando precisa | O manual que fica no porta-luvas e só é aberto quando o pneu fura |
| **MCP** | Um protocolo padrão para ligar o agente a ferramentas e dados externos | A porta USB-C: qualquer aparelho compatível encaixa |
| **RPI e SDD** | Formas de trabalhar com agentes: pesquisar e planejar antes de codificar | Planejar a viagem no mapa antes de pegar a estrada |
| **Benchmark** | Uma prova padronizada para comparar modelos | O teste de consumo e de frenagem das revistas de carro |

{{< mermaid >}}
flowchart LR
  voce(["Você"]) -->|"prompt"| harness["Harness<br/>(Claude Code, OpenCode,<br/>Codex, Cursor...)"]
  harness -->|"API"| llm{"LLM"}
  llm --- local["Local: Ollama<br/>(qwen3.5, gemma4...)"]
  llm --- nuvem["Nuvem: Anthropic, OpenAI,<br/>Google, Ollama Cloud..."]
  harness -->|"carrega quando precisa"| skills["Skills<br/>(SKILL.md)"]
  harness -->|"protocolo MCP"| mcp["Servidores MCP<br/>(GitHub, banco de dados,<br/>documentação, horário...)"]
  harness -->|"lê e altera"| projeto[("Seu projeto<br/>(arquivos, git, terminal)")]
{{< /mermaid >}}

O ponto mais importante desse desenho: **o modelo e o harness são peças separadas**. Você pode usar o mesmo harness com um modelo da nuvem num dia e com um modelo local no outro. É isso que vamos fazer com o Ollama.

## Prompt: falando a língua do modelo

O [Prompt Engineering Guide](https://www.promptingguide.ai/pt), que tem versão em português, é a melhor porta de entrada que encontrei. Ele explica que um prompt pode ter quatro elementos (nem todos são obrigatórios):

| Elemento | Exemplo |
|---|---|
| **Instrução**: a tarefa | "Classifique a prioridade do último pedido" |
| **Contexto**: informação que guia o modelo | "Seguindo os exemplos abaixo" (e os exemplos) |
| **Dados de entrada**: o que deve ser processado | "Pedido: o banco de dados de produção parou" |
| **Indicador de saída**: o formato da resposta | "Responda somente com o rótulo (P1, P2 ou P3)" |

E apresenta várias técnicas. Testei as três mais conhecidas com o Ollama.

### Zero-shot: só a instrução

Você pede sem dar exemplos. Funciona bem para tarefas simples:

```bash
ollama run qwen3.5:0.8b --think=false "Classifique o sentimento do texto como positivo, neutro ou negativo. Texto: O deploy quebrou de novo na sexta à noite. Sentimento:"
```

Até o modelo minúsculo de 0,8 bilhão de parâmetros acertou: `Negativo` (e ainda explicou o motivo, sem que eu pedisse).

### Few-shot: ensinando com exemplos

Você mostra alguns exemplos do que espera. Minha primeira tentativa foi um prompt "solto", sem indicador de saída, e os dois modelos (`qwen3.5:0.8b` e `qwen3.5:4b`) inventaram tabelas, emojis e até mudaram as prioridades dos exemplos. Com os quatro elementos bem definidos, os dois acertaram de primeira:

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

Resposta: `P1`. A lição: **o formato do prompt importa tanto quanto o conteúdo**, principalmente com modelos pequenos.

### Chain-of-thought: pensando passo a passo

Para problemas com várias etapas, pedir que o modelo "pense em voz alta" melhora muito o resultado. Fiz a mesma pergunta de lógica três vezes sem essa técnica e uma vez com ela:

{{< figure src="chain-of-thought.png" alt="Terminal com o modelo qwen3.5:4b. Sem chain-of-thought, a pergunta sobre 3 servidores com 4 containers, desligando 1 servidor e criando mais 2 containers em cada servidor restante, recebeu três respostas erradas: 10, 6 e 18. Com a frase Vamos pensar passo a passo, o modelo calculou 2 servidores restantes vezes 6 containers e respondeu corretamente: 12 containers" caption="Sem chain-of-thought: 10, 6 e 18 (todas erradas). Com \"Vamos pensar passo a passo\": 12 (correto)." >}}

```bash
ollama run qwen3.5:4b --think=false "Tenho 3 servidores com 4 containers cada. Desliguei 1 servidor e criei mais 2 containers em cada servidor que sobrou. Quantos containers estão rodando? Vamos pensar passo a passo."
```

Os modelos com *thinking* (raciocínio) fazem isso automaticamente: é o "rascunho" que eles escrevem antes de responder. Por isso, para perguntas difíceis, vale deixar o raciocínio ligado (`--think=true`, o padrão do `qwen3.5`) e aceitar que a resposta demore mais.

Também vale saber que o modelo de 0,8 bilhão **errou mesmo com o passo a passo** (respondeu 15 e inventou uma explicação sobre placas de rede). Técnica de prompt ajuda, mas não faz milagre: modelo pequeno demais para a tarefa continua errando.

### Dicas que funcionaram para mim

- Seja específico: "liste os 3 maiores arquivos de `/var/log` com `du`" é melhor que "me ajude com o disco".
- Diga o formato da saída: "responda só com o comando", "em JSON", "em uma tabela".
- Dê exemplos quando o formato for importante (few-shot).
- Peça o passo a passo em problemas de lógica, matemática e depuração.
- Divida tarefas grandes em pedidos menores (é a ideia do RPI, mais abaixo).
- **Confira sempre.** No [post do Ollama](/primeiros-passos-com-ollama/), o modelo explicou errado a diferença entre `ENTRYPOINT` e `CMD`.

O guia tem muitas outras técnicas (self-consistency, prompt chaining, tree of thoughts, RAG, ReAct, Reflexion...). Vale a leitura com calma.

## Comparando modelos: quem é o melhor?

A resposta curta: **depende da tarefa, do orçamento e do hardware**. A resposta longa passa pelos *leaderboards* (rankings), sites que aplicam provas padronizadas (*benchmarks*) e publicam os resultados.

### Os sites que eu consulto

| Site | O que mede | Para que eu uso |
|---|---|---|
| [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models) | Índice de inteligência, custo por tarefa, velocidade, latência e contexto de mais de 250 modelos | Visão geral, com filtros de pesos abertos e de raciocínio |
| [LLM Stats](https://llm-stats.com/) | Nota composta de benchmarks públicos e métricas das APIs, com rankings por categoria (código, escrita, matemática) | Comparar por categoria |
| [BenchLM](https://benchlm.ai/) | Junta benchmarks publicados num índice com pesos (agentes 25%, código 25%, raciocínio 20%...) | Ver o intervalo de confiança: modelos "empatados" de verdade |
| [Arena](https://arena.ai/leaderboard) (antigo LMArena) | Preferência humana em votações às cegas, além de um índice para agentes | Saber o que as pessoas preferem no uso real |
| [WhatLLM](https://whatllm.org/) | Inteligência x preço, com dados da Artificial Analysis | Achar o melhor custo-benefício |
| [SanityHarness](https://sanityboard.lr7.dev/) | Pares de harness + modelo em 37 tarefas de programação | Lembrar que o harness também muda o resultado |
| [EQ-Bench (escrita longa)](https://eqbench.com/creative_writing_longform.html) | Escrita criativa longa, avaliada por um LLM juiz | Textos, histórias e documentação |
| [IsItNerfed](https://isitnerfed.org/) | Se o desempenho de um modelo piorou com o tempo | Desconfiar quando "o modelo ficou burro" |
| [LLM Comparator](https://ai.google.dev/responsible/docs/evaluation/llm_comparator?hl=pt-br) | Ferramenta do Google para comparar, lado a lado, as respostas de dois modelos | Avaliar os seus próprios resultados |

Em 29/11/2026, o topo desses rankings era ocupado por modelos fechados como Claude Fable 5.2, GPT-6.2 Astra e Gemini 4 Neon, e os melhores modelos de pesos abertos eram o Kimi K3.1 Pro e o DeepSeek V4.1 Flash. Cada site usa a sua própria escala, então **não compare a nota de um site com a de outro**: compare as posições dentro do mesmo site.

{{< alert >}}
**Atenção às datas.** Rankings mudam toda semana: o retrato acima é de 29/11/2026. Antes de escolher um modelo, confira os nomes atuais nos leaderboards e compare pelos critérios que importam para a sua tarefa (raciocínio, ferramentas, contexto, multimodalidade e custo).
{{< /alert >}}

Um exemplo prático de que benchmark não é tudo: o Fabio Akita [comparou as principais LLMs](https://akitaonrails.com/2026/01/11/ai-agents-comparando-as-principais-llm-no-desafio-de-zig/) (janeiro/2026) numa tarefa real, atualizar um projeto em Zig. Só um modelo terminou em dois prompts, os outros precisaram de mais insistência, e nenhum dos modelos abertos testados concluiu. Ele mesmo avisa que é um teste de um problema só e que não dá para generalizar. Mas é exatamente esse o ponto: **o benchmark que mais importa é o do seu problema**.

### Comparando modelos locais com o promptfoo

O [promptfoo](https://www.promptfoo.dev/) é uma ferramenta de código aberto para testar prompts e modelos com testes automáticos, como testes unitários de código. E ele tem suporte ao [Ollama](https://www.promptfoo.dev/docs/providers/ollama/).

Crie uma pasta com o arquivo `promptfooconfig.yaml`:

```yaml
# Compara dois modelos locais do Ollama com os mesmos prompts e testes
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

Baixe os modelos e rode a avaliação (o promptfoo precisa do Node.js 22.22 ou mais novo):

```bash
ollama pull qwen3.5:0.8b
ollama pull qwen3.5:4b

npx promptfoo@0.126.0 eval -c promptfooconfig.yaml -j 1 --no-cache

# Abre o resultado no navegador
npx promptfoo@0.126.0 view
```

O resultado está na imagem do início do post: o `qwen3.5:0.8b` acertou 1 de 3 comandos e o `qwen3.5:4b` acertou os 3, em 23 segundos. O `-j 1` roda um teste por vez, o que evita disputa de memória na GPU, e o `temperature: 0` deixa as respostas mais previsíveis entre uma execução e outra. Troque os pedidos pelos do seu dia a dia e você terá o **seu** benchmark.

## Harness: o carro em volta do motor

O harness (também chamado de agente de código) é o que transforma o modelo num assistente que **faz** coisas: lê o projeto, edita arquivos, roda testes, consulta a documentação. Os mais conhecidos, com os changelogs que acompanho para saber das novidades:

| Ferramenta | Tipo | Empresa | Destaques (novembro/2026) |
|---|---|---|---|
| [Claude Code](https://code.claude.com/docs/en/changelog) | Terminal, VS Code e desktop | Anthropic | MCP, skills e plugins; funciona com o Ollama pela API compatível com a Anthropic |
| [OpenCode](https://opencode.ai/changelog) | Terminal e desktop, código aberto | Anomaly | MCP; funciona com o Ollama pela API compatível com a OpenAI ([passo a passo neste post](/primeiros-passos-com-opencode/)) |
| [Codex](https://learn.chatgpt.com/docs/changelog) | Terminal, app, IDE e nuvem | OpenAI | MCP e skills |
| [GitHub Copilot](https://github.blog/changelog/) | IDE, terminal e app | GitHub | Modelos próprios (BYOK) e o Copilot CLI |
| [Cursor](https://cursor.com/pt-BR/changelog) | IDE | Anysphere | Agentes na nuvem e Agent SDK com skills e conexões MCP |
| [Devin Desktop](https://docs.devin.ai/desktop/changelog) (antigo [Windsurf](https://windsurf.com/changelog/vscode)) | IDE | Cognition | MCP e skills |
| [Antigravity](https://antigravity.google/changelog) | Desktop, terminal e extensões | Google | MCP e skills; modelos locais só pelo SDK |
| [Kiro](https://kiro.dev/changelog/) | IDE, terminal e web | AWS | Focado em desenvolvimento guiado por especificação (SDD) |
| [Hermes Agent](https://hermes-ai.net/changelog/) | Terminal, desktop e bots, código aberto | Nous Research | MCP, skills e modelos locais; o [Minions](https://github.com/agent37-platform/minions) é um painel web para as tarefas dele |

Os apps de chat ([ChatGPT](https://help.openai.com/en/articles/6825453-chatgpt-release-notes) e [Gemini](https://gemini.google/release-notes/)) também ganham recursos de agente a cada versão, mas são feitos para conversar, não para trabalhar dentro do seu projeto. E, para quem quer **construir** os próprios agentes, existem frameworks como o [ADK do Google](https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/adk?hl=pt-br) e o [LangChain](/primeiros-passos-com-langchain/).

### Usando um harness com o Ollama

O jeito mais fácil é o `ollama launch`, que configura e abre o harness já apontando para o Ollama. Na versão testada (veja o quadro "Ambiente dos testes"), a lista de integrações (`ollama launch --help`) inclui Claude Code, Codex, Copilot CLI, OpenCode, Hermes Agent, Cline, Qwen Code e VS Code, entre outras:

```bash
ollama launch claude
ollama launch opencode
```

Eu preferi configurar o Claude Code manualmente, para entender o que acontece. Adicione esta função ao `~/.bashrc` (Ubuntu) ou ao `~/.zshrc` (macOS). Ela muda as variáveis só para o comando executado por ela, sem afetar o uso normal do Claude Code:

```bash
# Claude Code usando os modelos locais do Ollama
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

| Variável | Função |
|---|---|
| `ANTHROPIC_BASE_URL` | Envia as requisições para o Ollama local em vez da API da Anthropic (a variável `CLAUDE_LOCAL_URL` troca o endereço, como faço no post do [LiteLLM](/primeiros-passos-com-litellm/)) |
| `ANTHROPIC_AUTH_TOKEN` e `ANTHROPIC_API_KEY` | Um token qualquer (o Ollama local não valida; a variável `CLAUDE_LOCAL_TOKEN` troca o token) e a chave vazia, para não usar uma chave da Anthropic |
| `ANTHROPIC_DEFAULT_*_MODEL` e `CLAUDE_CODE_SUBAGENT_MODEL` | Fazem os apelidos internos (`opus`, `sonnet`, `haiku`) e os subagentes usarem o modelo local |
| `CLAUDE_CODE_MAX_CONTEXT_TOKENS` | Informa o contexto real do modelo. Sem ela, o Claude Code não reconhece o modelo, assume 1 milhão de tokens e avisa no início |

{{< alert icon="circle-info" >}}
**Contexto para agentes.** O prompt de sistema de um harness é grande, por isso os agentes precisam de bem mais contexto que o padrão do Ollama. Configure o servidor com o valor da linha "Agentes de código" da tabela de [tamanho do contexto](/primeiros-passos-com-ollama/#tamanho-do-contexto). Com esse contexto, cada pedido simples levou de 1 a 4 minutos no meu notebook. Funciona, mas tenha paciência e prefira tarefas pequenas.
{{< /alert >}}

Uso:

```bash
source ~/.bashrc   # ou: source ~/.zshrc
cd ~/git/meu-projeto
claude-local

# Com outro modelo
OLLAMA_AGENT_MODEL=qwen3-coder:30b claude-local
```

Testei também o [OpenCode](/primeiros-passos-com-opencode/), um harness de código aberto que encontra os modelos do Ollama sozinho, e o [LiteLLM](/primeiros-passos-com-litellm/), um *gateway* que deixa o Claude Code, o OpenCode e os seus scripts usarem os mesmos modelos por um só endereço, com troca automática entre a nuvem e o modelo local.

## Skills: o manual no porta-luvas

As [Agent Skills](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills) foram criadas pela Anthropic e, em dezembro/2025, viraram um [padrão aberto](https://agentskills.io/home) adotado por várias ferramentas (Claude Code, Codex, Cursor, GitHub Copilot, OpenCode, Gemini, Kiro e outras). Uma skill é uma pasta com um arquivo `SKILL.md` e, se precisar, scripts, referências e modelos.

O segredo é a **revelação progressiva** (*progressive disclosure*): o agente carrega só o nome e a descrição de todas as skills (cerca de 100 tokens cada). Quando o seu pedido combina com uma descrição, ele lê o `SKILL.md` inteiro; e só abre os outros arquivos da pasta se precisar. Assim, você pode ter dezenas de skills sem lotar o contexto, o que é ótimo para modelos locais, que têm contexto pequeno.

A [especificação](https://agentskills.io/specification) exige dois campos no cabeçalho: `name` (letras minúsculas, números e hífens, igual ao nome da pasta) e `description` (o que a skill faz e **quando** usá-la). Criei uma skill simples no projeto, em `.claude/skills/explicar-comando/SKILL.md`:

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

No Claude Code, as skills do projeto ficam em `.claude/skills/` e as pessoais em `~/.claude/skills/`. Você pode chamar uma skill com `/explicar-comando` ou deixar o agente decidir pela descrição. Testei com o modelo local:

```bash
claude-local -p "Use a skill explicar-comando para explicar: docker run --rm -p 8080:80 nginx" --allowedTools "Skill"
```

O `qwen3.5:4b` seguiu o roteiro da skill: mostrou o comando, explicou cada parte e terminou com "Comando seguro para testar." (resultado na imagem da seção de MCP).

Onde encontrar skills prontas:

- [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills): as skills oficiais da Anthropic (documentos, planilhas, PDFs, criação de skills, servidores MCP...);
- [obra/superpowers](https://github.com/obra/superpowers/tree/main/skills): skills para um fluxo de desenvolvimento disciplinado (brainstorming, escrita de planos, TDD, depuração sistemática, revisão de código);
- [skills.sh](https://www.skills.sh/): diretório e ranking de skills da comunidade, que se instalam com `npx skills add DONO/REPOSITÓRIO`;
- [agentskills.io](https://agentskills.io/home): a especificação e a lista de ferramentas compatíveis.

{{< alert >}}
**Leia antes de instalar.** Uma skill pode trazer scripts que o agente vai executar no seu computador. Trate uma skill de terceiros como qualquer código baixado da Internet: leia o `SKILL.md` e os scripts antes de usar.
{{< /alert >}}

## MCP: a porta USB-C dos agentes

O [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) é um padrão aberto para ligar aplicações de IA a sistemas externos. A própria documentação usa a analogia da porta USB-C: em vez de cada ferramenta inventar o seu conector, todo mundo usa o mesmo. Hoje o projeto é mantido sob a Linux Foundation, com SDKs para várias linguagens no [GitHub](https://github.com/modelcontextprotocol).

São três papéis:

- **Host**: a aplicação que você usa (Claude Code, Cursor, OpenCode...);
- **Cliente**: o conector, dentro do host, que conversa com um servidor;
- **Servidor**: o programa que oferece ferramentas (*tools*), dados (*resources*) e prompts prontos. Ex.: GitHub, banco de dados, documentação, navegador.

{{< mermaid >}}
flowchart LR
  subgraph host["Host: Claude Code"]
    cliente1["Cliente MCP"]
    cliente2["Cliente MCP"]
  end
  modelo{"Modelo<br/>qwen3.5:4b (Ollama)"}
  host <-->|"pede e recebe texto"| modelo
  cliente1 <-->|"stdio"| time["Servidor MCP time<br/>get_current_time"]
  cliente2 <-->|"HTTP"| docs["Servidor MCP de documentação<br/>(ex.: Context7)"]
{{< /mermaid >}}

Um modelo local não sabe que horas são (ele só conhece o que aprendeu no treinamento). Por isso, testei com o servidor oficial de exemplo [mcp-server-time](https://github.com/modelcontextprotocol/servers/tree/main/src/time), que roda com o `uvx` (instale o [uv](https://docs.astral.sh/uv/)). Crie o arquivo `mcp.json` no projeto:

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

E rode o Claude Code com o modelo local, liberando só a ferramenta de horário:

```bash
claude-local -p "Que horas são agora em São Paulo? Use a ferramenta de horário." --mcp-config mcp.json --strict-mcp-config --allowedTools "mcp__time__get_current_time"
```

{{< figure src="claude-code-ollama.png" alt="Terminal com dois testes do Claude Code usando o modelo local qwen3.5:4b pelo Ollama. No primeiro, com o servidor MCP de horário, ele responde que são 02:45 da manhã em São Paulo, domingo, 29 de novembro de 2026. No segundo, com a skill explicar-comando, ele mostra o comando docker run --rm -p 8080:80 nginx, explica docker run, --rm, -p 8080:80 e nginx, e termina com Comando seguro para testar" caption="Claude Code com o modelo local: o MCP trouxe a hora certa e a skill definiu o formato da explicação." >}}

O modelo chamou a ferramenta e respondeu com a hora certa. Para deixar um servidor MCP configurado de vez, sem o `--mcp-config`, use o `claude mcp add` (o escopo `user` vale para todos os seus projetos; o `project` grava um `.mcp.json` para compartilhar com o time):

```bash
claude mcp add --scope user --transport stdio time -- uvx mcp-server-time==2026.11.27 --local-timezone=America/Sao_Paulo
claude mcp list
```

Onde encontrar servidores MCP:

- [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers): os servidores de referência (time, fetch, git, filesystem...);
- [Registro oficial](https://github.com/modelcontextprotocol/registry) e o diretório da comunidade [MCP Server Hub](https://mcpserverhub.com/);
- [Docker MCP Catalog](https://hub.docker.com/mcp): centenas de servidores empacotados como imagens Docker, gerenciados pelo MCP Toolkit do Docker Desktop;
- [Context7](https://context7.com/): entrega ao agente a documentação **atualizada** das bibliotecas, o que ajuda muito com modelos que foram treinados há meses (configuração com `npx ctx7 setup`).

{{< alert >}}
**MCP também é código de terceiros.** Um servidor MCP pode ler arquivos, acessar a rede e usar as suas credenciais. Instale só de fontes confiáveis, fixe a versão (como o `==2026.11.27` acima), libere só as ferramentas necessárias e nunca grave tokens em arquivos versionados.
{{< /alert >}}

## RPI e SDD: planejar antes de codificar

Com o harness, as skills e o MCP prontos, falta o mais importante: **como** trabalhar com o agente. Pedir "crie um sistema de login" e esperar o melhor (o famoso *vibe coding*) costuma gerar código que funciona pela metade e é difícil de manter. Dois métodos ganharam força em 2026.

### RPI: Research, Plan, Implement

O RPI (pesquisar, planejar, implementar) divide o trabalho em três fases, cada uma numa **sessão nova** do agente e com um **arquivo** como resultado:

{{< mermaid >}}
flowchart LR
  P["Problema bem descrito"] --> R["Research<br/>entender o código e registrar fatos<br/>(RESEARCH.md)"]
  R --> RR{"Você revisa"}
  RR --> PL["Plan<br/>fases pequenas e testáveis<br/>(PLAN.md)"]
  PL --> PR{"Você revisa"}
  PR --> I["Implement<br/>uma fase por vez, com testes<br/>e commit a cada fase"]
  I --> IR{"Você revisa"}
  IR -->|"próxima fase"| I
{{< /mermaid >}}

Na fase de pesquisa, o agente só levanta fatos (é proibido propor solução). No plano, ele divide o trabalho em tarefas pequenas, cada uma com o teste que comprova que funcionou. Na implementação, ele executa uma fase por vez. Como cada fase começa com o contexto limpo e o "estado" fica nos arquivos, o agente não se perde em conversas longas. O [Tyler Burleigh](https://tylerburleigh.com/blog/2026/02/22/) descreve o fluxo com revisões entre as fases e cita que o desempenho dos modelos cai quando o contexto passa de cerca de 40% da janela. Também gostei do artigo da [Code Dimension](https://blog.codedimension.com.br/post/rpi-research-plan-implement-com-ia-e-openspec/).

**Por que isso combina com o Ollama:** modelos locais têm contexto pequeno e erram mais em tarefas longas. Com o RPI, você pode usar um modelo grande da nuvem para pesquisar e planejar (onde a qualidade faz mais diferença) e um modelo local para implementar fases pequenas e bem descritas do `PLAN.md`. Uma forma prática de continuar uma tarefa quando os tokens da assinatura estão acabando: peça ao modelo da nuvem um `PLAN.md` com passos pequenos e numerados e, no `claude-local`, peça "leia o PLAN.md e execute só o passo 1". Revise, teste e peça o próximo passo.

### SDD: Spec-Driven Development

O SDD (desenvolvimento guiado por especificação) vai um passo além: a **especificação** (o que o sistema deve fazer, as regras de negócio e os critérios de aceite) vira a fonte da verdade, e o código é derivado dela. A [SoftDesign](https://www.softdesign.com.br/blog/spec-driven-development/) e a série da [Data Science Academy](https://blog.dsacademy.com.br/spec-driven-development-a-nova-arquitetura-de-engenharia-de-software-na-era-dos-agentes-de-ia-parte-1/) ([parte 2](https://blog.dsacademy.com.br/spec-driven-development-a-nova-arquitetura-de-engenharia-de-software-na-era-dos-agentes-de-ia-parte-2/) e [parte 3](https://blog.dsacademy.com.br/spec-driven-development-a-nova-arquitetura-de-engenharia-de-software-na-era-dos-agentes-de-ia-parte-3/)) explicam bem os artefatos: `SPEC.md` (o quê e por quê), `PLAN.md` (como), `TASKS.md` (tarefas pequenas) e uma "constituição" com as regras que nunca mudam. Para ver o método aplicado no Claude Code, leia o artigo [Using Spec-Driven Development with Claude Code](https://heeki.medium.com/using-spec-driven-development-with-claude-code-4a1ebe5d9f29) (em inglês).

Um cuidado que esses artigos repetem: especificação desatualizada transforma o SDD em "cascata automatizada". Comece pequeno, versione as especificações no Git e revise tudo.

Duas ferramentas de código aberto (licença MIT) ajudam a seguir o método, e as duas funcionam **instalando skills** no seu harness:

**[Spec Kit](https://github.com/github/spec-kit)** (GitHub), que exige Python 3.11+ e o [uv](https://docs.astral.sh/uv/):

```bash
uv tool install specify-cli
specify init meu-projeto --integration claude
```

No meu teste (versão no quadro do início do post), o comando criou a pasta `.specify/` (modelos e a constituição) e nove skills em `.claude/skills/`. Dentro do agente, o fluxo é `/speckit-constitution` → `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.

**[OpenSpec](https://github.com/Fission-AI/OpenSpec)**, mais leve e pensado para projetos que já existem, que exige o Node.js 22.20 ou mais novo:

```bash
cd meu-projeto
npx @fission-ai/openspec@2.2.0 init --tools claude,opencode --scope project
```

No meu teste, ele criou a pasta `openspec/` e sete skills em `.claude/skills/` (e em `.agents/skills/`, para o OpenCode). O fluxo é `/openspec-propose "sua ideia"` → `/openspec-apply-change` → `/openspec-archive-change`. A telemetria vem ligada; para desligar: `npx @fission-ai/openspec@2.2.0 config set telemetry.enabled false`.

### Por que tanto projeto com agentes dá errado

A [Harvard Business Review](https://hbr.org/2025/10/why-agentic-ai-projects-fail-and-how-to-set-yours-up-for-success) publicou, em outubro/2025, um artigo de uma analista do Gartner sobre por que tantos projetos com agentes de IA fracassam. A conclusão do resumo é que agentes só dão retorno para quem os adota com disciplina e intenção estratégica. No nível individual, vale o mesmo: escolher o modelo pela tarefa, escrever bons prompts, dar ao agente as skills e as ferramentas certas, planejar antes de codificar e revisar tudo.

## E para encerrar...

Resumindo o que aprendi:

1. **Prompt:** instrução, contexto, dados e formato de saída. Exemplos (few-shot) e passo a passo (chain-of-thought) fazem diferença, mas não salvam um modelo pequeno demais.
2. **Modelo:** use os leaderboards para fazer a lista curta e o promptfoo para decidir com os seus próprios testes.
3. **Harness:** é o carro em volta do motor; quase todos falam MCP e skills, e vários funcionam com o Ollama.
4. **Skills e MCP:** dão ao agente conhecimento sob demanda e acesso a ferramentas, sem lotar o contexto.
5. **RPI e SDD:** pesquisar, planejar e especificar antes de codificar, com arquivos como memória.

Para colocar isso em prática, veja os posts do [OpenCode](/primeiros-passos-com-opencode/) e do [LiteLLM](/primeiros-passos-com-litellm/). Se você ainda não instalou o Ollama, comece pelo post [Primeiros passos com Ollama](/primeiros-passos-com-ollama/). Dúvidas, correções e sugestões de ferramentas são bem-vindas nos comentários.

Até a próxima!

## Referências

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
