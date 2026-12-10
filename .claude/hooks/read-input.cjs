let raw = "";
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  const field = process.argv[2];
  try {
    const input = JSON.parse(raw);
    const value = field.split(".").reduce((node, key) => (node == null ? undefined : node[key]), input);
    process.stdout.write(value == null ? "" : String(value));
  } catch {
    process.stdout.write("");
  }
});
