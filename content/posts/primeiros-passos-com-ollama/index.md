---
title: "Primeiros passos com Ollama: IA no seu computador (Ubuntu e macOS)"
slug: "primeiros-passos-com-ollama"
date: 2026-11-29T09:31:25-03:00
lastmod: 2026-11-30T02:37:47-03:00
draft: false
categories: ["ia", "tutoriais"]
tags: ["ia", "ollama", "llm", "linux"]
description: "Como instalar, configurar e usar o Ollama para rodar modelos de IA no Ubuntu e no macOS, escolher o modelo certo e quando vale usar o Ollama Cloud."
---

{{< alert icon="circle-info" >}}
**Atualizado em:** 30/11/2026
{{< /alert >}}

{{< figure src="feature.png" alt="Terminal do Ubuntu 26.04 com três comandos: ollama -v, que responde ollama version is 0.40.19; ollama run qwen3.5:4b com a opção --think=false, que explica em uma frase, em português, o que é um container; e ollama ps, que mostra o modelo qwen3.5:4b ocupando 3.1 GB e rodando 100% na GPU" caption="Uma conversa com um modelo rodando no meu notebook, sem Internet e sem pagar nada por isso." >}}

Olá!

Desde que comecei o MBA em Engenharia de Software com IA (comentei sobre ele no post [Primeiros passos com LangChain](/primeiros-passos-com-langchain/)), uso assistentes de IA todos os dias. Uma situação se repetia: os tokens da assinatura acabavam no meio de uma tarefa e eu ficava parado esperando o limite renovar. Além disso, nem tudo o que eu escrevo deveria sair do meu computador, e nem sempre há Internet por perto.

Foi assim que comecei a usar o [Ollama](https://ollama.com), uma ferramenta de código aberto (licença MIT) que baixa e executa modelos de linguagem (LLMs) abertos **no seu próprio computador**. Neste post, mostro como instalar, configurar e usar o Ollama no Ubuntu (22.04, 24.04 e 26.04, amd64) e no macOS (Apple Silicon e Intel), como escolher um modelo que caiba na sua máquina e quando vale a pena usar o serviço pago na nuvem.

O post é voltado para quem está começando. Se você já sabe o que é um LLM, pode pular direto para a [instalação](#instalando-no-ubuntu-2204-2404-e-2604).

{{< ambiente-teste >}}

## Entendendo com analogias

Antes dos comandos, vale entender os termos que vão aparecer. Usei algumas analogias que me ajudaram:

| Conceito | Analogia |
|---|---|
| **Modelo (LLM)** | Um "cérebro" já treinado, salvo num arquivo grande (de 1 GB a centenas de GB). Cada modelo é bom em coisas diferentes, como profissionais de áreas diferentes. |
| **Ollama** | Um tocador de música: você escolhe o "disco" (modelo), ele baixa e "toca" (executa), e qualquer programa pode pedir uma música pela API. |
| **Parâmetros (ex.: 4b)** | A quantidade de "conexões" do cérebro, em bilhões. Mais parâmetros costumam dar respostas melhores, mas exigem mais memória e são mais lentos. |
| **Quantização (ex.: `Q4_K_M`)** | Como um MP3 em relação a um CD: o arquivo fica bem menor, com pouca perda de qualidade. |
| **GPU e VRAM** | Uma bancada de trabalho pequena e muito rápida. Se o modelo cabe inteiro nela, a resposta sai rápido. |
| **CPU e RAM** | O depósito: cabe muito mais coisa, mas buscar coisas lá é mais lento. Um modelo maior que a VRAM fica dividido entre a bancada e o depósito. |
| **Contexto (tokens)** | O tamanho da mesa de reunião: quanto texto (conversa, código, arquivos) o modelo consegue "ver" de uma vez. Mesa maior ocupa mais memória. |
| **Token** | Um pedaço de palavra. Em português, uma palavra costuma virar de 1 a 3 tokens. |
| **Thinking (raciocínio)** | O "rascunho" que alguns modelos escrevem antes de responder. Melhora respostas difíceis, mas demora mais. |
| **Tools (ferramentas)** | As "mãos" do modelo: a capacidade de pedir a um programa para executar ações (ler arquivos, rodar comandos, buscar na web). Agentes precisam disso. |

## Como as peças se conectam

{{< mermaid >}}
flowchart LR
  voce(["Você"])
  subgraph pc["Seu computador"]
    cli["Terminal<br/>ollama run"]
    apps["Programas e agentes<br/>(curl, Python, Claude Code, OpenCode)"]
    servidor["Servidor do Ollama<br/>127.0.0.1:11434"]
    modelos[("Modelos baixados<br/>(arquivos GGUF)")]
    hw["GPU (VRAM) ou CPU (RAM)"]
  end
  biblioteca[("ollama.com/library<br/>biblioteca de modelos")]
  nuvem[("Ollama Cloud<br/>(opcional, com conta)")]

  voce --> cli
  voce --> apps
  cli --> servidor
  apps -->|"API nativa, OpenAI e Anthropic"| servidor
  servidor <--> modelos
  servidor --> hw
  servidor -->|"ollama pull"| biblioteca
  servidor -.->|"modelos -cloud"| nuvem
{{< /mermaid >}}

Resumindo: o Ollama é um **servidor** que fica rodando em segundo plano no endereço `127.0.0.1:11434` (só a sua máquina acessa). O comando `ollama` no terminal, os seus scripts e os agentes de código conversam com esse servidor. Ele carrega o modelo na GPU (se houver uma compatível) ou na CPU e devolve a resposta.

## O que você precisa

| Item | Ubuntu (amd64) | macOS |
|---|---|---|
| Sistema | 22.04, 24.04 ou 26.04 | macOS 14 (Sonoma) ou mais novo |
| GPU (opcional, mas recomendada) | NVIDIA com driver 550 ou mais novo, ou AMD com ROCm v7 | Apple Silicon (M1 em diante) usa a GPU via Metal; Macs Intel usam só a CPU |
| Memória | 8 GB de RAM para modelos pequenos; 16 GB ou mais é bem melhor | 8 GB de memória unificada para modelos pequenos; 16 GB ou mais é bem melhor |
| Disco | Cerca de 5 GB para o Ollama e um modelo pequeno | Idem |

Sem GPU também funciona, só que mais devagar. Para conferir a GPU NVIDIA e a versão do driver no Ubuntu:

```bash
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv
```

No meu notebook (a máquina está no quadro "Ambiente dos testes", no início do post), a saída foi:

```text
name, memory.total [MiB], driver_version
NVIDIA GeForce RTX 3050 6GB Laptop GPU, 6144 MiB, 595.99.02
```

{{< alert icon="circle-info" >}}
A documentação do Ollama exige **compute capability 5.0 ou maior e driver 550 ou mais novo** para GPUs NVIDIA (placas com compute capability de 5.0 a 6.2 precisam do driver 570 ou mais novo). Confira a sua placa em [CUDA GPUs](https://developer.nvidia.com/cuda-gpus) e a lista completa no [suporte a GPUs do Ollama](https://docs.ollama.com/gpu). Com um driver mais antigo, o Ollama funciona, mas só na CPU.
{{< /alert >}}

## Instalando no Ubuntu (22.04, 24.04 e 26.04)

A forma oficial é o script de instalação do Ollama. Ele baixa o programa para `/usr/local`, cria o usuário de sistema `ollama` e um serviço do systemd que inicia junto com o computador.

**1. Instale as dependências.** O instalador atual baixa um arquivo `.tar.zst` e **falha** se o pacote `zstd` não estiver instalado (testei nas três versões do Ubuntu e o erro é o mesmo):

```bash
sudo apt update
sudo apt install -y curl zstd
```

**2. Baixe e leia o script antes de executá-lo.** É um hábito que eu recomendo para qualquer comando do tipo `curl ... | sh`, já que ele vai rodar com `sudo`:

```bash
curl -fsSL https://ollama.com/install.sh -o install-ollama.sh
less install-ollama.sh
```

**3. Execute o script:**

```bash
sh install-ollama.sh
```

Se preferir o comando de uma linha da [documentação oficial](https://docs.ollama.com/linux), ele faz exatamente a mesma coisa:

```bash
curl -fsSL https://ollama.com/install.sh | sh
```

{{< figure src="instalacao-ubuntu.png" alt="Saída do script de instalação do Ollama no Ubuntu 26.04: primeiro um erro dizendo que esta versão exige o zstd; depois de instalar o zstd, as mensagens Installing ollama to /usr/local, Downloading ollama-linux-amd64.tar.zst, The Ollama API is now available at 127.0.0.1:11434 e Install complete" caption="Teste num container Ubuntu 26.04: sem o zstd, o instalador para com erro; depois de instalá-lo, a instalação termina normalmente. O aviso de GPU aparece porque o container não tem GPU; numa máquina com o driver NVIDIA instalado, a mensagem é NVIDIA GPU installed." >}}

**4. Confira a instalação:**

```bash
ollama -v
systemctl status ollama --no-pager
```

A saída esperada do primeiro comando é parecida com `ollama version is 0.40.19` (a versão testada, que está no quadro do início do post). O segundo comando deve mostrar o serviço como `active (running)`.

Para fixar uma versão específica (útil para repetir a mesma instalação em várias máquinas), use a variável `OLLAMA_VERSION`:

```bash
curl -fsSL https://ollama.com/install.sh | OLLAMA_VERSION=0.40.19 sh
```

{{< alert icon="lightbulb" >}}
**Placa NVIDIA:** se o driver já estiver instalado (o `nvidia-smi` funciona), o script detecta a GPU e não instala mais nada. Se ele encontrar uma placa NVIDIA sem driver, tenta instalar o driver CUDA pelo repositório da NVIDIA. No Ubuntu, eu prefiro instalar o driver antes, pelo aplicativo "Programas e atualizações" (aba "Drivers adicionais") ou com `sudo ubuntu-drivers install`, e só depois rodar o instalador do Ollama.
{{< /alert >}}

## Instalando no macOS (Apple Silicon e Intel)

No macOS, o Ollama é um aplicativo com ícone na barra de menus. A forma descrita na [documentação oficial](https://docs.ollama.com/macos) é:

1. Baixe o arquivo `Ollama.dmg` em [ollama.com/download](https://ollama.com/download).
2. Abra o arquivo e arraste o Ollama para a pasta **Aplicativos**.
3. Abra o Ollama. Na primeira execução, ele pede permissão para criar o atalho do comando `ollama` em `/usr/local/bin`. Aceite.

Também existem duas alternativas pelo terminal:

```bash
# Script oficial (o mesmo do Linux; no macOS, ele instala o app em /Applications)
curl -fsSL https://ollama.com/install.sh | sh

# Homebrew (cask oficial ollama-app, exige macOS 14 ou mais novo)
brew install --cask ollama-app
```

Depois de instalar, abra o Terminal e confira:

```bash
ollama -v
```

{{< alert icon="circle-info" >}}
**Apple Silicon x Intel:** nos Macs com chip M1, M2, M3, M4 ou mais novo, o Ollama usa a GPU pelo Metal e a memória unificada (RAM e VRAM são a mesma memória). Nos Macs Intel, ele usa **somente a CPU**, então prefira modelos pequenos. O Ollama no macOS se atualiza sozinho e abre junto com a sessão. Para mudar isso, procure "Itens de Início" nos Ajustes do Sistema e desligue o Ollama em "Permitir em segundo plano".
{{< /alert >}}

## Primeira conversa

Com o Ollama instalado, baixe um modelo e converse com ele. Comecei pelo `qwen3.5:4b` (3,3 GB), que entende português, cabe numa GPU de 6 GB e também roda só com a CPU (mais devagar):

```bash
# Baixar o modelo (só na primeira vez)
ollama pull qwen3.5:4b

# Conversar no modo interativo (digite /bye para sair)
ollama run qwen3.5:4b
```

Dentro do modo interativo, além de fazer perguntas, você pode usar comandos que começam com `/`: `/?` mostra a ajuda, `/set think` e `/set nothink` ligam e desligam o raciocínio, e `/bye` sai.

Também dá para fazer uma pergunta só, direto do terminal:

```bash
ollama run qwen3.5:4b --think=false "Explique em pt-BR, em até 3 frases, a diferença entre ENTRYPOINT e CMD em um Dockerfile."
```

{{< alert icon="lightbulb" >}}
**Por que `--think=false`?** O `qwen3.5` é um modelo com raciocínio (*thinking*) ligado por padrão. No meu primeiro teste, sem essa opção, ele passou mais de 2 minutos escrevendo o "rascunho" (milhares de tokens) antes de responder uma pergunta simples. Com `--think=false`, a resposta veio em cerca de 5 segundos. Deixe o raciocínio ligado para problemas difíceis (lógica, matemática, depuração) e desligado para perguntas diretas. A opção `--hidethinking` só **esconde** o rascunho; o modelo continua pensando (e demorando).
{{< /alert >}}

Um detalhe importante: na resposta do teste acima, o modelo disse que o `CMD` é substituído por `docker run --entrypoint`, o que está **errado** (o `--entrypoint` substitui o `ENTRYPOINT`; o `CMD` é substituído pelos argumentos passados depois do nome da imagem). Modelos pequenos erram com mais frequência que os grandes. **Sempre confira** a resposta, principalmente comandos e código, antes de usar.

## Comandos do dia a dia

| O que fazer | Comando |
|---|---|
| Baixar ou atualizar um modelo | `ollama pull qwen3.5:4b` |
| Conversar | `ollama run qwen3.5:4b` |
| Listar os modelos baixados | `ollama list` |
| Ver os modelos carregados na memória (e se estão na GPU ou na CPU) | `ollama ps` |
| Ver detalhes de um modelo (contexto, capacidades, licença) | `ollama show qwen3.5:4b` |
| Descarregar um modelo da memória | `ollama stop qwen3.5:4b` |
| Remover um modelo do disco | `ollama rm qwen3.5:4b` |
| Ajuda | `ollama --help` e `ollama run --help` |

O `ollama ps` é o comando que mais uso. A coluna `PROCESSOR` mostra onde o modelo está rodando:

{{< figure src="ollama-ps.png" alt="Saída do comando ollama ps em três situações no notebook com RTX 3050 de 6 GB: com contexto de 4096 tokens o modelo qwen3.5:4b ocupa 3.1 GB e roda 100% na GPU; com contexto de 32768 tokens ocupa 3.7 GB e continua 100% na GPU; com contexto de 65536 tokens ocupa 4.6 GB e fica dividido em 4% CPU e 96% GPU" caption="O mesmo modelo com três tamanhos de contexto: quanto maior a \"mesa de reunião\", mais memória ele usa." >}}

- `100% GPU`: o modelo coube inteiro na placa de vídeo. É o cenário mais rápido (no meu notebook, cerca de 47 tokens por segundo com o `qwen3.5:4b`).
- `100% CPU`: sem GPU compatível (ou sem driver). Funciona, mas é bem mais lento.
- Algo como `4%/96% CPU/GPU`: o modelo não coube inteiro na VRAM e uma parte ficou na RAM. Quanto mais na GPU, melhor.

Os modelos ficam em `/usr/share/ollama/.ollama/models` no Linux e em `~/.ollama/models` no macOS.

## Escolhendo o modelo certo

A biblioteca de modelos fica em [ollama.com/library](https://ollama.com/library) (e em [ollama.com/search](https://ollama.com/search), com filtros como *tools*, *thinking* e *vision*). Cada modelo tem vários tamanhos, chamados de **tags**: `qwen3.5:0.8b`, `qwen3.5:4b`, `qwen3.5:9b` e assim por diante. Escolher bem é o que separa uma experiência boa de uma frustrante. Eu sigo quatro perguntas:

**1. Para que vou usar?** Chat e explicações, programação, tradução, agentes de código ou imagens (*vision*) pedem modelos diferentes.

**2. Cabe na minha máquina?** Regra prática: o tamanho do download, mais 20% a 50% para o contexto, precisa caber na VRAM da GPU (ou na memória unificada do Mac). Se não couber, o Ollama divide entre GPU e CPU, e fica mais lento. Na CPU, o limite é a RAM livre.

| Memória disponível (VRAM ou memória unificada) | Tamanho de modelo que costuma caber bem |
|---|---|
| Sem GPU, 8 GB de RAM | Até ~2 GB (ex.: `qwen3.5:0.8b`, `qwen3.5:2b`) |
| 6 a 8 GB | Até ~4 GB (ex.: `qwen3.5:4b`, `translategemma:4b`) |
| 12 a 16 GB | Até ~8 GB (ex.: `qwen3.5:9b`, `gemma4:12b`) |
| 24 GB ou mais | Até ~20 GB (ex.: `gpt-oss:20b`, `qwen3-coder:30b`) |

**3. Tem as capacidades de que preciso?** Para agentes (Claude Code, OpenCode), o modelo precisa da capacidade `tools`. Confira com `ollama show MODELO`, na seção `Capabilities`.

**4. A licença permite o meu uso?** O `ollama show` e a página do modelo mostram a licença (Apache 2.0, MIT, termos próprios etc.). Leia antes de usar no trabalho.

Os modelos que testei ou que recomendo para começar (tamanhos da biblioteca do Ollama em novembro/2026):

| Uso | Modelo | Download | Observações |
|---|---|---|---|
| Máquinas modestas, testes rápidos | `qwen3.5:0.8b` | 1,2 GB | Rápido, mas erra bastante (no meu comparativo, acertou 1 de 3 comandos) |
| Chat, explicações e código curto em pt-BR e en-US | `qwen3.5:4b` | 3,3 GB | tools, thinking e vision; cabe numa GPU de 6 GB |
| Mais qualidade no chat (mais lento) | `qwen3.5:9b` | 6,6 GB | tools, thinking e vision |
| Tradução (55 idiomas) | `translategemma:4b` | 3,3 GB | Do Google, feito só para tradução, com formato de prompt próprio (veja a página do modelo) |
| Uso geral do Google | `gemma4:12b` | 7,7 GB | Texto e imagem, contexto de até 256 mil tokens |
| Agentes de código | `qwen3-coder:30b` ou `north-mini-code-1.0` | 19 GB | Modelos *Mixture-of-Experts*: 30 bilhões de parâmetros, mas só ~3 bilhões ativos por token |
| Raciocínio, da OpenAI com pesos abertos | `gpt-oss:20b` | 14 GB | Precisa de 16 GB ou mais |

{{< alert icon="lightbulb" >}}
**Analogia do Mixture-of-Experts (MoE):** é uma empresa com 30 especialistas em que cada pergunta é respondida por apenas 3 deles. A empresa ocupa um prédio grande (memória), mas o trabalho de cada resposta é feito por uma equipe pequena (velocidade). Por isso, modelos MoE continuam usáveis mesmo quando parte deles fica na RAM.
{{< /alert >}}

Por fim, o melhor modelo é aquele que resolve **o seu** problema. Teste dois ou três candidatos com as suas próprias perguntas. No post [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/), mostro como comparar modelos de forma automática com o promptfoo e o Ollama.

## Configurando o Ollama

### Tamanho do contexto

Este é o ajuste que mais faz diferença. Segundo a [documentação de contexto](https://docs.ollama.com/context-length), o Ollama escolhe o contexto padrão pela VRAM: **4 mil tokens** com menos de 24 GB, 32 mil de 24 a 48 GB e 256 mil com 48 GB ou mais. No meu notebook, o log confirmou: `default_num_ctx=4096`.

Qual contexto usar (esta tabela é a referência dos outros posts desta série):

| Uso | Contexto (tokens) | No meu notebook, com o `qwen3.5:4b` |
|---|---|---|
| Perguntas curtas e chat | `4096` (o padrão com menos de 24 GB de VRAM) | 100% na GPU |
| Colar arquivos grandes, conversas longas | `32768` | 100% na GPU |
| Agentes de código (Claude Code, OpenCode) | `65536` ou mais, como recomenda a [documentação do Ollama](https://docs.ollama.com/integrations/opencode) | 4% na CPU e 96% na GPU, mais lento |

Quatro mil tokens bastam para perguntas curtas, mas são pouco para colar um arquivo grande ou usar agentes. O contexto maior consome memória, como mostrou a imagem do `ollama ps` acima. Estas são as variáveis mais úteis do servidor (o *flash attention* e a quantização do contexto ajudam a economizar memória):

| Variável | Exemplo | O que faz |
|---|---|---|
| `OLLAMA_CONTEXT_LENGTH` | `32768` | Contexto padrão, em tokens |
| `OLLAMA_FLASH_ATTENTION` | `1` | Liga o *flash attention*, que reduz a memória usada pelo contexto |
| `OLLAMA_KV_CACHE_TYPE` | `q8_0` | Quantiza o contexto: `f16` (padrão), `q8_0` (cerca de metade da memória) ou `q4_0` (cerca de 1/4). Exige o *flash attention* |
| `OLLAMA_KEEP_ALIVE` | `10m` | Tempo que o modelo fica na memória depois do último uso (padrão: 5 minutos; `-1` mantém sempre, `0` descarrega na hora) |
| `OLLAMA_HOST` | `127.0.0.1:11434` | Endereço e porta do servidor (padrão: só a sua máquina) |
| `OLLAMA_MODELS` | `/dados/ollama/models` | Pasta onde os modelos são guardados |

**No Ubuntu**, as variáveis ficam no serviço do systemd:

```bash
sudo systemctl edit ollama
```

No editor que abrir, acrescente as linhas abaixo entre os comentários indicados, salve e feche:

```ini
[Service]
Environment="OLLAMA_CONTEXT_LENGTH=32768"
Environment="OLLAMA_FLASH_ATTENTION=1"
Environment="OLLAMA_KV_CACHE_TYPE=q8_0"
```

Depois, reinicie o serviço e confira o log:

```bash
sudo systemctl daemon-reload
sudo systemctl restart ollama
journalctl -u ollama --no-pager | grep "server config" | tail -1
```

**No macOS**, use o `launchctl` e reinicie o aplicativo do Ollama (feche pela barra de menus e abra de novo):

```bash
launchctl setenv OLLAMA_CONTEXT_LENGTH 32768
launchctl setenv OLLAMA_FLASH_ATTENTION 1
launchctl setenv OLLAMA_KV_CACHE_TYPE q8_0
```

Para mudar o contexto só numa conversa, sem mexer no servidor, use `/set parameter num_ctx 32768` dentro do `ollama run`.

{{< alert >}}
**Segurança:** não troque o `OLLAMA_HOST` para `0.0.0.0` sem necessidade. A API do Ollama **não tem autenticação**: qualquer pessoa na mesma rede poderia usar os seus modelos (e a sua GPU). Se precisar acessar de outra máquina, prefira um túnel SSH (`ssh -L 11434:127.0.0.1:11434 usuario@servidor`).
{{< /alert >}}

### Criando o seu próprio modelo com um Modelfile

O **Modelfile** é uma "receita" que parte de um modelo existente e grava as suas preferências: instrução de sistema (a "personalidade"), contexto e temperatura (quanto menor, mais previsível). É como pedir um prato "do jeito de sempre" sem precisar repetir os detalhes toda vez. Crie o arquivo `Modelfile`:

```dockerfile
FROM qwen3.5:4b
PARAMETER num_ctx 32768
PARAMETER temperature 0.3
SYSTEM """Você é um assistente de DevOps. Responda sempre em português do Brasil, de forma curta e com exemplos de comando quando fizer sentido."""
```

Crie o modelo e use:

```bash
ollama create assistente-devops -f Modelfile
ollama run assistente-devops --think=false "Como vejo os containers em execução?"
```

{{< figure src="modelfile.png" alt="Terminal mostrando o comando ollama create assistente-devops terminando com success, o ollama list com os modelos assistente-devops:latest e qwen3.5:4b, e a resposta do assistente explicando o comando docker ps e o docker ps -a" caption="O modelo assistente-devops reaproveita os arquivos do qwen3.5:4b (não baixa de novo) e já responde no formato que eu pedi." >}}

O novo modelo ocupa quase nada no disco, porque reaproveita os arquivos do `qwen3.5:4b`. Para ver a receita de qualquer modelo: `ollama show assistente-devops --modelfile`. A referência completa está na [documentação do Modelfile](https://docs.ollama.com/modelfile).

## Usando a API

O servidor do Ollama tem três APIs no mesmo endereço: a [nativa](https://docs.ollama.com/api/introduction), uma [compatível com a OpenAI](https://docs.ollama.com/api/openai-compatibility) e uma [compatível com a Anthropic](https://docs.ollama.com/api/anthropic-compatibility). Na prática, muitos programas feitos para o ChatGPT ou para o Claude funcionam com o Ollama só trocando o endereço. Os exemplos abaixo usam o `jq` para mostrar só o texto da resposta (`sudo apt install -y jq` ou `brew install jq`):

```bash
# Versão do servidor
curl -s http://127.0.0.1:11434/api/version

# API nativa
curl -s http://127.0.0.1:11434/api/chat -d '{
  "model": "qwen3.5:4b",
  "think": false,
  "stream": false,
  "messages": [{"role": "user", "content": "Responda em uma frase: o que é um container?"}]
}' | jq -r .message.content

# API compatível com a OpenAI
curl -s http://127.0.0.1:11434/v1/chat/completions -H 'Content-Type: application/json' -d '{
  "model": "qwen3.5:4b",
  "reasoning_effort": "none",
  "messages": [{"role": "user", "content": "Diga olá em uma frase curta."}]
}' | jq -r '.choices[0].message.content'
```

Na API nativa, o raciocínio é desligado com `"think": false`; na compatível com a OpenAI, com `"reasoning_effort": "none"`. Sem isso, o mesmo "olá" do último exemplo consumiu 1.664 tokens no meu teste, quase todos de raciocínio.

## E os agentes de código?

O Ollama conversa com vários agentes de código (Claude Code, OpenCode, Codex, entre outros). O comando `ollama launch` configura e abre essas ferramentas já apontando para o Ollama:

```bash
# Menu interativo para escolher a ferramenta e o modelo
ollama launch

# Lista das integrações suportadas
ollama launch --help
```

Agentes precisam de um modelo com a capacidade `tools` e de bem mais contexto que o padrão (veja a tabela em [Tamanho do contexto](#tamanho-do-contexto)). O que é um agente (e um *harness*), como escolher um, e como usar skills e MCP com modelos locais ficou para o post [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/), onde mostro os testes que fiz com o Claude Code e o Ollama. Depois, escrevi um passo a passo com o [OpenCode](/primeiros-passos-com-opencode/), um agente de código aberto que encontra os modelos do Ollama sozinho.

## Ollama Cloud: quando o seu computador não dá conta

Alguns modelos não cabem em nenhum computador doméstico: o `gpt-oss:120b`, por exemplo, tem 65 GB, e outros passam de centenas de GB. Para esses casos, o Ollama oferece o [Ollama Cloud](https://docs.ollama.com/cloud): os modelos rodam nos servidores do Ollama, mas você usa os **mesmos comandos e a mesma API**. É como alugar uma cozinha industrial para um jantar grande e continuar usando as suas receitas.

### Planos e preços

Em novembro/2026, a [página de preços](https://ollama.com/pricing) mostrava os planos abaixo (em dólares; confira sempre a página antes de assinar, porque valores e limites mudam):

| Plano | Preço | O que inclui |
|---|---|---|
| Pay as you go | US$ 0 | Paga por token usado nos modelos da nuvem, sem assinatura; até 3 requisições simultâneas |
| Pro | US$ 20/mês ou US$ 200/ano | US$ 60 em créditos de uso por mês, acesso a modelos maiores; até 3 requisições simultâneas |
| Max | US$ 100/mês | US$ 300 em créditos por mês, acesso antecipado a modelos novos; até 10 requisições simultâneas |
| Team | US$ 500/mês (acesso antecipado) | Usuários ilimitados, US$ 1.000 em créditos por mês compartilhados, administração centralizada |
| Enterprise | Sob consulta | Contato com o time de vendas |

Alguns detalhes importantes da mesma página:

- Os modelos **locais** continuam ilimitados e gratuitos em todos os planos.
- Os créditos incluídos renovam todo mês e **não acumulam**.
- O preço é por milhão de tokens e varia por modelo. Exemplos da tabela: `gpt-oss:120b` a US$ 0,15 de entrada e US$ 0,60 de saída; `gemma4` a US$ 0,14 e US$ 0,40. Há desconto fora do horário de pico (fora das 12h às 18h UTC nos dias úteis e o dia todo nos fins de semana).

### Como usar

```bash
# Entrar na sua conta do ollama.com (abre o navegador para autorizar)
ollama signin

# Usar um modelo da nuvem: o sufixo -cloud (ou :cloud) indica que ele roda nos servidores do Ollama
ollama run gpt-oss:120b-cloud

# Sair da conta
ollama signout
```

Os modelos disponíveis na nuvem ficam em [ollama.com/search?c=cloud](https://ollama.com/search?c=cloud). Para chamar a API da nuvem direto, sem o Ollama local, crie uma chave em [ollama.com/settings/keys](https://ollama.com/settings/keys) e exporte-a sem gravar em arquivos:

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

### Privacidade e como desligar a nuvem

Segundo a [documentação da nuvem](https://docs.ollama.com/cloud) e a página de preços, o Ollama processa os prompts e as respostas só para atender as requisições, **não guarda nem usa esses dados para treinar modelos**, e os servidores ficam principalmente nos Estados Unidos (com possível uso de capacidade na Europa). Mesmo assim, a regra que eu sigo é simples: dados sensíveis, segredos e informações pessoais (lembre da LGPD) ficam nos modelos locais.

Se quiser garantir que nada saia da sua máquina, desligue os recursos de nuvem com `OLLAMA_NO_CLOUD=1` (no `systemctl edit ollama`, no Linux, ou no `launchctl setenv`, no macOS) e reinicie o Ollama. Isso também desliga a [API de busca na web](https://docs.ollama.com/capabilities/web-search), outro recurso que depende de conta.

### Local ou nuvem?

| Situação | Minha escolha |
|---|---|
| Dados sensíveis, sem Internet, aprendizado e testes | Local |
| Tarefas curtas e bem definidas (explicar, revisar, traduzir) | Local |
| Modelo grande demais para a sua máquina, agentes com tarefas longas | Nuvem |
| Uso esporádico de modelos grandes | Pay as you go |
| Uso diário com agentes | Pro ou Max, depois de medir o consumo |

E não precisa escolher só um: no post do [LiteLLM](/primeiros-passos-com-litellm/), mostro como usar um modelo da nuvem com o modelo local como estepe, trocando sozinho quando a nuvem falha.

## Atualizando

- **Ubuntu:** rode o instalador de novo (`curl -fsSL https://ollama.com/install.sh | sh`). Os modelos baixados são mantidos.
- **macOS:** o aplicativo se atualiza sozinho (ou `brew upgrade --cask ollama-app`, se instalou pelo Homebrew).
- **Modelos:** `ollama pull MODELO` baixa só o que mudou.

As novidades de cada versão ficam nas [releases do Ollama no GitHub](https://github.com/ollama/ollama/releases).

## Solução de problemas

| Sintoma | Causa provável e solução |
|---|---|
| `ERROR: This version requires zstd for extraction` | Falta o pacote `zstd`: `sudo apt install -y zstd` e rode o instalador de novo |
| `ollama ps` mostra `100% CPU` com uma GPU NVIDIA | Driver antigo (menor que 550) ou ausente. Confira com `nvidia-smi` e procure a linha `inference compute` em `journalctl -u ollama` |
| A GPU some depois de suspender o notebook | Problema conhecido do driver NVIDIA no Linux. A documentação sugere `sudo rmmod nvidia_uvm && sudo modprobe nvidia_uvm` e depois `sudo systemctl restart ollama` |
| `Error: could not connect to ollama server` | O servidor não está rodando: `sudo systemctl start ollama` (Ubuntu) ou abra o aplicativo (macOS) |
| Respostas muito lentas | O modelo não coube na GPU (veja o `PROCESSOR` no `ollama ps`), o contexto está grande demais ou o raciocínio está ligado. Use um modelo menor, reduza o contexto ou use `--think=false` |
| O modelo "esquece" o começo da conversa ou de um arquivo | O contexto padrão (4 mil tokens) é pequeno. Aumente o `OLLAMA_CONTEXT_LENGTH` |
| O agente não edita arquivos nem executa comandos | O modelo não tem a capacidade `tools` ou o contexto é pequeno demais para agentes (veja [Tamanho do contexto](#tamanho-do-contexto)) |

## Desinstalando

**Ubuntu** (comandos da [documentação oficial](https://docs.ollama.com/linux)):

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

**macOS** (feche o Ollama pela barra de menus antes; comandos da [documentação oficial](https://docs.ollama.com/macos)):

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

O último comando apaga também todos os modelos baixados.

## E para encerrar...

Ter um modelo rodando no próprio computador mudou a forma como eu uso IA: posso testar, errar e aprender sem me preocupar com a fatura, com a Internet ou com o que estou enviando para fora. Os modelos locais não substituem os grandes modelos da nuvem em tarefas complexas, mas resolvem muito bem o dia a dia, principalmente quando você escolhe o modelo certo para a sua máquina e revisa o que ele responde.

No próximo passo, recomendo a leitura do post [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/), onde falo de prompts, skills, MCP, comparativo de modelos e de como juntar tudo isso com o Ollama. Depois, veja o [OpenCode](/primeiros-passos-com-opencode/), um agente de código aberto para usar com os modelos locais, e o [LiteLLM](/primeiros-passos-com-litellm/), que coloca o Ollama, a nuvem e os seus agentes atrás de um só endereço.

Se este post foi útil, compartilhe com quem também está começando. Dúvidas e sugestões são bem-vindas nos comentários.

Até a próxima!

## Referências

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
