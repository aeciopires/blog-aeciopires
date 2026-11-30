#!/usr/bin/env node
// Auxiliares para revisar e escrever posts (skills revisar-conteudo e escrever-post).
//
//   node scripts/conteudo.mjs aviso <slug> "<resumo>"   aviso "Atualizado em: DD/MM/AAAA" (só a data) no início do
//                                                       post + lastmod, e "Updated on: Month D, YYYY" no index.en.md;
//                                                       substitui os avisos anteriores (fica um só). O resumo do que
//                                                       mudou vai para reports/atualizacoes-posts-AAAA-MM-DD.md
//   node scripts/conteudo.mjs check-avisos [<arquivo>...]
//                                                       aviso de atualização só com a data, um só, no início do post,
//                                                       com a mesma data no pt-BR e no en (validate, pre-commit, CI)
//   node scripts/conteudo.mjs prosa <slug>...           texto corrido, para revisão gramatical
//   node scripts/conteudo.mjs verificar [<slug>...]     restos da migração e erros recorrentes
//
// Sem slug, "verificar" percorre todos os posts. Datas no fuso America/Recife (-03:00).
// Alvos do Makefile: aviso-atualizacao, check-avisos, prosa, verificar-texto.

import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";

const DIR = "content/posts";
const [, , comando, ...args] = process.argv;

function arquivo(slug) {
  const p = `${DIR}/${slug}/index.md`;
  if (!existsSync(p)) {
    console.error(`post não encontrado: ${p}`);
    process.exit(2);
  }
  return p;
}

function partes(texto) {
  const m = texto.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error("front matter não encontrado");
  return { fm: m[1], corpo: m[2] };
}

// Data e hora atuais em America/Recife, no formato do front matter.
function agora() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Recife", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((x) => [x.type, x.value]),
  );
  return { iso: `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}-03:00`, ...datas(p.year, p.month, p.day) };
}

// Data do aviso nos dois idiomas: "29/11/2026" e "November 29, 2026".
function datas(ano, mes, dia) {
  const en = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" })
    .format(new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia), 12)));
  return { br: `${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${ano}`, en };
}

// Aviso de atualização: SÓ a data, numa caixa alert, no início do post. O que mudou vai para o report.
const ALERTA = (linha) => `{{< alert icon="circle-info" >}}\n${linha}\n{{< /alert >}}`;
const LINHA = { pt: (d) => `**Atualizado em:** ${d.br}`, en: (d) => `**Updated on:** ${d.en}` };
const MESES_EN = "January|February|March|April|May|June|July|August|September|October|November|December";
const AVISO_OK = {
  pt: new RegExp(`^${esc(ALERTA("@"))}$`.replace("@", "\\*\\*Atualizado em:\\*\\* (\\d{2})/(\\d{2})/(\\d{4})")),
  en: new RegExp(`^${esc(ALERTA("@"))}$`.replace("@", `\\*\\*Updated on:\\*\\* (${MESES_EN}) (\\d{1,2}), (\\d{4})`)),
};
// Qualquer aviso de atualização, em qualquer formato já usado (caixa alert com resumo, várias caixas, linha solta
// "**Atualizado em**:**03 de outubro de 2026**"), para substituir e para o check.
const QUALQUER_LINHA = /^\*\*(Atualizado em|Updated on)\b/;
const QUALQUER_BLOCO = /\{\{< alert icon="circle-info" >\}\}\n\*\*(?:Atualizado em|Updated on)\b[^\n]*\n\{\{< \/alert >\}\}\n*/g;
const QUALQUER_SOLTO = /^\*\*(?:Atualizado em|Updated on)\b[^\n]*\n+/gm;

function esc(t) {
  return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aviso(slug, resumo, extra) {
  if (!resumo || extra) {
    console.error('uso: aviso <slug> "<resumo do que mudou>" (o resumo vai para o report; o post mostra só a data)');
    process.exit(2);
  }
  const quando = agora();
  const pt = arquivo(slug);
  aplicarAviso(pt, LINHA.pt(quando), quando.iso);
  const en = pt.replace(/\.md$/, ".en.md");
  if (existsSync(en)) {
    aplicarAviso(en, LINHA.en(quando), quando.iso);
    console.log(`lembrete: traduza as mudanças do texto em ${en} (make i18n-diff SLUG=${slug}) e carimbe (make i18n-ok SLUG=${slug}).`);
  }
  registrar(slug, quando.br, quando.iso.slice(0, 10), resumo);
}

// Troca TODOS os avisos de atualização do arquivo por um só, com a data, no início do corpo.
// iso: novo lastmod (ou null para manter).
function aplicarAviso(p, linha, iso) {
  const { fm, corpo } = partes(readFileSync(p, "utf8"));
  let novoFm = fm;
  if (iso) novoFm = /^lastmod:/m.test(fm) ? fm.replace(/^lastmod:.*$/m, `lastmod: ${iso}`) : fm.replace(/^(date:.*)$/m, `$1\nlastmod: ${iso}`);
  const resto = removerAvisos(corpo).replace(/^\n+/, "");
  writeFileSync(p, `---\n${novoFm}\n---\n\n${ALERTA(linha)}\n\n${resto}`);
  console.log(`aviso aplicado em ${p}${iso ? ` (lastmod ${iso})` : ""}`);
}

function removerAvisos(corpo) {
  return corpo.replace(QUALQUER_BLOCO, "").replace(QUALQUER_SOLTO, "");
}

// O detalhe do que mudou fica no report do dia (reports/ é ignorado pelo Git), não no post.
function registrar(slug, br, dia, resumo) {
  const r = `reports/atualizacoes-posts-${dia}.md`;
  mkdirSync("reports", { recursive: true });
  if (!existsSync(r)) {
    writeFileSync(r, `# Atualizações de posts (${dia})\n\nO que mudou em cada post atualizado. No post, o aviso mostra só a data (make aviso-atualizacao).\n\n`);
  }
  appendFileSync(r, `- \`${slug}\` (${br}): ${resumo.replace(/\s*\n\s*/g, " ")}\n`);
  console.log(`resumo registrado em ${r}`);
}

// Arquivos de conteúdo (posts e páginas, pt-BR e en).
function conteudos() {
  return readdirSync("content", { recursive: true })
    .map((f) => `content/${f}`)
    .filter((f) => /(^|\/)_?index(\.en)?\.md$/.test(f));
}

// Linhas fora de blocos de código que começam um aviso de atualização.
function linhasDeAviso(corpo) {
  let codigo = false;
  const achadas = [];
  corpo.split("\n").forEach((linha) => {
    if (linha.trim().startsWith("```")) { codigo = !codigo; return; }
    if (!codigo && QUALQUER_LINHA.test(linha.trim())) achadas.push(linha.trim());
  });
  return achadas;
}

// Data do aviso (AAAA-MM-DD) ou null; acumula os erros encontrados.
function conferirAviso(p, erros) {
  const idioma = p.endsWith(".en.md") ? "en" : "pt";
  const { corpo } = partes(readFileSync(p, "utf8"));
  const linhas = linhasDeAviso(corpo);
  if (!linhas.length) return null;
  const ex = ALERTA(LINHA[idioma]({ br: "DD/MM/AAAA", en: "Month D, YYYY" })).replace(/\n/g, " ");
  if (linhas.length > 1) erros.push(`${p}: ${linhas.length} avisos de atualização; deve haver um só (make aviso-atualizacao)`);
  const topo = corpo.replace(/^\n+/, "").split("\n").slice(0, 3).join("\n");
  const m = topo.match(AVISO_OK[idioma]);
  if (!m) {
    erros.push(`${p}: o aviso de atualização deve ser só a data, no início do post (ex.: ${ex}); o que mudou vai para o report\n    encontrado: ${linhas[0].slice(0, 120)}`);
    return null;
  }
  if (idioma === "pt") return `${m[3]}-${m[2]}-${m[1]}`;
  const mes = MESES_EN.split("|").indexOf(m[1]) + 1;
  return `${m[3]}-${String(mes).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

function checkAvisos(lista) {
  // Confere sempre o par pt-BR/en do mesmo diretório, mesmo que só um dos dois tenha mudado.
  const alvos = lista.length ? lista.filter((f) => /\.md$/.test(f)) : conteudos();
  const pares = new Set(alvos.map((f) => f.replace(/\.en\.md$/, ".md")));
  const erros = [];
  let total = 0;
  for (const pt of pares) {
    const en = pt.replace(/\.md$/, ".en.md");
    const dPt = existsSync(pt) ? conferirAviso(pt, erros) : null;
    const dEn = existsSync(en) ? conferirAviso(en, erros) : null;
    if (dPt || dEn) total++;
    if (existsSync(pt) && existsSync(en) && (dPt || dEn) && dPt !== dEn) {
      erros.push(`${pt} e ${en}: aviso de atualização com datas diferentes (${dPt || "sem aviso"} × ${dEn || "sem aviso"})`);
    }
  }
  if (erros.length) {
    console.error(erros.join("\n"));
    console.error(`\ncheck-avisos: ${erros.length} problema(s). Use make aviso-atualizacao SLUG=… RESUMO="…" (o resumo vai para reports/).`);
    process.exit(1);
  }
  console.log(`check-avisos: OK (${total} conteúdo(s) com aviso de atualização)`);
}

function prosa(slugs) {
  for (const slug of slugs) {
    const { corpo } = partes(readFileSync(arquivo(slug), "utf8"));
    console.log(`##### ${slug}`);
    let codigo = false;
    for (const linha of corpo.split("\n")) {
      const s = linha.trim();
      if (s.startsWith("```")) { codigo = !codigo; continue; }
      if (codigo || !s || s.startsWith("{{<") || s.startsWith("|")) continue;
      if (/^[-*] \[[^\]]+\]\([^)]+\)( \(cópia arquivada\))?$/.test(s)) continue;
      console.log(s.replace(/\]\([^)]+\)/g, "]"));
    }
  }
}

// [regex, descrição] aplicados fora dos blocos de código (exceto os marcados com "codigo").
const REGRAS = [
  [/\]\(<https?:/, "link com <...> dentro dos parênteses (resto da migração)"],
  [/\[[^\]]*[,.;:]\]\(/, "pontuação dentro do texto do link (ex.: [Docker,](...)): mova para fora"],
  [/^\*\*\s*$/, "marcador de negrito solto (resto da migração)"],
  [/código fonte/i, '"código fonte" → "código-fonte"'],
  [/on-premisse/i, '"on-premisse" → "on-premises"'],
  [/\ba cerca d[aeo]s?\b/i, 'confira: "acerca de" = sobre; "a cerca de" = aproximadamente'],
  [/auto-assinad/i, '"auto-assinado" → "autoassinado"'],
  [/recém criad/i, '"recém criado" → "recém-criado"'],
  [/ao invés d/i, '"ao invés de" (oposição) → normalmente "em vez de"'],
  [/^Mais informações sobre .* e como configurá-l[oa],? acesse/i, 'frase sem sujeito: "Para mais informações sobre X e sobre como configurá-lo, acesse"'],
  [/\b(Github|Gitlab|Wordpress|MacOS|Macos)\b/, "nome próprio: GitHub, GitLab, WordPress, macOS"],
  [/<\/?(div|span|p|br|img|iframe)\b/i, "HTML cru é omitido (unsafe = false): use shortcode"],
];
const REGRAS_CODIGO = [
  [/--address="<https?:/, "URL com <...> num comando (resto da migração)"],
];

function verificar(slugs) {
  const lista = slugs.length ? slugs : readdirSync(DIR).filter((d) => existsSync(`${DIR}/${d}/index.md`));
  let total = 0;
  for (const slug of lista) {
    const { corpo } = partes(readFileSync(arquivo(slug), "utf8"));
    // NBSP (comum nos posts migrados): não é erro de exibição, mas faz buscas e substituições
    // exatas falharem. Avisa uma vez por post, para lembrar de considerá-lo ao editar.
    const nbsp = (corpo.match(/ /g) || []).length;
    if (nbsp) console.log(`${slug}: ${nbsp} espaço(s) não separável(eis) (NBSP); em substituições, aceite \\u00a0`);
    let codigo = false;
    let heredocSemAspas = false;
    let mermaid = false;
    corpo.split("\n").forEach((linha, i) => {
      const s = linha.trim();
      if (s.startsWith("```")) { codigo = !codigo; heredocSemAspas = false; return; }
      if (/^\{\{<\s*mermaid/.test(s)) { mermaid = true; return; }
      if (/^\{\{<\s*\/mermaid/.test(s)) { mermaid = false; return; }
      if (mermaid) return;
      const regras = codigo ? REGRAS_CODIGO : REGRAS;
      if (codigo && /<<\s*EOF\b/.test(s)) heredocSemAspas = true;
      if (codigo && heredocSemAspas && /\{\{[^}]*\$[a-z]/i.test(s)) {
        console.log(`${slug}: heredoc sem aspas com $variável de template: use <<'EOF'`);
        total++;
      }
      for (const [re, msg] of regras) {
        const m = linha.match(re);
        if (m) {
          const trecho = linha.slice(Math.max(0, m.index - 20), m.index + m[0].length + 20).trim();
          console.log(`${slug}: ${msg}\n    … ${trecho} …`);
          total++;
        }
      }
    });
  }
  console.log(total ? `\n${total} ponto(s) para conferir (nem todos são erro; revise cada um).` : "verificar-texto: nada encontrado");
}

if (comando === "aviso") aviso(args[0], args[1], args[2]);
else if (comando === "check-avisos") checkAvisos(args);
else if (comando === "prosa") prosa(args);
else if (comando === "verificar") verificar(args);
else {
  console.error("uso: conteudo.mjs aviso <slug> \"<resumo>\" | check-avisos [<arquivo>...] | prosa <slug>... | verificar [<slug>...]");
  process.exit(2);
}
