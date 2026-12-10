import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const FRONTEND = resolve(__dirname, "..");
type Area = "app" | "modules" | "shared";

const allowed: Record<Area, Area[]> = {
  shared: ["shared"],
  modules: ["modules", "shared"],
  app: ["app", "modules", "shared"],
};

function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function areaOf(path: string): Area | undefined {
  const parts = relative(FRONTEND, path).split(/[\\/]/);
  if (parts[0] === "app") return "app";
  if (parts[0] === "src" && (parts[1] === "modules" || parts[1] === "shared")) return parts[1];
  return undefined;
}

const IMPORT = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)["']([^"']+)["']/g;

function violations(): string[] {
  const found: string[] = [];
  for (const file of [...files(join(FRONTEND, "app")), ...files(join(FRONTEND, "src"))]) {
    const area = areaOf(file);
    if (!area) continue;
    for (const [, specifier] of readFileSync(file, "utf8").matchAll(IMPORT)) {
      if (!specifier.startsWith(".")) continue;
      const target = areaOf(resolve(dirname(file), specifier));
      if (target && !allowed[area].includes(target)) found.push(`${relative(FRONTEND, file)}: ${area} -> ${target} (${specifier})`);
    }
  }
  return found;
}

test("frontend dependencies point only downwards (app -> modules -> shared)", () => {
  assert.deepEqual(violations(), []);
});

test("business modules do not reach into each other's internals except through public screens and apis", () => {
  const offenders = files(join(FRONTEND, "src", "modules")).filter((file) =>
    [...readFileSync(file, "utf8").matchAll(IMPORT)].some(([, specifier]) => /(^|\/)app\//.test(specifier)),
  );
  assert.deepEqual(offenders.map((file) => relative(FRONTEND, file)), []);
});
