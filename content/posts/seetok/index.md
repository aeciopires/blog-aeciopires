---
title: "seetok: veja quantos tokens os seus agentes de IA gastam, sem sair do seu computador"
slug: "seetok"
date: 2026-12-06T06:23:11-03:00
lastmod: 2026-12-06T06:23:11-03:00
draft: false
categories: ["ia", "go"]
tags: ["ia", "llm", "golang", "observability"]
description: "Ferramenta open source e 100% local que mostra os tokens e o custo estimado do Claude Code, OpenCode e Cursor, por modelo, projeto e sessão."
---

{{< figure src="feature.png" alt="Tela Overview do dashboard do seetok no tema escuro, com dados de exemplo. No topo, filtros de período (Today, 7 d, 30 d, This month, Last month, All, Custom) e listas de ferramenta, provedor, modelo e projeto. Abaixo, avisos de que o Cursor mostra só atividade e de que uma chamada não tem preço conhecido, e cartões com total de tokens, custo estimado em dólares, sessões, horas ativas, taxa de acerto do cache e tokens por hora. Mais abaixo, gráficos de tokens por dia, custo acumulado, modelos, projetos e ferramentas que mais gastaram tokens e um mapa de atividade por hora da semana" caption="Visão geral do dashboard do seetok (dados de exemplo do próprio repositório)." >}}

Olá!

Nas últimas semanas, usei muito os agentes de código de IA. Escrevi sobre isso no [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/) e no [OpenCode com Ollama](/primeiros-passos-com-opencode/). Um dia, bateu a curiosidade: **quantos tokens eu estou gastando?** E, se eu pagasse pelo uso da API em vez da assinatura, **quanto isso custaria?**

A resposta estava no meu próprio computador. O Claude Code, o OpenCode e o Cursor já guardam localmente o uso de cada chamada ao modelo. O problema é que essas informações ficam espalhadas em arquivos JSONL e bancos SQLite, cada ferramenta com o seu formato. E tem uma pegadinha: o Claude Code apaga as transcrições depois de 30 dias, então o histórico vai sumindo.

Para resolver isso, criei neste fim de semana o [seetok](https://github.com/aeciopires/seetok) (*see tokens*, "veja os tokens"). É uma ferramenta de código aberto, escrita em [Go](/primeiros-passos-com-go/), que roda **100% no seu computador** e mostra quantos tokens os seus agentes usam e quanto isso custaria pelos preços de tabela dos provedores, por ferramenta, provedor, modelo, projeto, sessão e período.

## Entendendo com uma analogia

Pense no seetok como o **leiturista da companhia de energia**. As ferramentas de IA são os medidores: elas já anotam cada chamada ao modelo no seu computador. O seetok passa, lê os números, anota no próprio caderno (o **catálogo**) e multiplica pela **tabela de tarifas** (a tabela de preços). Ele nunca abre a tampa do medidor: não altera nem apaga nada nos arquivos das ferramentas.

## Como funciona

{{< mermaid >}}
flowchart LR
  subgraph pc["Seu computador"]
    cc["Claude Code<br/>~/.claude/projects"]
    oc["OpenCode<br/>opencode.db"]
    cu["Cursor<br/>state.vscdb"]
    st["seetok"]
    cat[("Catálogo<br/>~/seetok")]
    nav["Dashboard no navegador<br/>127.0.0.1:8742"]
    html["seetok.html<br/>relatório offline"]
  end
  precos["Tabela de preços<br/>publicada no GitHub"]
  cc -->|somente leitura| st
  oc -->|somente leitura| st
  cu -->|somente leitura| st
  precos -.->|no máximo a cada 30 dias| st
  st --> cat
  cat --> nav
  cat --> html
{{< /mermaid >}}

Na primeira execução, o seetok lê os arquivos de cada ferramenta e monta o catálogo em `~/seetok`. Depois, a cada minuto, ele lê só o que mudou. Os bancos SQLite são copiados antes da leitura, para que nada nas pastas das ferramentas seja alterado. Se você apagar a pasta `~/seetok`, a próxima execução reconstrói tudo a partir dos arquivos que as ferramentas ainda guardam; só se perde o histórico que existia apenas no catálogo.

## Principais recursos

- **Só lê, nunca escreve** nos arquivos das ferramentas.
- **Só metadados:** quantidade de tokens, modelos, horários, identificadores de sessão e pastas de trabalho. Nunca os prompts, as respostas, o código ou segredos.
- **Dashboard local** que se atualiza a cada minuto, com visões por período, ferramenta, provedor, modelo, projeto e sessão, nos temas claro e escuro.
- **Relatório offline:** um único arquivo `seetok.html`, que funciona sem rede, para guardar ou compartilhar.
- **Custo estimado** a partir de uma tabela de preços que o próprio projeto monta com as páginas oficiais da Anthropic, da OpenAI e do Google. Modelo sem preço conhecido aparece como "preço desconhecido": o seetok nunca inventa um preço.
- **Moedas:** dólar por padrão, real pela cotação PTAX do Banco Central do Brasil ou qualquer moeda com uma cotação informada por você.
- **Diagnóstico** com `seetok doctor` e métricas no formato do [Prometheus](/primeiros-passos-com-o-prometheus/).

| Ferramenta | O que o seetok lê | Custo |
| --- | --- | --- |
| Claude Code | `~/.claude/projects/**/*.jsonl` (só os campos de uso) | Estimado pelos preços da Anthropic |
| OpenCode | `opencode.db` (SQLite) e os arquivos JSON antigos | Estimado pelos preços do provedor |
| Cursor | `state.vscdb` (SQLite local) | Só atividade: o Cursor não guarda localmente o uso cobrado |

Cada ferramenta é um "bloco" independente: dá para adicionar outra sem mexer no resto do seetok, como explica o guia [adding a collector](https://github.com/aeciopires/seetok/blob/main/docs/collectors/adding-a-collector.md).

## Instalando o seetok

O seetok roda no Linux e no macOS (amd64 e arm64); o Windows não é suportado. Instale com o [mise](https://mise.jdx.dev/), que baixa da [página de releases](https://github.com/aeciopires/seetok/releases) o binário certo para o seu sistema:

```bash
SEETOK_VERSION="1.0.0"
mise use -g "github:aeciopires/seetok@${SEETOK_VERSION}"
seetok version
```

Para atualizar, basta repetir o `mise use -g` com a versão nova.

## Primeiro uso

Basta rodar o seetok sem argumentos:

```bash
seetok
```

Ele coleta os dados, inicia um servidor que só escuta no seu computador e mostra o endereço:

```text
Dashboard: http://127.0.0.1:8742/#token=3f9c...e41a
```

Abra o endereço **inteiro** no navegador. A parte `#token=...` é uma chave de sessão criada a cada execução, como a do Jupyter Notebook: sem ela, os dados não são entregues (testei e a API responde `401`). Isso protege o seu uso de outros usuários e programas no mesmo computador. Se a porta 8742 estiver ocupada, o seetok usa a próxima livre; se ele já estiver rodando, uma segunda execução só mostra o endereço da que está aberta. Para parar, use `Ctrl+C`.

Prefere uma tabela no terminal? Este comando coleta uma vez e mostra o resumo por dia:

```bash
seetok collect --summary
```

Para ver os valores em reais, pela cotação PTAX do Banco Central:

```bash
seetok --currency BRL
```

Foi aqui que eu levei um susto. No meu notebook, o seetok encontrou cerca de 9.700 chamadas ao modelo em pouco mais de 40 dias, quase todas no Claude Code. Pelos preços de tabela da API, isso daria algumas centenas de dólares. Como eu uso uma assinatura, não paguei esse valor, mas agora sei quanto cada sessão "pesa" e em quais projetos vale a pena usar um modelo menor ou [local](/primeiros-passos-com-ollama/).

## Compartilhando um relatório

```bash
seetok export --anonymize --out relatorio.html
```

O `relatorio.html` é um arquivo único, com tudo dentro: funciona sem rede e não faz nenhuma requisição. Os projetos aparecem como `project-3f2a9c1e` em vez dos caminhos das pastas, e o `--anonymize` também troca os identificadores de sessão e de projeto. Mesmo sem prompts nem código, o relatório mostra quando você trabalhou, quais modelos usou e quanto custou; compartilhe sabendo disso. Para deixar o arquivo legível só por você, adicione `--private`.

## Rodando com Docker

Também existe uma imagem Docker, sem root e com o mínimo de arquivos. Monte a pasta de cada ferramenta **somente leitura** e publique a porta só no seu computador. Nos meus testes no Ubuntu, precisei rodar o container com o meu usuário (`--user`), porque a pasta `~/.claude` só pode ser lida pelo dono, e guardar o catálogo numa pasta minha:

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

O `docker logs` mostra o endereço com o token, mas com a porta interna do container (`8080`): troque por `8742` ao abrir no navegador. Para o OpenCode e o Cursor, monte as pastas deles do mesmo jeito, como mostra o [docs/docker.md](https://github.com/aeciopires/seetok/blob/main/docs/docker.md). Para parar: `docker rm -f seetok`.

## Privacidade

Escrevi o seetok pensando primeiro na privacidade:

- Sem telemetria, sem verificação de atualização, sem conta e sem envio de dados.
- As únicas requisições para fora são `GET`s simples: a tabela de preços publicada no GitHub (no máximo a cada 30 dias) e, quando você pede reais, a cotação do Banco Central (no máximo a cada 6 horas). O `--offline` desliga as duas.
- O dashboard só escuta em `127.0.0.1` e toda requisição de dados exige o token da sessão.
- O seetok nunca lê, pede ou guarda credenciais.
- Para apagar todo o histórico, use `seetok catalog delete` (ele pede que você digite `yes`).

Os detalhes estão em [docs/privacy.md](https://github.com/aeciopires/seetok/blob/main/docs/privacy.md) e [docs/security.md](https://github.com/aeciopires/seetok/blob/main/docs/security.md).

## Comandos mais usados

| Eu quero... | Comando |
| --- | --- |
| abrir o dashboard | `seetok` |
| ver um resumo no terminal | `seetok collect --summary` |
| ver os custos em reais | `seetok --currency BRL` |
| gerar o relatório offline | `seetok export --out relatorio.html` |
| ver os modelos sem preço conhecido | `seetok prices show --unknown` |
| diagnosticar caminhos, formatos, preços e moeda | `seetok doctor` |
| ler uma cópia antiga do Claude Code | `seetok --claude-path /caminho/da/copia/.claude` |
| rodar sem acessar a rede | `seetok --offline` |
| fazer backup do catálogo | `seetok catalog backup` |
| apagar todo o histórico | `seetok catalog delete` |

Todas as opções, variáveis de ambiente e chaves do arquivo de configuração estão em [docs/configuration.md](https://github.com/aeciopires/seetok/blob/main/docs/configuration.md).

## Conclusão

Com o seetok, consigo ver de onde vêm os tokens que os meus agentes de IA gastam, sem enviar nada para fora do meu computador, e guardar esse histórico mesmo depois que as ferramentas apagam os próprios arquivos.

O projeto é open source (licença GPL-3.0). Sugestões, *issues* e *pull requests* são bem-vindos no repositório: [https://github.com/aeciopires/seetok](https://github.com/aeciopires/seetok).

Se você está começando com IA, veja também o post [LLMs e harness para iniciantes](/llms-e-harness-para-iniciantes/).
