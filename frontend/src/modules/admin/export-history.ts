import { Platform } from "react-native";

import { getDefaultApiUrl } from "../auth/auth-api";
import { authorizedFetch, type AuthCredentials } from "../auth/authorized-fetch";

export async function exportHistoryCsv(credentials: AuthCredentials, period: { from: string; to: string }): Promise<void> {
  const query = new URLSearchParams(period);
  const response = await authorizedFetch(credentials, fetch, `${getDefaultApiUrl()}/admin/history.csv?${query}`);
  if (!response.ok) throw new Error("history export failed");
  const name = `visitas_${period.from}_${period.to}.csv`;

  if (Platform.OS === "web") {
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }

  const [{ File, Paths }, { shareAsync }] = await Promise.all([import("expo-file-system"), import("expo-sharing")]);
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(new Uint8Array(await response.arrayBuffer()));
  await shareAsync(file.uri, { mimeType: "text/csv", dialogTitle: "Exportar histórico de visitas" });
}
