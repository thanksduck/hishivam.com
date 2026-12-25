import { CODE_THEMES } from "@hishivam/config/app";
import { createHighlighterCore, isSpecialLang } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

/**
 * Code colours for the post preview, as the site's build adds them. Import it lazily: it brings Shiki along.
 * Each language is its own chunk, fetched when a post uses it. The site knows every Shiki language; one missing
 * here only stays uncoloured in the preview.
 */
const LANGS = {
  astro: () => import("shiki/langs/astro.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  diff: () => import("shiki/langs/diff.mjs"),
  docker: () => import("shiki/langs/docker.mjs"),
  go: () => import("shiki/langs/go.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  ini: () => import("shiki/langs/ini.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  jsonc: () => import("shiki/langs/jsonc.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  kotlin: () => import("shiki/langs/kotlin.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  nginx: () => import("shiki/langs/nginx.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  rust: () => import("shiki/langs/rust.mjs"),
  shellscript: () => import("shiki/langs/shellscript.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  swift: () => import("shiki/langs/swift.mjs"),
  toml: () => import("shiki/langs/toml.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
};
const ALIASES: Record<string, keyof typeof LANGS> = {
  bash: "shellscript",
  dockerfile: "docker",
  js: "javascript",
  kt: "kotlin",
  md: "markdown",
  py: "python",
  rs: "rust",
  sh: "shellscript",
  shell: "shellscript",
  ts: "typescript",
  yml: "yaml",
  zsh: "shellscript",
};

const highlighter = createHighlighterCore({
  themes: [
    import("shiki/themes/github-light-default.mjs"),
    import("shiki/themes/github-dark-default.mjs"),
  ],
  // Plain JS: the CSP allows no WebAssembly.
  engine: createJavaScriptRegexEngine({ forgiving: true }),
});

/** Colour one `<code class="language-…">` in place. The CSP blocks style="" in HTML, so colours are set through the DOM. */
export async function highlight(code: HTMLElement) {
  const name = /\blanguage-(\S+)/.exec(code.className)?.[1]?.toLowerCase();
  if (!name || isSpecialLang(name)) return;
  const lang = ALIASES[name] ?? name;
  if (!Object.hasOwn(LANGS, lang)) return;

  const shiki = await highlighter;
  await shiki.loadLanguage(LANGS[lang as keyof typeof LANGS]());
  const { tokens } = shiki.codeToTokens(code.textContent ?? "", {
    lang,
    themes: CODE_THEMES,
    defaultColor: false,
  });
  const nodes = tokens.flatMap((line, i) => [
    ...(i ? ["\n"] : []),
    ...line.map((token) => {
      const span = document.createElement("span");
      span.textContent = token.content;
      for (const [key, value] of Object.entries(token.htmlStyle ?? {}))
        span.style.setProperty(key, value);
      return span;
    }),
  ]);
  code.replaceChildren(...nodes);
}
