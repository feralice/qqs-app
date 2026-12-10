import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { AdminDashboardSummary as DashboardSummary, ClientSummary, EmployeeSummary, VisitDetails } from "@qqs/contracts";

import { useOptionalAuth } from "../auth/AuthContext";
import { Button } from "../../shared/ui/components/Button";
import { Section } from "../../shared/ui/components/Card";
import { Grid } from "../../shared/ui/layout/Grid";
import { Screen } from "../../shared/ui/layout/Screen";
import { theme } from "../../shared/ui/theme";
import { AdminScheduleModal, type AdminScheduleDraft } from "./AdminScheduleModal";
import { AdminDashboardSummary } from "./AdminDashboardSummary";
import { buildDaySummary, formatLongDate, todayKey } from "./admin-day";
import { styles } from "./AdminHomeScreen.styles";

export type AdminHomeScreenProps = {
  userName?: string;
  visits?: VisitDetails[];
  employees?: EmployeeSummary[];
  clients?: ClientSummary[];
  onScheduleVisit?: (data: AdminScheduleDraft) => Promise<void> | void;
  onOpenVisit?: (visitId: string) => void;
  onOpenClients?: () => void;
  onOpenEmployees?: () => void;
  onOpenHistory?: () => void;
  onOpenMap?: () => void;
  initialDate?: string;
  dashboardSummary?: DashboardSummary;
};

export function AdminHomeScreen({
  userName,
  visits = [],
  employees = [],
  clients = [],
  onScheduleVisit,
  onOpenVisit,
  onOpenClients,
  onOpenEmployees,
  onOpenHistory,
  onOpenMap,
  initialDate,
  dashboardSummary,
}: AdminHomeScreenProps) {
  const auth = useOptionalAuth();
  const firstName = (userName ?? auth?.user?.name ?? "").trim().split(/\s+/)[0] || "supervisor";
  const [scheduling, setScheduling] = useState(false);
  const [saving, setSaving] = useState(false);
  const date = initialDate ?? todayKey();
  const summary = useMemo(() => dashboardSummary ?? buildDaySummary(visits, employees, date), [dashboardSummary, visits, employees, date]);

  async function schedule(data: AdminScheduleDraft) {
    setSaving(true);
    try {
      await onScheduleVisit?.(data);
    } finally {
      setSaving(false);
    }
  }

  const shortcuts = ([
    ["Empresas", "business-outline", onOpenClients],
    ["Funcionários", "people-outline", onOpenEmployees],
    ["Histórico", "time-outline", onOpenHistory],
    ["Mapa", "map-outline", onOpenMap],
  ] as const).filter(([, , action]) => action);

  return (
    <>
      <Screen scroll>
        <View style={styles.greeting}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{`Olá, ${firstName}`}</Text>
          <Text style={styles.subtitle}>{formatLongDate(date)}</Text>
        </View>

        <Button label="Agendar visita" accessibilityLabel="Agendar nova visita" icon="add-circle-outline" onPress={() => setScheduling(true)} />

        <AdminDashboardSummary summary={summary} onOpenVisit={onOpenVisit} />

        {shortcuts.length > 0 && (
          <Section title="Atalhos">
            <Grid>
              {shortcuts.map(([label, icon, action]) => (
                <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={action}
                  style={({ pressed }) => [styles.shortcut, pressed && styles.shortcutPressed]}>
                  <View style={styles.shortcutIcon}>
                    <Ionicons name={icon} size={theme.size.icon} color={theme.colors.primary} />
                  </View>
                  <Text numberOfLines={1} style={styles.shortcutLabel}>{label}</Text>
                  <Ionicons name="chevron-forward" size={theme.size.iconSm} color={theme.colors.textSubtle} />
                </Pressable>
              ))}
            </Grid>
          </Section>
        )}
      </Screen>

      <AdminScheduleModal
        visible={scheduling}
        onClose={() => setScheduling(false)}
        onSave={schedule}
        employees={employees}
        clients={clients}
        loading={saving}
      />
    </>
  );
}
