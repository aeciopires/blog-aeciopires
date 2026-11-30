#!/usr/bin/env node
// Versões dos posts num lugar só: data/ambiente-teste.json (shortcode ambiente-teste).
//
//   node scripts/ambiente-teste.mjs check [<arquivo>...]
//       Para cada post do JSON: o post usa {{< ambiente-teste >}} (pt-BR e en) e cada padrão de "verificar"
//       (regex, grupo 1 = versão) aparece em cada arquivo do post (index.md, index.en.md e "arquivos" extras)
//       sempre com a versão do JSON. Com arquivos, confere só os posts deles (pre-commit).
//   node scripts/ambiente-teste.mjs versao <slug> "<software>" <versão>
//       Troca a versão no JSON e em todos os trechos de "verificar" dos arquivos do post (pt-BR e en), e grava
//       a data de hoje (America/Recife) como data dos testes.
//       Use só depois de testar de novo; depois: make aviso-atualizacao, make i18n-ok e make check-ambiente.
//
// Alvos do Makefile: check-ambiente (validate, pre-commit, CI) e ambiente-versao.

import { readFileSync, writeFileSync, existsSync } from "node:fs";

const DADOS = "data/ambiente-teste.json";
const [, , comando, ...args] = process.argv;

const ler = () => JSON.parse(readFileSync(DADOS, "utf8"));
const posts = (dados) => Object.keys(dados).filter((k) => !k.startsWith("_"));

function arquivosDoPost(slug, post) {
  const dir = `content/posts/${slug}`;
  const extras = (post.arquivos || []).map((f) => `${dir}/${f}`);
  return [`${dir}/index.md`, `${dir}/index.en.md`, ...extras].filter(existsSync);
}

function check(lista) {
  const dados = ler();
  const erros = [];
  let alvos = posts(dados);
  if (lista.length) {
    // pre-commit: só os posts dos arquivos alterados (ou todos, se o JSON mudou)
    if (!lista.includes(DADOS)) alvos = alvos.filter((s) => lista.some((f) => f.startsWith(`content/posts/${s}/`)));
  }
  for (const slug of alvos) {
    const post = dados[slug];
    if (!existsSync(`content/posts/${slug}/index.md`)) {
      erros.push(`${DADOS}: "${slug}" não existe em content/posts/`);
      continue;
    }
    for (const campo of ["data", "sistema", "computador", "gpu", "ram", "modelos", "software"]) {
      if (!post[campo] || (Array.isArray(post[campo]) && !post[campo].length)) erros.push(`${DADOS}: "${slug}" sem "${campo}"`);
    }
    for (const f of arquivosDoPost(slug, post)) {
      const texto = readFileSync(f, "utf8");
      if (f.endsWith(".md") && !/\{\{<\s*ambiente-teste\s*>\}\}/.test(texto)) erros.push(`${f}: falta o quadro {{< ambiente-teste >}}`);
      for (const s of post.software || []) {
        for (const padrao of s.verificar || []) {
          const re = new RegExp(padrao, "g");
          const achados = [...texto.matchAll(re)];
          if (!achados.length) erros.push(`${f}: o padrão de ${s.nome} /${padrao}/ não aparece (mudou o texto? ajuste "verificar")`);
          for (const m of achados) {
            if (m[1] !== s.versao) {
              const linha = texto.slice(0, m.index).split("\n").length;
              erros.push(`${f}:${linha}: ${s.nome} ${m[1]}, mas o ${DADOS} diz ${s.versao} (make ambiente-versao)`);
            }
          }
        }
      }
    }
  }
  if (erros.length) {
    console.error(erros.join("\n"));
    console.error(`\ncheck-ambiente: ${erros.length} problema(s).`);
    process.exit(1);
  }
  console.log(`check-ambiente: OK (${alvos.length} post(s))`);
}

function versao(slug, nome, nova) {
  const dados = ler();
  const post = dados[slug];
  const s = post && (post.software || []).find((x) => x.nome === nome);
  if (!s || !/^[0-9][0-9A-Za-z.+-]*$/.test(nova || "")) {
    console.error('uso: versao <slug> "<software>" <versão>  (software e slug como em data/ambiente-teste.json)');
    process.exit(2);
  }
  const antiga = s.versao;
  for (const f of arquivosDoPost(slug, post)) {
    let texto = readFileSync(f, "utf8");
    let trocas = 0;
    for (const padrao of s.verificar || []) {
      texto = texto.replace(new RegExp(padrao, "g"), (todo, v) => {
        if (v !== antiga) return todo;
        trocas++;
        return todo.replace(v, nova);
      });
    }
    if (trocas) writeFileSync(f, texto);
    console.log(`${f}: ${trocas} troca(s)`);
  }
  s.versao = nova;
  post.data = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date());
  writeFileSync(DADOS, `${JSON.stringify(dados, null, 2)}\n`);
  console.log(`${DADOS}: ${nome} ${antiga} → ${nova}; data dos testes: ${post.data}`);
  console.log("Confira com git diff, atualize o texto que dependa da versão, depois:");
  console.log(`  make aviso-atualizacao SLUG=${slug} RESUMO="…"  ·  make i18n-ok SLUG=${slug}  ·  make check-ambiente`);
}

if (comando === "check") check(args);
else if (comando === "versao") versao(args[0], args[1], args[2]);
else {
  console.error('uso: ambiente-teste.mjs check [<arquivo>...] | versao <slug> "<software>" <versão>');
  process.exit(2);
}
