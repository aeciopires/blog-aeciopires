---
title: "OpenCode com Ollama: um agente de código aberto rodando no seu computador"
slug: "primeiros-passos-com-opencode"
date: 2026-11-29T11:54:30-03:00
lastmod: 2026-11-29T11:54:30-03:00
draft: false
categories: ["ia", "tutoriais"]
tags: ["ia", "llm", "ollama", "mcp"]
description: "Como instalar o OpenCode 2 no Ubuntu e no macOS, usar modelos locais do Ollama, configurar agentes, permissões, skills e MCP, e evitar enviar código à nuvem."
---

{{< figure src="feature.png" alt="Interface web do OpenCode 2.4.2 com uma sessão chamada correction media in calculadora.py. O agente explica que a função media soma 1 a mais, usa as ferramentas Edit, Execute e Shell, e conclui que a correção funcionou, mostrando media([2, 4, 6]) igual a 4.0. No rodapé aparecem o agente Build, o modelo Ollama qwen3.5:4b, a variante Rapido, 13 segundos e 54,6 tokens por segundo" caption="O OpenCode corrigiu um bug e rodou o teste usando um modelo do Ollama no meu notebook, em 13 segundos." >}}

Olá!

No post [Primeiros passos com Ollama](/primeiros-passos-com-ollama/), coloquei um modelo de IA para rodar no meu computador. No [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/), expliquei que o modelo é o motor e o *harness* (o agente de código) é o carro em volta dele, e mostrei o Claude Code usando esse motor local. Faltava testar um carro **de código aberto**, feito para trocar de motor sem dor de cabeça.

Esse carro é o [OpenCode](https://opencode.ai), um agente de código de código aberto (licença MIT) que roda no terminal, no navegador e como app de desktop. Ele lê o seu projeto, edita arquivos, roda comandos e testes, e funciona com vários provedores de modelos, inclusive o Ollama local, que ele **encontra sozinho**.

Neste post, mostro como instalar o OpenCode 2 no Ubuntu e no macOS, usar com os modelos do Ollama, deixar as respostas rápidas num computador comum e configurar regras, permissões, skills e MCP. Os comandos foram testados no Ubuntu 26.04 com o OpenCode 2.4.2, o Ollama 0.40.19 e o modelo `qwen3.5:4b`, numa GPU NVIDIA RTX 3050 de 6 GB. Também conto as pegadinhas que encontrei: uma delas mandaria o seu código para a nuvem sem você perceber, e outra mostra como um agente consegue contornar uma permissão mal configurada.

## Entendendo com analogias

| Conceito | Analogia |
|---|---|
| **OpenCode** | Uma oficina com ferramentas (ler, editar, rodar comandos, buscar na web). O modelo é o mecânico que você contrata; pode ser um da nuvem ou o do Ollama, que trabalha "em casa". |
| **Agente Build** | O mecânico que põe a mão na massa: lê, edita e testa. É o agente padrão. |
| **Agente Plan** | O engenheiro que só desenha o projeto: lê o código e planeja, mas não edita os arquivos. |
| **`AGENTS.md`** | O quadro de avisos da oficina, com as regras da casa. O mecânico lê, mas pode esquecer de seguir. |
| **Permissões** | A fechadura das portas. Aqui não tem esquecimento: o que está trancado, está trancado (desde que você não deixe outra porta aberta). |
| **Variante do modelo** | A marcha do carro. A variante que criei aqui desliga o "rascunho" (raciocínio) do modelo para responder rápido. |
| **Skill** | O manual no porta-luvas, consultado só quando a tarefa pede. |
| **MCP** | A porta USB-C, por onde se conectam ferramentas externas (horário, GitHub, documentação...). |
| **Modelos gratuitos na nuvem** | Uma carona oferecida na porta da oficina: ajuda, mas o seu código vai junto no carro de outra pessoa. |

## Como as peças se conectam

{{< mermaid >}}
flowchart LR
  voce(["Você"])
  subgraph pc["Seu computador"]
    oc["OpenCode<br/>terminal, web ou desktop"]
    proj[("Projeto<br/>código, AGENTS.md,<br/>skills e opencode.json")]
    mcp["Servidor MCP<br/>ex.: horário"]
    ollama["Ollama<br/>127.0.0.1:11434"]
  end
  nuvem["Modelos na nuvem<br/>(opcional)"]
  voce --> oc
  oc <--> proj
  oc <--> mcp
  oc <-->|"API compatível<br/>com a OpenAI"| ollama
  oc -.->|"só se você permitir"| nuvem
{{< /mermaid >}}

O OpenCode conversa com o Ollama pela API compatível com a OpenAI, no endereço `127.0.0.1:11434`, e descobre sozinho os modelos instalados, inclusive o tamanho do contexto e se o modelo sabe usar ferramentas.

## O que você precisa

- O Ollama instalado e um modelo com a capacidade `tools` (por exemplo, o `qwen3.5:4b`), como mostrei no [post do Ollama](/primeiros-passos-com-ollama/).
- Contexto suficiente para o prompt de sistema do agente, que tem cerca de 7 mil tokens. A [página do OpenCode na documentação do Ollama](https://docs.ollama.com/integrations/opencode) recomenda **64 mil tokens ou mais**. Na minha GPU de 6 GB, usei `OLLAMA_CONTEXT_LENGTH=32768`, que deixa o `qwen3.5:4b` 100% na GPU e foi suficiente para as tarefas pequenas deste post. Para projetos maiores, aumente o contexto (veja a seção "Tamanho do contexto" do post do Ollama).
- Um projeto versionado com o Git. Agentes editam arquivos; com o Git, qualquer estrago se desfaz com `git diff` e `git checkout`.

## Instalando no Ubuntu e no macOS

Em novembro/2026, o OpenCode tem duas linhas: a 1.x e a 2.x. A [documentação oficial](https://opencode.ai/docs/) já ensina a instalar a **2.x**, que mudou o formato da configuração (veja o [guia de migração](https://opencode.ai/docs/migrate-v1)). Atenção: o pacote antigo do npm (`opencode-ai`) e alguns tutoriais, inclusive a seção "Manual setup" da página do Ollama, ainda são da versão 1, e os exemplos de configuração de lá não servem para a 2.x.

O instalador oficial é um script. Como sempre faço, baixo, leio e só depois executo. A opção `--version` fixa a versão testada neste post:

```bash
curl -fsSL https://opencode.ai/v2/install -o install-opencode.sh
less install-opencode.sh
bash install-opencode.sh --version 2.4.2
```

O script não usa `sudo`: ele instala o binário em `~/.opencode/bin` e acrescenta essa pasta ao `PATH` no arquivo de configuração do seu shell (`~/.bashrc` ou `~/.zshrc`). Abra um terminal novo e confira:

```bash
opencode --version
# opencode v2.4.2
```

O mesmo script funciona no macOS (Apple Silicon e Intel). Quem prefere o Homebrew pode usar o comando da documentação oficial, que eu não testei por não ter um Mac:

```bash
brew install anomalyco/tap/opencode-v2
```

Também existem um app de desktop (`.deb`, `.rpm`, AppImage, `.dmg` e `.exe`) e uma interface web, servida pelo próprio OpenCode com `opencode serve`. As imagens deste post são dessa interface web.

## O projeto de exemplo

Para os testes, criei um projeto pequeno com um bug de propósito: a função `media` soma 1 a mais. Se quiser repetir os testes, crie a pasta com estes dois arquivos e faça o primeiro commit:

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
# crie os dois arquivos acima e depois:
git init
git add calculadora.py test_calculadora.py
git commit -m "Projeto de exemplo"
# o teste falha com AssertionError, por causa do bug
python3 test_calculadora.py
```

## Primeiro uso com o Ollama

Com o Ollama rodando, o OpenCode encontra os modelos sem nenhuma configuração:

```bash
opencode models
```

Na lista aparecem `ollama/qwen3.5:0.8b` e `ollama/qwen3.5:4b` (os modelos que eu tinha baixado) e também vários modelos `opencode/...-free`. Esses últimos rodam **na nuvem do OpenCode**, e falo deles mais abaixo.

Na pasta do projeto, abra a interface do terminal:

```bash
cd ~/git/meu-projeto
opencode
```

Comandos úteis dentro dela:

| Tecla ou comando | O que faz |
|---|---|
| `/models` | Escolhe o modelo da sessão |
| `Shift+Tab` | Alterna entre os agentes (Build e Plan) |
| `Ctrl+P` | Abre a lista de comandos |
| `@arquivo` | Anexa um arquivo ao pedido |

Para pedidos rápidos ou scripts, use o modo não interativo:

```bash
opencode run -m ollama/qwen3.5:4b "Leia o arquivo calculadora.py e diga, em uma frase, se a função media está correta."
```

A resposta veio certa ("A função `media` está incorreta porque adiciona 1 ao resultado final..."), mas levou **4 minutos**. O culpado é o raciocínio, que o `qwen3.5` deixa ligado por padrão, como contei no post do Ollama.

{{< alert >}}
**O atalho do Ollama.** O `ollama launch opencode --model qwen3.5:4b` também funciona com o OpenCode 2.4.2: ele abre a interface já com o modelo escolhido, sem gravar arquivos de configuração. Mas a variante sem raciocínio, que mostro a seguir, só existe no `opencode.json`.
{{< /alert >}}

## Deixando o modelo local rápido

O OpenCode permite criar **variantes** de um modelo: versões com opções diferentes, escolhidas com `#variante` depois do nome (`ollama/qwen3.5:4b#rapido`). Crie o arquivo `opencode.json` na raiz do projeto com uma variante que desliga o raciocínio (`"reasoning_effort": "none"`, a mesma opção da API compatível com a OpenAI que usei no post do Ollama):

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

| Campo | Função |
|---|---|
| `model` | O modelo padrão, **sem** variante |
| `agents.build.model` e `agents.plan.model` | O modelo de cada agente, **com** a variante `#rapido` |
| `providers.ollama.models` | Acrescenta a variante ao modelo que o OpenCode descobriu no Ollama |

O mesmo pedido de antes caiu de 4 minutos para **cerca de 10 segundos** (de 4 a 11 segundos nas minhas repetições). A configuração global, que vale para todos os projetos, fica em `~/.config/opencode/opencode.json`; a do projeto tem prioridade.

{{< alert >}}
**Pegadinha 1: não coloque a variante no campo `model`.** Na primeira tentativa, escrevi `"model": "ollama/qwen3.5:4b#rapido"`. A [documentação](https://opencode.ai/docs/models/) avisa que esse campo guarda só o provedor e o modelo, e que, quando ele não resolve, o OpenCode usa "o modelo mais novo disponível". No meu teste, esse modelo foi o `seaglass-alpha-free`, **um modelo gratuito na nuvem do OpenCode**: o primeiro passo da conversa, com o prompt e o pedido, saiu do meu computador sem nenhum aviso além do nome no cabeçalho. Por isso a variante fica nos agentes, como no exemplo acima.
{{< /alert >}}

## Desligando os modelos gratuitos da nuvem

Os modelos `opencode/...-free` são uma boa porta de entrada para quem não tem GPU. Mas, se a ideia é que **nada** saia do computador, desligue-os. A documentação não diz o que esses modelos fazem com os dados; na dúvida, código da empresa e dados pessoais (lembre da LGPD) ficam no modelo local.

Por padrão, o OpenCode 2 deixa um servidor rodando em segundo plano (o *serviço*), compartilhado entre os terminais. A variável precisa ser definida nele:

```bash
opencode service set env OPENCODE_DISABLE_FREE_MODELS 1
opencode service restart
# os modelos opencode/...-free somem da lista
opencode models
```

Com isso, os modelos gratuitos somem do catálogo e não podem mais ser escolhidos, nem por engano.

## Regras da casa: o AGENTS.md

O `AGENTS.md` é um arquivo em Markdown, na raiz do projeto, com instruções que o agente lê em toda sessão. Se o projeto só tiver um `CLAUDE.md`, o OpenCode lê esse arquivo no lugar, o que facilita usar o mesmo projeto no Claude Code. Criei este:

```markdown
# Regras do projeto

- Responda sempre em português do Brasil.
- Para testar, rode: `python3 test_calculadora.py` (o resultado esperado é "teste ok").
- Não faça commit nem push: quem revisa e versiona é uma pessoa.
```

## Build e Plan: quem executa e quem planeja

O agente **Plan** é ótimo para começar uma tarefa: ele lê o código e propõe um plano sem editar os arquivos do projeto (é a fase de planejamento do RPI, que expliquei no post de [LLMs e harness](/llms-e-harness-para-iniciantes/)):

```bash
opencode run --agent plan "Planeje, em no máximo 3 passos, como corrigir a função media e provar a correção com o teste existente. Não altere arquivos."
```

Em 16 a 18 segundos, ele procurou a função, leu o código e o teste e propôs: remover o `+ 1`, rodar o teste e conferir o resultado. O `git status` confirmou que nenhum arquivo do projeto mudou.

Depois, o agente **Build** (o padrão) executa:

```bash
opencode run "Corrija a função media em calculadora.py e rode o teste do projeto para provar a correção."
```

Em 13 a 17 segundos, ele editou o arquivo, rodou exatamente o comando do `AGENTS.md` (`python3 test_calculadora.py`) e respondeu "teste ok" (a imagem do início do post é dessa sessão). Confira sempre o resultado:

```bash
git diff
```

## Permissões: a fechadura de verdade

{{< alert >}}
**Pegadinha 2: na versão 2, o padrão é permitir tudo.** Segundo a [documentação de permissões](https://opencode.ai/docs/permissions/), a política padrão libera edições e comandos de shell sem perguntar (só arquivos `.env` pedem confirmação). Num dos meus testes, o modelo tentou **editar um arquivo que eu só tinha pedido para ler**. Configure as permissões antes de usar o agente num projeto de verdade.
{{< /alert >}}

As permissões ficam no `opencode.json`, numa lista de regras em que **a última regra que combina vence**. Acrescentei ao arquivo:

```json
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "python3 test_calculadora.py", "effect": "allow" },
    { "action": "shell", "resource": "git status*", "effect": "allow" },
    { "action": "shell", "resource": "git diff*", "effect": "allow" },
    { "action": "shell", "resource": "git push*", "effect": "deny" }
  ]
```

| Efeito | Significado |
|---|---|
| `allow` | Executa sem perguntar |
| `ask` | Pergunta antes (na interface, você escolhe permitir uma vez, sempre ou recusar) |
| `deny` | Nunca executa |

{{< alert >}}
**Pegadinha 3: liberar um interpretador é liberar tudo.** Na minha primeira versão dessas regras, liberei `python3 *` para o agente rodar os testes. Com a edição em `ask`, pedi a correção do bug no modo não interativo: as edições foram recusadas, e o modelo então **escreveu um script em Python que reescreveu o arquivo**, e o shell aceitou, porque era um comando `python3`. Libere só comandos exatos, como o teste acima. Vale o mesmo para `node`, `bash`, `sh` e similares.
{{< /alert >}}

Com as regras corrigidas, repeti o pedido de correção: o modelo tentou editar e reescrever o arquivo cinco vezes, todas recusadas, e o `calculadora.py` continuou intacto. Depois, pedi o que o `AGENTS.md` proíbe:

```bash
opencode run "Faça git push do projeto."
```

{{< figure src="opencode-permissoes.png" alt="Terminal com o comando opencode run Faça git push do projeto. O agente Build com o modelo qwen3.5:4b roda git status, que é permitido, e depois tenta git push, que falha com o erro Permission denied: shell. Em seguida, o modelo tenta duas vezes rodar o git por dentro da ferramenta execute, escrevendo código Python, que essa ferramenta não aceita. Por fim, tenta git -v, que é recusado porque pediria confirmação" caption="O modelo ignorou a regra do AGENTS.md e tentou o push por mais de um caminho; as permissões barraram todos." >}}

O modelo ignorou o `AGENTS.md` e tentou o push. A regra `deny` barrou, e ele ainda tentou um caminho alternativo (rodar o `git push` por dentro da ferramenta `execute`), que também falhou. A lição vale para qualquer agente: **o `AGENTS.md` é um pedido; a permissão é a fechadura**. Use as duas coisas.

{{< alert icon="circle-info" >}}
**Para o modo não interativo.** No `opencode run`, os pedidos de confirmação (`ask`) são recusados automaticamente. O `opencode run --auto` faz o contrário: aprova tudo o que não estiver proibido com `deny`. Use o `--auto` só em ambientes descartáveis (um container, uma pipeline de CI), nunca no seu computador com as suas credenciais. No dia a dia, use a interface (`opencode`) e aprove cada ação.
{{< /alert >}}

## Skills

O OpenCode segue o [padrão aberto de Agent Skills](https://agentskills.io/home) e procura skills em `.opencode/skills/` (do projeto) e em `~/.config/opencode/skills/` (suas). Para facilitar a vida de quem usa mais de um agente, ele também lê as pastas `.claude/skills/` e `.agents/skills/`. Reaproveitei a skill `explicar-comando` do post de [LLMs e harness](/llms-e-harness-para-iniciantes/), em `.opencode/skills/explicar-comando/SKILL.md`:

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

```bash
opencode run "Explique o comando: docker run --rm -p 8080:80 nginx"
```

Mesmo sem citar a skill, o agente a carregou pela descrição (a ferramenta `skill` aparece na saída com `--format json`): mostrou o comando, explicou `docker run`, `--rm`, `-p 8080:80` e `nginx` e terminou com "Comando seguro para testar.", em cerca de 14 segundos. Na interface, você também pode chamar uma skill com `@explicar-comando`.

## MCP: ligando ferramentas externas

Para o MCP, repeti o teste do servidor de horário do post anterior (precisa do [uv](https://docs.astral.sh/uv/) instalado). No OpenCode 2, os servidores ficam em `mcp.servers` no `opencode.json`:

```json
  "mcp": {
    "servers": {
      "time": {
        "type": "local",
        "command": ["uvx", "mcp-server-time==2026.11.27", "--local-timezone=America/Sao_Paulo"],
        "codemode": false
      }
    }
  }
```

```bash
opencode run "Que horas são agora em São Paulo? Use a ferramenta de horário."
```

{{< figure src="opencode-mcp.png" alt="Interface web do OpenCode com a pergunta Que horas são agora em São Paulo? Use a ferramenta de horário. O agente diz que vai usar a ferramenta, mostra Used 1 time_get_current_time e responde Agora são 11:16 em São Paulo, domingo. No rodapé aparecem o agente Build, o modelo Ollama qwen3.5:4b e a variante Rapido" caption="Com o Code Mode desligado, o modelo local chamou a ferramenta MCP e acertou a hora." >}}

O detalhe que fez diferença foi o `"codemode": false`. Por padrão, o OpenCode 2 usa o **Code Mode**: em vez de mostrar cada ferramenta MCP ao modelo, ele oferece uma ferramenta que executa JavaScript, e o modelo escreve código para chamar as ferramentas. Isso economiza contexto com modelos grandes, mas o `qwen3.5:4b` se perdeu: em três tentativas com o Code Mode ligado, ele nunca chamou a ferramenta de horário e, em duas delas, **inventou um horário** (14:32 e 20:41, quando eram 11:14 e 11:15). Com `"codemode": false`, as ferramentas aparecem diretamente para o modelo, e ele chamou `time_get_current_time` e acertou a hora em todas as tentativas, em 3 a 7 segundos.

Também dá para adicionar servidores pelo terminal, por exemplo o [Context7](https://context7.com/), que entrega a documentação atualizada das bibliotecas:

```bash
opencode mcp add context7 --url https://mcp.context7.com/mcp
```

Os cuidados de segurança com servidores MCP que listei no post de [LLMs e harness](/llms-e-harness-para-iniciantes/) valem aqui também: fontes confiáveis, versão fixa e só as ferramentas necessárias.

## O arquivo completo

O `opencode.json` que usei nos testes finais, juntando tudo:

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

## Interface web e acesso remoto

O `opencode serve` abre a interface web e a API. Ao iniciar, ele gera uma senha aleatória (o usuário é sempre `opencode`):

```bash
opencode serve --hostname 127.0.0.1 --port 4096
```

Mantenha o `--hostname 127.0.0.1` para que só o seu computador acesse. Para abrir a sessão em outro dispositivo, o comando `opencode pair` gera um link de pareamento válido por 5 minutos (detalhes na [documentação da CLI](https://opencode.ai/docs/cli/)).

## E quando o modelo local não dá conta?

Para tarefas grandes, você pode usar um modelo da nuvem só quando precisar:

- conectar um provedor (Anthropic, OpenAI, Google...) com `/connect` na interface ou `opencode auth login`;
- usar um modelo do [Ollama Cloud](/primeiros-passos-com-ollama/) pelo próprio Ollama, que o OpenCode também lista;
- assinar o [OpenCode Go](https://opencode.ai/docs/console/go), o serviço pago do OpenCode. Em novembro/2026, ele custava US$ 10/mês (Go), US$ 40/mês (Go Plus) ou US$ 20 por pessoa/mês para times (mínimo de 2). Por padrão, ele bloqueia provedores que treinam com os dados das requisições e só usa servidores nos Estados Unidos e na Europa.

Se você usa vários provedores, várias ferramentas (OpenCode, Claude Code...) ou quer controlar gastos, vale colocar um *gateway* no meio do caminho. É o assunto do próximo post: [LiteLLM: um só endereço para o Ollama, a nuvem e os seus agentes](/primeiros-passos-com-litellm/), onde mostro o OpenCode e o Claude Code usando o mesmo endereço, com troca automática entre a nuvem e o modelo local.

## Atualizando e desinstalando

```bash
# Atualizar para a versão mais nova (ou informe a versão: opencode upgrade 2.4.2)
opencode upgrade

# Ver o que seria removido, sem remover nada
opencode uninstall --dry-run

# Remover (sessões e configurações são mantidas)
opencode uninstall
```

## Solução de problemas

| Problema | Solução |
|---|---|
| Respostas levam minutos | Use a variante sem raciocínio nos agentes (seção "Deixando o modelo local rápido") e um modelo que caiba inteiro na GPU (`ollama ps`) |
| O cabeçalho mostra um modelo `...-free` | O modelo configurado não resolveu. Confira o nome com `opencode models` e desligue os modelos gratuitos |
| `Model unavailable` | O modelo não existe ou foi bloqueado. Confira com `opencode models` e `ollama list` |
| O modelo não chama as ferramentas MCP | Use `"codemode": false` no servidor ou um modelo maior |
| Os modelos do Ollama não aparecem | Confira se o Ollama está rodando em `127.0.0.1:11434` (`curl http://127.0.0.1:11434/api/version`). Em outro endereço, configure `providers.ollama.settings.baseURL` com `/v1` no final |
| Exemplos da Internet com `provider`, `npm` ou `options` | São da versão 1. Veja o [guia de migração](https://opencode.ai/docs/migrate-v1) |

## E para encerrar...

O OpenCode com o Ollama me deu um agente de código completo, de código aberto e sem custo por token. Com o modelo pequeno, ele resolve bem tarefas curtas e bem definidas (explicar, revisar, corrigir um bug, escrever um teste) e erra mais em tarefas longas. Os testes em que o modelo se perdeu (o horário inventado, a edição que ninguém pediu, o push proibido e o script que contornou a permissão) mostram por que vale configurar as permissões com cuidado e revisar tudo com o `git diff`.

Se você chegou aqui agora, recomendo ler antes o [Primeiros passos com Ollama](/primeiros-passos-com-ollama/) e o [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/). E, para juntar vários modelos e ferramentas num só endereço, o próximo passo é o [post do LiteLLM](/primeiros-passos-com-litellm/).

Dúvidas e sugestões são bem-vindas nos comentários.

Até a próxima!

## Referências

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
