import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { VisitDetails } from "@qqs/contracts";

import { theme } from "../../shared/ui/theme";
import { Badge, type BadgeVariant } from "../../shared/ui/components/Badge";
import { styles } from "./VisitCard.styles";

function timeOf(iso?: string): string {
  return iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "--:--";
}

function statusOf(status: VisitDetails["status"]): { label: string; variant: BadgeVariant } {
  if (status === "completed") return { label: "Concluída", variant: "success" };
  if (status === "in_progress") return { label: "Em andamento", variant: "info" };
  return { label: "Aguardando chegada", variant: "neutral" };
}

export function VisitCard({ visit, onPress }: { visit: VisitDetails; onPress: () => void }) {
  const status = statusOf(visit.status);
  const teamSize = visit.employeeIds?.length ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir visita de ${visit.clientName}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.time, visit.status === "in_progress" && styles.timeActive]}>
        <Text style={[styles.timeText, visit.status === "in_progress" && styles.timeTextActive]}>{timeOf(visit.scheduledFor)}</Text>
      </View>

      <View style={styles.body}>
        <Text numberOfLines={2} style={styles.client}>{visit.clientName}</Text>
        {visit.clientAddress ? (
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={theme.size.iconSm} color={theme.colors.textSubtle} />
            <Text numberOfLines={1} style={styles.meta}>{visit.clientAddress}</Text>
          </View>
        ) : null}
        <Text style={styles.meta}>{`${visit.systemsCount} sistemas para vistoria`}</Text>

        <View style={styles.badges}>
          <Badge label={status.label} variant={status.variant} />
          {teamSize > 1 && <Badge label={`Equipe de ${teamSize}`} variant="accent" iconName="people-outline" />}
          {visit.arrival?.outsideRadius && <Badge label="Fora do raio" variant="warning" iconName="alert-circle-outline" />}
          {visit.syncStatus !== "synced" && <Badge label="Salvo offline no aparelho" variant="info" iconName="cloud-offline-outline" />}
        </View>
      </View>

      <Ionicons name="chevron-forward" size={theme.size.iconSm} color={theme.colors.textSubtle} />
    </Pressable>
  );
}
