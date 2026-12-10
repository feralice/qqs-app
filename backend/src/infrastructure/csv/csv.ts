import type { Column, TabularExporter } from "../../application/common/tabular-exporter.js";

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeCell(value: string | number | boolean | undefined): string {
  if (value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && FORMULA_PREFIX.test(text)) text = `'${text}`;
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv<T>(rows: T[], columns: Column<T>[]): string {
  const lines = [columns.map((column) => escapeCell(column.header))];
  for (const row of rows) lines.push(columns.map((column) => escapeCell(column.value(row))));
  return `\uFEFF${lines.map((cells) => cells.join(";")).join("\r\n")}\r\n`;
}

export class CsvExporter implements TabularExporter {
  readonly contentType = "text/csv; charset=utf-8";
  readonly extension = "csv";

  export<T>(rows: T[], columns: Column<T>[]): string {
    return toCsv(rows, columns);
  }
}
