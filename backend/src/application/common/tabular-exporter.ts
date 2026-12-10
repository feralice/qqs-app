export type Column<T> = { header: string; value: (row: T) => string | number | boolean | undefined };

export type TabularExporter = {
  readonly contentType: string;
  readonly extension: string;
  export<T>(rows: T[], columns: Column<T>[]): string;
};
