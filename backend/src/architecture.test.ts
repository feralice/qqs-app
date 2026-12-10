import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// presentation -> infrastructure -> application -> domain
const SRC = dirname(fileURLToPath(import.meta.url));
type Layer = "domain" | "application" | "infrastructure" | "presentation";

const allowedLayers: Record<Layer, Layer[]> = {
  domain: ["domain"],
  application: ["application", "domain"],
  infrastructure: ["infrastructure", "application", "domain"],
  presentation: ["presentation", "infrastructure", "application", "domain"],
};

const allowedPackages: Record<Layer, (name: string) => boolean> = {
  domain: (name) => name === "@qqs/contracts",
  application: (name) => name === "@qqs/contracts" || name.startsWith("node:"),
  infrastructure: () => true,
  presentation: () => true,
};

const IMPORT_SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*)["']([^"']+)["']/g;

export function specifiersOf(source: string): string[] {
  return [...source.matchAll(IMPORT_SPECIFIER)].map(([, specifier]) => specifier!);
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") ? [path] : [];
  });
}

function layerOf(path: string): Layer | undefined {
  const top = relative(SRC, path).split(/[\\/]/)[0];
  return top in allowedLayers ? (top as Layer) : undefined;
}

function violations(): string[] {
  const found: string[] = [];
  for (const file of sourceFiles(SRC)) {
    const layer = layerOf(file);
    if (!layer) continue;
    const imports = readFileSync(file, "utf8").matchAll(IMPORT_SPECIFIER);
    for (const [, specifier] of imports) {
      const where = relative(SRC, file);
      if (specifier.startsWith(".")) {
        const target = layerOf(resolve(dirname(file), specifier));
        if (target && !allowedLayers[layer].includes(target)) found.push(`${where}: ${layer} -> ${target} (${specifier})`);
      } else if (!allowedPackages[layer](specifier)) {
        found.push(`${where}: ${layer} -> package ${specifier}`);
      }
    }
  }
  return found;
}

test("source dependencies point only inwards", () => {
  assert.deepEqual(violations(), []);
});

test("the import scanner also sees dynamic imports and require", () => {
  assert.deepEqual(
    specifiersOf('import a from "x";\nexport * from "../y.js";\nconst z = await import("w");\nconst q = require("node:fs");'),
    ["x", "../y.js", "w", "node:fs"],
  );
});
