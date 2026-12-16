import React, { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "../../shared/ui/components/Button";
import { TextField } from "../../shared/ui/components/TextField";
import { Badge } from "../../shared/ui/components/Badge";
import { Card } from "../../shared/ui/components/Card";
import { Banner, EmptyState } from "../../shared/ui/components/Feedback";
import { ScreenHeader } from "../../shared/ui/components/ScreenHeader";
import { Screen } from "../../shared/ui/layout/Screen";
import { LateSyncBadge } from "./LateSyncBadge";
import { styles } from "./AdminHistoryScreen.styles";

export type AdminHistoryItem = { id: string; clientName: string; status: string; scheduledFor: string; lateSync?: boolean };

type AdminHistoryScreenProps = {
  items?: AdminHistoryItem[];
  isLoading?: boolean;
  isOffline?: boolean;
  error?: string;
  period?: { from: string; to: string };
  onExport?: () => Promise<void>;
  onFilter?: (from: string, to: string) => void;
  onBack?: () => void;
  onOpenVisit?: (visitId: string) => void;
};

const statusNames: Record<string, string> = {
  assigned: "Agendada",
  in_progress: "Em andamento",
  completed: "Concluída",
};

function validDate(value: string): boolean {
  const parsed = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export function AdminHistoryScreen({
  items = [], isLoading = false, isOffline = false, error, period, onExport, onFilter, onBack, onOpenVisit,
}: AdminHistoryScreenProps) {
  const [from, setFrom] = useState(period?.from ?? "");
  const [to, setTo] = useState(period?.to ?? "");
  const [company, setCompany] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);
  const filtered = items.filter((item) => item.clientName.toLowerCase().includes(company.trim().toLowerCase()));

  function filter() {
    const valid = validDate(from) && validDate(to) && from <= to;
    setInvalid(!valid);
    if (valid) onFilter?.(from, to);
  }

  async function download() {
    setExporting(true);
    setExportFailed(false);
    try {
      await onExport?.();
    } catch {
      setExportFailed(true);
    } finally {
      setExporting(false);
    }
  }

  return (
    <Screen scroll keyboard>
      <ScreenHeader title="Histórico de visitas" subtitle="Consulte e exporte os atendimentos por período." onBack={onBack} />
      {isOffline && <Banner tone="info" message="Exibindo dados salvos offline" />}
      <Card>
        <View style={styles.row}>
          <View style={styles.halfCol}><TextField label="Data inicial" hint="AAAA-MM-DD" placeholder="AAAA-MM-DD" value={from} onChangeText={setFrom} /></View>
          <View style={styles.halfCol}><TextField label="Data final" hint="AAAA-MM-DD" placeholder="AAAA-MM-DD" value={to} onChangeText={setTo} /></View>
        </View>
        <TextField label="Filtrar cliente" icon="search-outline" value={company} onChangeText={setCompany} />
        {invalid && <Banner tone="danger" message="Informe um período válido no formato AAAA-MM-DD." />}
        {onFilter && <Button label="Buscar visitas" icon="search" onPress={filter} loading={isLoading} />}
      </Card>
      {onExport && !isLoading && !error && <Button label="Exportar período em CSV" icon="download-outline" variant="secondary" loading={exporting} onPress={download} />}
      {exportFailed && <Banner tone="danger" message="Não foi possível exportar o histórico." />}
      {error && <Banner tone="danger" message={error} />}
      {isLoading ? <Text style={styles.muted}>Carregando histórico</Text> :
        filtered.length === 0 ? <EmptyState icon="time-outline" title="Nenhuma visita encontrada" description="Ajuste o período ou o filtro de cliente." /> :
          filtered.map((item) => (
            <Card key={item.id} onPress={onOpenVisit ? () => onOpenVisit(item.id) : undefined}>
              <View style={styles.row}>
                <View style={styles.info}>
                  <Text style={styles.heading}>{item.clientName}</Text>
                  {item.scheduledFor && <Text style={styles.muted}>{new Date(item.scheduledFor).toLocaleDateString("pt-BR")}</Text>}
                  <LateSyncBadge lateSync={item.lateSync} />
                </View>
                <Badge label={statusNames[item.status] ?? item.status} variant={item.status === "completed" ? "success" : item.status === "in_progress" ? "accent" : "neutral"} />
              </View>
            </Card>
          ))}
    </Screen>
  );
}
