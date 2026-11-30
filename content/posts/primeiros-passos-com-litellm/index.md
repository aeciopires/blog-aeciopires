---
title: "LiteLLM: um só endereço para o Ollama, a nuvem e os seus agentes"
slug: "primeiros-passos-com-litellm"
date: 2026-11-29T11:55:30-03:00
lastmod: 2026-11-30T02:37:47-03:00
draft: false
categories: ["ia", "tutoriais"]
tags: ["ia", "llm", "ollama", "docker"]
description: "Como usar o LiteLLM como gateway de IA: um endereço para o Ollama e a nuvem, troca automática de modelo, chaves com orçamento, Claude Code e OpenCode."
---

{{< alert icon="circle-info" >}}
**Atualizado em:** 30/11/2026
{{< /alert >}}

{{< figure src="feature.png" alt="Terminal do Ubuntu 26.04 com três comandos. litellm --version mostra a versão 1.111.1. Um curl para o modelo local-rapido responde, em uma frase, o que é um proxy. Um curl para o modelo nuvem responde o que é um fallback, e o cabeçalho x-litellm-attempted-fallbacks: 1 mostra que o modelo da nuvem falhou e o modelo local respondeu no lugar dele" caption="O LiteLLM recebeu um pedido para o modelo da nuvem, que estava indisponível, e entregou a resposta do modelo local." >}}

Olá!

Nos últimos posts, montei um ambiente de IA no meu computador: o [Ollama](/primeiros-passos-com-ollama/) rodando os modelos, o Claude Code usando esses modelos (no post [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/)) e o [OpenCode](/primeiros-passos-com-opencode/) como agente de código aberto. Funcionou, mas apareceu um problema de organização: cada ferramenta tinha a sua configuração, com o endereço do Ollama, os nomes dos modelos e as chaves dos serviços na nuvem espalhados em vários arquivos. Trocar um modelo significava editar tudo de novo.

O [LiteLLM](https://www.litellm.ai/) resolve isso. Ele é um *gateway* de IA de código aberto (licença MIT): um servidor que fica entre as suas ferramentas e os provedores de modelos (Ollama, OpenAI, Anthropic, Google e mais de cem outros) e oferece **um só endereço**, no formato da API da OpenAI e também no da Anthropic. Por esse endereço, ele troca de modelo automaticamente quando um falha, controla quem pode usar o quê, limita gastos e registra o uso.

Neste post, mostro como instalar o LiteLLM no Ubuntu e no macOS, ligar os modelos do Ollama, configurar a troca automática entre a nuvem e o modelo local, usar o Claude Code e o OpenCode pelo mesmo endereço, e criar chaves com orçamento e um painel web com o Docker Compose.

{{< ambiente-teste >}}

## Entendendo com analogias

| Conceito | Analogia |
|---|---|
| **Gateway de IA (LiteLLM)** | A recepção de um prédio comercial: você chega sempre pela mesma porta, diz com quem quer falar, e a recepção encaminha para o andar certo. |
| **API compatível com a OpenAI** | Um adaptador universal de tomada: qualquer ferramenta que "fala OpenAI" passa a conversar com qualquer modelo. |
| **`model_name` (apelido)** | O ramal do telefone: você liga para o ramal "local-rapido" sem precisar saber em qual sala (modelo e servidor) ele toca. |
| **Fallback** | O estepe do carro: se o pneu principal (a nuvem) furar, o estepe (o modelo local) segue viagem. |
| **Chave mestra** | A chave do administrador do prédio, que abre todas as portas. Não se empresta. |
| **Chave virtual** | Um crachá de visitante: abre só os andares liberados, tem validade e um limite de crédito, como um cartão pré-pago. |
| **Postgres** | O livro de registro da recepção, onde ficam os crachás emitidos e quanto cada um gastou. |

## Como as peças se conectam

{{< mermaid >}}
flowchart LR
  subgraph ferramentas["Ferramentas"]
    cc["Claude Code"]
    oc["OpenCode"]
    app["Scripts e apps<br/>(curl, Python...)"]
  end
  gw["LiteLLM<br/>127.0.0.1:4000"]
  db[("Postgres<br/>chaves e gastos")]
  subgraph modelos["Modelos"]
    ollama["Ollama local<br/>qwen3.5"]
    nuvem["Nuvem<br/>Ollama Cloud, OpenAI,<br/>Anthropic..."]
  end
  cc -->|"formato Anthropic"| gw
  oc -->|"formato OpenAI"| gw
  app --> gw
  gw <--> db
  gw --> ollama
  gw -.->|"quando configurado"| nuvem
{{< /mermaid >}}

## Segurança antes de tudo: fixe a versão

Em 21/10/2026, a versão **1.107.0** do LiteLLM foi publicada com código malicioso no PyPI e nas imagens Docker (`v1.107.0`, `latest`, `main-latest` e `main-stable`), por algumas horas, depois de um ataque à cadeia de publicação do projeto. O [comunicado oficial](https://docs.litellm.ai/blog/security-incident-oct-21-2026) explica o que verificar e quais credenciais trocar se você instalou essa versão; segundo ele, as versões anteriores não foram afetadas.

O caso é um bom lembrete para qualquer ferramenta que guarda as suas chaves de API:

- instale sempre uma **versão exata** (neste post, a do quadro "Ambiente dos testes"), nunca `latest`;
- acompanhe as [notas de versão](https://docs.litellm.ai/release_notes) antes de atualizar;
- confira a assinatura das imagens Docker, como mostro mais abaixo.

## O que você precisa

- O Ollama instalado, com os modelos `qwen3.5:4b` e `qwen3.5:0.8b`, como mostrei no [post do Ollama](/primeiros-passos-com-ollama/).
- O [uv](https://docs.astral.sh/uv/), o gerenciador de pacotes Python que já usei para o servidor MCP no post de [LLMs e harness](/llms-e-harness-para-iniciantes/). Se precisar, ele baixa sozinho uma versão do Python compatível.
- Para a parte de chaves virtuais e painel web: o Docker com o Docker Compose (veja o post [Primeiros passos com Docker](/primeiros-passos-com-docker/)).

## Instalando com o uv (Ubuntu e macOS)

A documentação recomenda o `uv tool install`, que instala o LiteLLM num ambiente isolado, sem mexer no Python do sistema:

```bash
LITELLM_VERSION="1.111.1"
uv tool install "litellm[proxy]==${LITELLM_VERSION}"
litellm --version
# LiteLLM: Current Version = 1.111.1
```

No meu teste, o uv escolheu o Python 3.14 (o LiteLLM aceita do 3.10 ao 3.15). O comando é o mesmo no macOS. Se o terminal não encontrar o `litellm`, rode `uv tool update-shell` e abra um terminal novo.

## Configurando os modelos

O LiteLLM lê um arquivo `config.yaml`. Cada item de `model_list` cria um **apelido** (`model_name`) para um modelo real (`litellm_params.model`). Crie uma pasta para ele e o arquivo:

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

| Campo | Função |
|---|---|
| `model_name` | O apelido que as ferramentas vão usar |
| `ollama_chat/` | Usa a API de chat do Ollama, que a [documentação](https://docs.litellm.ai/docs/providers/ollama) recomenda no lugar do prefixo `ollama/` |
| `api_base` | O endereço do Ollama |
| `reasoning_effort: none` | Desliga o raciocínio do `qwen3.5`, para respostas rápidas (expliquei o motivo no post do Ollama) |
| `master_key` | A chave mestra, lida da variável de ambiente `LITELLM_MASTER_KEY` |

A grande vantagem aparece aqui: a opção que desliga o raciocínio fica **num lugar só**, e todas as ferramentas que passarem pelo LiteLLM ganham respostas rápidas sem configurar nada.

## Iniciando o servidor

Gere uma chave mestra aleatória (ela precisa começar com `sk-`) e inicie o LiteLLM ouvindo só no seu computador:

```bash
export LITELLM_MASTER_KEY="sk-$(openssl rand -hex 16)"
# guarde a chave num gerenciador de senhas
echo "$LITELLM_MASTER_KEY"

litellm --config config.yaml --host 127.0.0.1 --port 4000
```

Deixe esse terminal aberto. Em outro terminal, exporte a mesma chave e teste:

```bash
# a chave gerada acima
export LITELLM_MASTER_KEY="sk-..."

# Modelos disponíveis (os apelidos)
curl -s http://127.0.0.1:4000/v1/models \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" | jq -r '.data[].id'

# Um pedido no formato da OpenAI
curl -s http://127.0.0.1:4000/v1/chat/completions \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "local-rapido",
    "messages": [{"role": "user", "content": "Responda em uma frase: o que é um proxy?"}]
  }' | jq -r '.choices[0].message.content'
```

A primeira chamada lista `local-rapido` e `local-mini`. A segunda respondeu, em 1 a 5 segundos nos meus testes, com uma frase correta sobre o que é um proxy (o texto muda a cada execução, como em qualquer modelo). Sem a chave, o LiteLLM recusa o pedido com o erro 401.

{{< alert >}}
**Não exponha a porta 4000.** O `--host 127.0.0.1` deixa o LiteLLM acessível só no seu computador. Se ele for atender outras pessoas, coloque-o atrás de um proxy reverso com HTTPS e use chaves virtuais, nunca a chave mestra.
{{< /alert >}}

## Fallback: da nuvem para o modelo local

Um uso que eu queria muito: usar um modelo grande na nuvem e, quando ele falhar (cota esgotada, Internet fora, serviço instável), cair automaticamente no modelo local. Acrescente um modelo do [Ollama Cloud](/primeiros-passos-com-ollama/) no início do `model_list` e a regra de fallback no fim do `config.yaml`:

```yaml
model_list:
  - model_name: nuvem
    litellm_params:
      model: ollama_chat/gpt-oss:120b-cloud
      api_base: http://127.0.0.1:11434
  # ... local-rapido e local-mini como antes ...

router_settings:
  fallbacks: [{"nuvem": ["local-rapido"]}]
```

Reinicie o LiteLLM (`Ctrl+C` e o mesmo comando) e peça uma resposta ao modelo `nuvem`, guardando os cabeçalhos da resposta:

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

No meu teste, o Ollama não estava conectado à conta do Ollama Cloud (`ollama signin`), então o modelo da nuvem respondeu `Unauthorized`. O LiteLLM tentou o estepe e entregou a resposta do modelo local em pouco mais de 1 segundo. Os cabeçalhos contam a história: `x-litellm-model-group: local-rapido` e `x-litellm-attempted-fallbacks: 1`. Com o `ollama signin` feito, o mesmo pedido vai para a nuvem, e o modelo local só entra quando ela falha. A ferramenta que fez o pedido nem fica sabendo da troca.

O mesmo vale para qualquer provedor: troque o `ollama_chat/gpt-oss:120b-cloud` por um modelo da OpenAI, da Anthropic ou do Google, com a chave de API lida de uma variável de ambiente (`api_key: os.environ/ANTHROPIC_API_KEY`), nunca escrita no arquivo. A lista de provedores e o formato de cada um estão na [documentação](https://docs.litellm.ai/docs/providers).

## Claude Code pelo LiteLLM

No post de [LLMs e harness](/llms-e-harness-para-iniciantes/#usando-um-harness-com-o-ollama), criei a função `claude-local`, que aponta o Claude Code direto para o Ollama. Para passar pelo LiteLLM, não é preciso repetir a função: esta outra reaproveita a `claude-local` e só troca o endereço, a chave e o modelo (adicione ao `~/.bashrc` ou ao `~/.zshrc`, depois da `claude-local`):

```bash
# Claude Code usando os modelos do LiteLLM (precisa da função claude-local)
claude-litellm() {
  (
    export CLAUDE_LOCAL_URL="http://127.0.0.1:4000"
    export CLAUDE_LOCAL_TOKEN="$LITELLM_MASTER_KEY"
    export OLLAMA_AGENT_MODEL="${LITELLM_AGENT_MODEL:-local-rapido}"
    claude-local "$@"
  )
}
```

O LiteLLM recebe os pedidos no formato da Anthropic (`/v1/messages`) e os traduz para o modelo configurado. Testei no projeto de exemplo do [post do OpenCode](/primeiros-passos-com-opencode/):

```bash
# no macOS: source ~/.zshrc
source ~/.bashrc
cd ~/git/meu-projeto
claude-litellm -p "Leia calculadora.py e diga, em uma frase, se a função media está correta." --allowedTools "Read"
```

A resposta certa ("A função `media` está **incorreta** porque adiciona `+ 1` na linha 6...") veio em 13 a 48 segundos nos meus testes (o mais lento foi o primeiro, com o modelo ainda sendo carregado). Pelo Ollama direto, com a função `claude-local`, os pedidos simples levavam de 1 a 4 minutos, porque o raciocínio ficava ligado. Aqui, ele foi desligado no `config.yaml`. O Claude Code mostra um aviso `unrecognized_model` porque não conhece o nome `local-rapido`; é só informativo.

Para usar o modelo da nuvem com fallback para o local, basta escolher o apelido: `LITELLM_AGENT_MODEL=nuvem claude-litellm`.

## OpenCode pelo LiteLLM

No OpenCode 2, o LiteLLM entra como um provedor compatível com a OpenAI. No `opencode.json` do projeto (ou no global, em `~/.config/opencode/opencode.json`):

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

Funcionou em 7 a 12 segundos, sem precisar da variante sem raciocínio que criei no post do OpenCode: o LiteLLM já cuida disso. O `{env:LITELLM_API_KEY}` faz o OpenCode ler a chave da variável de ambiente, então ela não fica gravada no arquivo. Ajuste o `limit.context` para o contexto que você configurou no Ollama.

{{< figure src="litellm-agentes.png" alt="Terminal com dois testes. No primeiro, a função claude-litellm roda o Claude Code com o modelo local-rapido; depois de um aviso unrecognized_model, ele responde que a função media está incorreta porque soma 1 na linha 6. No segundo, o opencode run com o modelo litellm/local-rapido lê o mesmo arquivo e dá a mesma conclusão. No fim, o log do LiteLLM mostra os pedidos POST /v1/messages do Claude Code e POST /v1/chat/completions do OpenCode, todos com 200 OK" caption="Claude Code e OpenCode usando o mesmo endereço do LiteLLM, cada um no seu formato." >}}

## Chaves virtuais e painel web com o Docker Compose

Até aqui, todos usaram a chave mestra. Para dar acesso a outras pessoas ou ferramentas, com limites, o LiteLLM cria **chaves virtuais**, que ficam guardadas num banco Postgres. Com o banco, você também ganha um painel web e o registro de uso de cada chave.

Para essa parte, uso a imagem Docker oficial. Primeiro, pare o LiteLLM do uv (`Ctrl+C`), porque os dois usariam a porta 4000.

### Conferindo a imagem

As imagens são assinadas com o [cosign](https://docs.sigstore.dev/) desde a versão 1.83.0, e a [documentação](https://docs.litellm.ai/docs/proxy/docker_image_security) mostra como conferir a assinatura. Sem instalar nada, usando a imagem oficial do cosign:

```bash
# a mesma versão instalada com o uv
LITELLM_VERSION="1.111.1"
docker pull "ghcr.io/berriai/litellm:v${LITELLM_VERSION}"

docker run --rm ghcr.io/sigstore/cosign/cosign:v3.1.6 verify \
  --certificate-identity https://github.com/BerriAI/project-releaser/.github/workflows/release.yml@refs/heads/main \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  "ghcr.io/berriai/litellm:v${LITELLM_VERSION}" > /dev/null
```

A saída precisa conter `Verification for ghcr.io/berriai/litellm:v1.111.1` e a lista de verificações feitas (assinatura, registro de transparência e certificado). Se o comando der erro, não use a imagem.

### Subindo o LiteLLM com o Postgres

Na pasta `~/litellm`, junto do `config.yaml`, crie o arquivo `compose.yaml`:

```yaml
# LiteLLM com Postgres (chaves virtuais, orçamento e painel web)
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
    # Linux: enxerga o Ollama e o Postgres em 127.0.0.1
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

A versão e as senhas ficam num arquivo `.env`, lido pelo Docker Compose, com permissão só para o seu usuário (se a pasta for um repositório Git, coloque o `.env` no `.gitignore`). Rode no mesmo terminal em que conferiu a imagem, onde a variável `LITELLM_VERSION` já está definida:

```bash
printf 'LITELLM_VERSION=%s\nLITELLM_MASTER_KEY=sk-%s\nPOSTGRES_PASSWORD=%s\n' "$LITELLM_VERSION" "$(openssl rand -hex 16)" "$(openssl rand -hex 16)" > .env
chmod 600 .env

docker compose up -d
# espere "Application startup complete" e saia com Ctrl+C
docker compose logs -f litellm
```

Na primeira vez, o LiteLLM cria as tabelas no banco ("All migrations have been successfully applied").

{{< alert icon="circle-info" >}}
**No macOS.** O `network_mode: host` é o jeito mais simples no Linux, porque o Ollama instalado pelo script oficial só aceita conexões de `127.0.0.1`. No Docker Desktop do macOS, troque essa linha por `ports: ["127.0.0.1:4000:4000"]`, use `--host 0.0.0.0` no `command`, `api_base: http://host.docker.internal:11434` no `config.yaml` e `@db:5432` no lugar de `@127.0.0.1:5432` no `DATABASE_URL`. Não testei essa variação por não ter um Mac.
{{< /alert >}}

### Criando uma chave virtual

Carregue as variáveis do `.env` no terminal e crie uma chave para, por exemplo, uma pessoa estagiária: só o modelo `local-mini`, orçamento de US$ 1, até 10 pedidos por minuto e validade de 30 dias:

```bash
set -a; . ./.env; set +a

curl -s http://127.0.0.1:4000/key/generate \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{"models": ["local-mini"], "max_budget": 1, "rpm_limit": 10, "key_alias": "estagiaria", "duration": "30d"}' | jq -r .key
```

A resposta é uma chave nova, começando com `sk-`. Testei com ela:

```bash
# a chave gerada acima
CHAVE="sk-..."

# Modelo liberado: responde normalmente
curl -s http://127.0.0.1:4000/v1/chat/completions \
  -H "Authorization: Bearer $CHAVE" -H "Content-Type: application/json" \
  -d '{"model": "local-mini", "messages": [{"role": "user", "content": "Diga oi em uma palavra."}]}' | jq -r '.choices[0].message.content'

# Modelo não liberado: recusado
curl -s http://127.0.0.1:4000/v1/chat/completions \
  -H "Authorization: Bearer $CHAVE" -H "Content-Type: application/json" \
  -d '{"model": "local-rapido", "messages": [{"role": "user", "content": "oi"}]}' | jq -r '.error.code'

# Quanto a chave já gastou
curl -s http://127.0.0.1:4000/key/info -H "Authorization: Bearer $CHAVE" | jq '.info | {spend, max_budget, models}'
```

O `local-mini` respondeu, o `local-rapido` foi recusado com o código `403` ("The requested model 'local-rapido' is not available for this API key") e o gasto ficou em zero, porque modelos locais não têm custo por token. O orçamento faz diferença com os modelos da nuvem: o LiteLLM conhece o preço de cada um e bloqueia a chave quando o limite acaba.

### O painel web

O painel fica em [http://127.0.0.1:4000/ui](http://127.0.0.1:4000/ui). No primeiro acesso, o usuário é `admin` e a senha é a chave mestra.

{{< figure src="litellm-painel.png" alt="Painel web do LiteLLM 1.111.1, na página Virtual Keys. Um aviso vermelho no topo diz Environment-credential login is enabled. A tabela lista uma chave chamada estagiaria, com o valor mascarado como sk-...FegA e o estado Active, criada e usada em 29 de novembro de 2026. O menu lateral mostra Home, Virtual Keys, Playground, Models + Endpoints, MCP Servers, Skills Hub, Guardrails, Usage e outras opções" caption="O painel do LiteLLM com a chave virtual criada pelo terminal; o valor da chave aparece mascarado." >}}

O aviso vermelho "Environment-credential login is enabled" aparece porque entrei com a chave mestra. A [documentação do painel](https://docs.litellm.ai/docs/proxy/ui) recomenda usar esse login só no primeiro acesso: crie um usuário administrador e depois desligue esse login com `disable_env_credential_login: true` em `general_settings`.

Pelo painel, dá para criar chaves, times e usuários, testar modelos no *Playground*, ver o uso e o gasto por chave e conectar servidores MCP, que o LiteLLM também pode centralizar (veja a [documentação do MCP Gateway](https://docs.litellm.ai/docs/mcp)).

## Telemetria e conexões externas

Segundo a [documentação de telemetria](https://docs.litellm.ai/docs/proxy/telemetry), o LiteLLM **não envia telemetria por padrão**: nada é coletado até você escolher o que coletar e para onde enviar. Para garantir que continue assim, defina `LITELLM_TELEMETRY_DISABLED=true`.

Ele faz outras consultas à Internet, como baixar a tabela de preços dos modelos e verificar se há versão nova. A variável `LITELLM_OFFLINE_MODE=true` desliga essas consultas (a lista completa está na página de [conexões de saída](https://docs.litellm.ai/docs/proxy/outbound_requests)). Os pedidos aos provedores que você configurou, claro, continuam.

## Vale a pena para mim?

| Situação | Minha escolha |
|---|---|
| Uma pessoa, uma ferramenta, só o Ollama local | Ollama direto, sem LiteLLM |
| Várias ferramentas (Claude Code, OpenCode, scripts) com os mesmos modelos | LiteLLM com o uv |
| Modelo da nuvem com o local como estepe | LiteLLM com fallback |
| Um time compartilhando modelos e chaves de API, com limite de gastos | LiteLLM com Postgres e chaves virtuais |

## Parando e removendo

```bash
# Docker Compose: parar (os dados ficam no volume)
docker compose down

# Docker Compose: parar e apagar o banco com as chaves e o histórico
docker compose down -v

# Instalação com o uv
uv tool uninstall litellm
```

## Solução de problemas

| Problema | Solução |
|---|---|
| `401` em todas as chamadas | Confira o cabeçalho `Authorization: Bearer` e se a variável `LITELLM_MASTER_KEY` está exportada no terminal |
| `No connected db.` ao criar chaves | As chaves virtuais precisam do Postgres (`DATABASE_URL`). Use o Docker Compose |
| Respostas lentas com o `qwen3.5` | Confira o `reasoning_effort: none` no `config.yaml` |
| O LiteLLM no Docker não alcança o Ollama | No Linux, use o `network_mode: host`; no macOS, `host.docker.internal` (veja o aviso acima) |
| O fallback não acontece | O apelido em `fallbacks` precisa ser igual ao `model_name`, e o LiteLLM precisa ser reiniciado depois de editar o `config.yaml` |

## E para encerrar...

O LiteLLM virou a "recepção" do meu ambiente de IA: as ferramentas conhecem um só endereço, e eu decido num só arquivo qual modelo atende cada apelido, quando usar a nuvem e quando ficar no computador. A configuração que mais gostei foi o fallback da nuvem para o modelo local, que mantém o trabalho andando quando a cota acaba ou a Internet cai.

Este post fecha a série que começou no [Primeiros passos com Ollama](/primeiros-passos-com-ollama/), passou pelo [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/) e pelo [OpenCode](/primeiros-passos-com-opencode/). Se você chegou aqui agora, vale começar por eles.

Dúvidas e sugestões são bem-vindas nos comentários.

Até a próxima!

## Referências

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
