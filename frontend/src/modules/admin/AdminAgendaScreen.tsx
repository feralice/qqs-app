import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ClientSummary, EmployeeSummary, VisitDetails } from "@qqs/contracts";

import { Badge, type BadgeVariant } from "../../shared/ui/components/Badge";
import { EmptyState } from "../../shared/ui/components/Feedback";
import { ScreenHeader } from "../../shared/ui/components/ScreenHeader";
import { WeekCalendarStrip } from "../../shared/ui/components/WeekCalendarStrip";
import { Screen } from "../../shared/ui/layout/Screen";
import { theme } from "../../shared/ui/theme";
import { AdminScheduleModal, type AdminScheduleDraft } from "./AdminScheduleModal";
import { countByDate, formatShortDate, todayKey, visitsOnDate } from "./admin-day";
import { styles } from "./AdminAgendaScreen.styles";

export type AdminAgendaScreenProps = {
  visits?: VisitDetails[];
  employees?: EmployeeSummary[];
  clients?: ClientSummary[];
  initialDate?: string;
  onScheduleVisit?: (data: AdminScheduleDraft) => Promise<void> | void;
  onOpenVisit?: (visitId: string) => void;
};

function statusOf(status: VisitDetails["status"]): { label: string; variant: BadgeVariant } {
  if (status === "completed") return { label: "Concluída", variant: "success" };
  if (status === "in_progress") return { label: "Em andamento", variant: "info" };
  return { label: "Aguardando", variant: "neutral" };
}

function timeOf(iso?: string): string {
  return iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "--:--";
}

export function AdminAgendaScreen({
  visits = [],
  employees = [],
  clients = [],
  initialDate,
  onScheduleVisit,
  onOpenVisit,
}: AdminAgendaScreenProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate ?? todayKey());
  const [scheduling, setScheduling] = useState(false);
  const [saving, setSaving] = useState(false);
  const counts = useMemo(() => countByDate(visits), [visits]);
  const dayVisits = useMemo(
    () => visitsOnDate(visits, selectedDate).sort((a, b) => (a.scheduledFor ?? "").localeCompare(b.scheduledFor ?? "")),
    [visits, selectedDate],
  );

  async function schedule(data: AdminScheduleDraft) {
    setSaving(true);
    try {
      await onScheduleVisit?.(data);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Screen scroll>
        <ScreenHeader title="Agenda" subtitle="Visitas agendadas por dia"
          action={{ label: "Agendar", icon: "add", onPress: () => setScheduling(true) }} />
        <WeekCalendarStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} visitCountsByDate={counts} enableMonthView />

        <View style={styles.dayHeader}>
          <Text style={styles.dayTitle}>{`Visitas em ${formatShortDate(selectedDate)}`}</Text>
          <Text style={styles.dayCount}>{`${dayVisits.length} ${dayVisits.length === 1 ? "visita" : "visitas"}`}</Text>
        </View>

        {dayVisits.length === 0 ? (
          <EmptyState icon="calendar-outline" title="Nenhuma visita neste dia" description="Toque em Agendar para marcar uma visita." />
        ) : (
          dayVisits.map((visit) => {
            const status = statusOf(visit.status);
            return (
              <Pressable key={visit.id} accessibilityRole="button" accessibilityLabel={`Abrir visita de ${visit.clientName}`}
                onPress={() => onOpenVisit?.(visit.id)} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
                <View style={styles.time}>
                  <Text style={styles.timeText}>{timeOf(visit.scheduledFor)}</Text>
                </View>
                <View style={styles.cardBody}>
                  <Text numberOfLines={1} style={styles.client}>{visit.clientName}</Text>
                  {visit.clientAddress ? <Text numberOfLines={1} style={styles.address}>{visit.clientAddress}</Text> : null}
                  <View style={styles.cardFooter}>
                    <Badge label={status.label} variant={status.variant} />
                    <Text style={styles.systems}>{`${visit.systemsCount} ${visit.systemsCount === 1 ? "sistema" : "sistemas"}`}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={theme.size.iconSm} color={theme.colors.textSubtle} />
              </Pressable>
            );
          })
        )}
      </Screen>

      <AdminScheduleModal visible={scheduling} onClose={() => setScheduling(false)} onSave={schedule}
        employees={employees} clients={clients} loading={saving} />
    </>
  );
}
