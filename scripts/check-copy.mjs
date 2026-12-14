// Mechanical checks for CLAUDE.md rules that ESLint cannot express:
// no em or en dashes, no rounded-full outside dots and switches, no raw colours in components,
// and no console.log. Exits non-zero with a file:line list when anything is found.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SOURCE_EXTENSIONS = /\.(ts|tsx|css|mjs)$/;

/** rounded-full is reserved for avatars, status dots, chart markers, the toggle and the grabber. */
const ROUNDED_FULL_ALLOWED = new Set([
  "src/components/ui/Tag.tsx",
  "src/components/ui/Toggle.tsx",
  "src/components/ui/Modal.tsx",
  "src/components/charts/AllTimeProgressChart.tsx",
  "src/components/charts/ProgressChartCard.tsx",
]);

/** Raw colours live only in tokens, plus brand.ts for image routes that cannot read CSS variables. */
const RAW_COLOUR_ALLOWED = new Set(["src/lib/brand.ts"]);

const RULES = [
  {
    name: "em or en dash",
    pattern: /[–—]/,
    applies: () => true,
  },
  {
    name: "rounded-full outside dots and switches",
    pattern: /\brounded-full\b/,
    applies: (file) => file.endsWith(".tsx") && !ROUNDED_FULL_ALLOWED.has(file),
  },
  {
    name: "raw colour value (use a token)",
    pattern: /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/,
    applies: (file) =>
      /\.(ts|tsx)$/.test(file) && !file.startsWith("src/styles/") && !RAW_COLOUR_ALLOWED.has(file),
  },
  {
    name: "console.log",
    pattern: /\bconsole\.log\(/,
    applies: (file) => file.startsWith("src/"),
  },
];

function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : SOURCE_EXTENSIONS.test(name) ? [path] : [];
  });
}

const files = ["src", "scripts"]
  .flatMap((directory) => walk(join(ROOT, directory)))
  .map((path) => relative(ROOT, path).split(sep).join("/"))
  .filter((file) => file !== "scripts/check-copy.mjs");

const problems = [];
for (const file of files) {
  const lines = readFileSync(join(ROOT, file), "utf8").split("\n");
  for (const rule of RULES) {
    if (!rule.applies(file)) continue;
    lines.forEach((line, index) => {
      if (rule.pattern.test(line)) problems.push(`${file}:${index + 1}  ${rule.name}`);
    });
  }
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n\n${problems.length} copy or style problems.\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Checked ${files.length} files: no copy or style problems.\n`);
}
