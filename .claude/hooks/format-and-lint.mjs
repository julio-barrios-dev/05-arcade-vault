// Hook PostToolUse (Write y Edit): pasa por Prettier y ESLint cada archivo que Claude crea o modifica.
// En el código, además, quita las líneas vacías. En Markdown no: ahí separan párrafos y listas.
// Con código 2, Claude Code le muestra a Claude lo que se escribió en stderr.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { text } from "node:stream/consumers";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const EXTENSIONS = new Set([".tsx", ".jsx", ".ts", ".js", ".mjs", ".cjs", ".md"]);

// Las líneas vacías dentro de un template literal son parte del texto: esas se conservan.
async function removeBlankLines(file, source) {
  const { default: ts } = await import("typescript");
  const templates = [];
  const visit = (node) => {
    if (ts.isTemplateLiteralToken(node)) templates.push([node.getStart(tree), node.end]);
    ts.forEachChild(node, visit);
  };
  const tree = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    false,
    /\.tsx?$/i.test(file) ? undefined : ts.ScriptKind.JSX,
  );
  visit(tree);
  return source.replace(/(?<![^\n])[ \t]*\r?\n/g, (line, offset) =>
    templates.some(([start, end]) => offset > start && offset < end) ? line : "",
  );
}

async function format(file) {
  const prettier = await import("prettier");
  const { ignored } = await prettier.getFileInfo(file, {
    ignorePath: path.join(ROOT, ".prettierignore"),
  });
  if (ignored) return;

  const source = await readFile(file, "utf8");
  const options = await prettier.resolveConfig(file);
  const isMarkdown = path.extname(file).toLowerCase() === ".md";
  const compact = isMarkdown ? source : await removeBlankLines(file, source);
  const output = await prettier.format(compact, { ...options, filepath: file });
  if (output !== source) await writeFile(file, output);
}

async function lint(file) {
  const { ESLint } = await import("eslint");
  // El archivo se pasa como ruta literal: sin esto, app/juegos/[id] se leería como un patrón.
  const eslint = new ESLint({ cwd: ROOT, fix: true, globInputPaths: false });
  if (await eslint.isPathIgnored(file)) return "";

  const results = await eslint.lintFiles([file]);
  await ESLint.outputFixes(results);
  const formatter = await eslint.loadFormatter("stylish");
  return formatter.format(results);
}

const input = JSON.parse(await text(process.stdin));
const file = input.tool_input?.file_path && path.resolve(ROOT, input.tool_input.file_path);
const relative = file && path.relative(ROOT, file);
const isInProject = relative && !relative.startsWith("..") && !path.isAbsolute(relative);

if (isInProject && EXTENSIONS.has(path.extname(file).toLowerCase())) {
  const problems = [];
  try {
    await format(file);
  } catch (error) {
    problems.push(`Prettier: ${error.message}`);
  }
  try {
    const report = await lint(file);
    if (report) problems.push(`ESLint:\n${report}`);
  } catch (error) {
    problems.push(`ESLint: ${error.message}`);
  }

  if (problems.length > 0) {
    console.error(`Problemas en ${relative}:\n${problems.join("\n")}`);
    process.exitCode = 2;
  }
}
