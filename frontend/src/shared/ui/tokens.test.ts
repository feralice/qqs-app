import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

function collect(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) collect(full, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && name !== "theme.ts") out.push(full);
  }
  return out;
}

const root = path.resolve(__dirname, "../../..");
const files = [...collect(path.join(root, "src")), ...collect(path.join(root, "app"))];

test("estilos usam tokens do tema em vez de cores e tamanhos soltos", () => {
  const offenders: string[] = [];
  for (const file of files) {
    readFileSync(file, "utf8").split("\n").forEach((line, index) => {
      if (/["']#[0-9A-Fa-f]{3,8}["']/.test(line) || /fontSize: \d/.test(line) || /borderRadius: \d/.test(line)) {
        offenders.push(`${path.relative(root, file)}:${index + 1}`);
      }
    });
  }
  assert.deepEqual(offenders, []);
});
