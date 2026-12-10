import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { AdminAlertSummary, AdminDashboardSummary as DashboardSummary, EmployeeOperationalStatus } from "@qqs/contracts";

import { theme } from "../../shared/ui/theme";
import { Badge, type BadgeVariant } from "../../shared/ui/components/Badge";
import { Card, Section } from "../../shared/ui/components/Card";
import { EmptyState } from "../../shared/ui/components/Feedback";
import { StatCard } from "../../shared/ui/components/StatCard";
import { Avatar } from "../../shared/ui/components/Avatar";
import { Grid } from "../../shared/ui/layout/Grid";
import { formatShortDate } from "./admin-day";
import { styles } from "./AdminDashboardSummary.styles";

export type AdminDashboardSummaryProps = {
  summary?: DashboardSummary;
  isLoading?: boolean;
  isStale?: boolean;
  onOpenAlert?: (alertId: string) => void;
  onOpenVisit?: (visitId: string) => void;
};

const ALERT_ICONS: Record<AdminAlertSummary["type"], keyof typeof Ionicons.glyphMap> = {
  overdue: "time-outline",
  problem: "warning-outline",
  outside_radius: "location-outline",
};

const STATUS: Record<EmployeeOperationalStatus["status"], { label: string; variant: BadgeVariant; order: number }> = {
  busy: { label: "Em visita", variant: "info", order: 0 },
  available: { label: "Disponível", variant: "success", order: 1 },
  offline: { label: "Offline", variant: "neutral", order: 2 },
};

const TEAM_PREVIEW = 5;

function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function AdminDashboardSummary({
  summary,
  isLoading = false,
  isStale = false,
  onOpenAlert,
  onOpenVisit,
}: AdminDashboardSummaryProps) {
  const [showAllTeam, setShowAllTeam] = useState(false);

  if (!summary && !isLoading) {
    return (
      <Card>
        <EmptyState icon="cloud-offline-outline" title="Resumo indisponível" description="Não foi possível calcular o resumo agora." />
      </Card>
    );
  }

  const counts = summary?.counts;
  const hasVisits = counts ? counts.scheduled + counts.inProgress + counts.completed > 0 : false;
  const overdue = counts?.overdue ?? 0;
  const team = [...(summary?.employees ?? [])].sort(
    (a, b) => STATUS[a.status].order - STATUS[b.status].order || a.name.localeCompare(b.name, "pt-BR"),
  );
  const visibleTeam = showAllTeam ? team : team.slice(0, TEAM_PREVIEW);
  const interactive = Boolean(onOpenAlert || onOpenVisit);

  return (
    <View accessibilityLabel="Resumo do dia" style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text accessibilityRole="header" style={styles.title}>Resumo do dia</Text>
          <Text style={styles.date}>{isLoading && !summary ? "Carregando resumo..." : formatShortDate(summary!.date)}</Text>
        </View>
        {summary && (
          isStale ? (
            <Badge variant="warning" iconName="cloud-offline-outline" label={`Atualizado às ${timeOf(summary.lastUpdatedAt)}`} />
          ) : (
            <Text style={styles.updated}>{`Atualizado às ${timeOf(summary.lastUpdatedAt)}`}</Text>
          )
        )}
      </View>

      {!summary || hasVisits || overdue > 0 ? (
        <Grid>
          <StatCard title="Agendadas" value={counts?.scheduled ?? 0} iconName="calendar-outline" accentColor={theme.colors.primary} loading={!summary} />
          <StatCard title="Em andamento" value={counts?.inProgress ?? 0} iconName="play-circle-outline" accentColor={theme.colors.accent} loading={!summary} />
          <StatCard title="Concluídas" value={counts?.completed ?? 0} iconName="checkmark-circle-outline" accentColor={theme.colors.success} loading={!summary} />
          <StatCard title="Atrasadas" value={overdue} iconName="alert-circle-outline"
            accentColor={overdue > 0 ? theme.colors.danger : theme.colors.textSubtle} loading={!summary} />
        </Grid>
      ) : (
        <Card>
          <EmptyState icon="calendar-outline" title="Nenhuma visita para este dia" description="Use o botão acima para agendar uma visita." />
        </Card>
      )}

      {summary && summary.alerts.length > 0 && (
        <Section title="Alertas críticos">
          <View style={styles.alerts}>
            {summary.alerts.map((alert) => {
              const content = (
                <>
                  <View style={styles.alertIcon}>
                    <Ionicons name={ALERT_ICONS[alert.type]} size={theme.size.icon} color={theme.colors.danger} />
                  </View>
                  <Text numberOfLines={2} style={styles.alertText}>{alert.message}</Text>
                  {interactive && <Ionicons name="chevron-forward" size={theme.size.icon} color={theme.colors.danger} />}
                </>
              );
              return interactive ? (
                <Pressable key={alert.id} accessibilityRole="button" accessibilityLabel={alert.message}
                  onPress={() => { onOpenAlert?.(alert.id); onOpenVisit?.(alert.visitId); }}
                  style={({ pressed }) => [styles.alert, pressed && styles.alertPressed]}>
                  {content}
                </Pressable>
              ) : (
                <View key={alert.id} style={styles.alert}>{content}</View>
              );
            })}
          </View>
        </Section>
      )}

      {team.length > 0 && (
        <Section title={`Equipe em campo · ${team.length} ${team.length === 1 ? "técnico" : "técnicos"}`}>
          <Card style={styles.teamCard}>
            {visibleTeam.map((employee, index) => {
              const status = STATUS[employee.status];
              return (
                <View key={employee.id} style={[styles.teamRow, index > 0 && styles.teamRowDivider]}>
                  <Avatar name={employee.name} size={36} />
                  <View style={styles.teamInfo}>
                    <Text numberOfLines={1} style={styles.teamName}>{employee.name}</Text>
                    {employee.status === "busy" && employee.activeVisits > 0 && (
                      <Text style={styles.teamMeta}>{`${employee.activeVisits} ${employee.activeVisits === 1 ? "visita ativa" : "visitas ativas"}`}</Text>
                    )}
                  </View>
                  <Badge label={status.label} variant={status.variant} showDot />
                </View>
              );
            })}
            {team.length > TEAM_PREVIEW && (
              <Pressable accessibilityRole="button" accessibilityLabel={showAllTeam ? "Mostrar menos" : `Ver todos (${team.length})`}
                onPress={() => setShowAllTeam((value) => !value)} style={styles.teamToggle}>
                <Text style={styles.teamToggleText}>{showAllTeam ? "Mostrar menos" : `Ver todos (${team.length})`}</Text>
              </Pressable>
            )}
          </Card>
        </Section>
      )}
    </View>
  );
}
