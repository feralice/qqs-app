import React, { useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { ClientSummary, VisitDetails } from "@qqs/contracts";

import { VisitCard } from "./VisitCard";
import { Banner, EmptyState } from "../../shared/ui/components/Feedback";
import { SegmentedControl } from "../../shared/ui/components/SegmentedControl";
import { WeekCalendarStrip } from "../../shared/ui/components/WeekCalendarStrip";
import { MAX_CONTENT_WIDTH, useLayout } from "../../shared/ui/layout/layout";
import { theme } from "../../shared/ui/theme";
import { styles } from "./VisitsScreen.styles";
import { TechnicianCreateVisitModal, type TechnicianVisitDraft } from "./TechnicianCreateVisitModal";

export type VisitsScreenProps = {
  visits: VisitDetails[];
  onOpen: (visitId: string) => void;
  initialDate?: string;
  clients?: ClientSummary[];
  onCreateVisit?: (draft: TechnicianVisitDraft) => Promise<void> | void;
  pendingSyncCount?: number;
  rejectedSyncCount?: number;
  onSync?: () => void;
};

type Scope = "day" | "all";

export function VisitsScreen({
  visits: allVisits,
  onOpen,
  initialDate,
  clients = [],
  onCreateVisit,
  pendingSyncCount = 0,
  rejectedSyncCount = 0,
  onSync,
}: VisitsScreenProps) {
  const { gutter } = useLayout();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const todayStr = useMemo(() => new Date().toISOString().substring(0, 10), []);

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    if (initialDate) return initialDate;
    if (allVisits.some((v) => v.scheduledFor?.startsWith(todayStr))) return todayStr;
    const firstScheduled = allVisits.find((v) => v.scheduledFor)?.scheduledFor;
    return firstScheduled ? firstScheduled.substring(0, 10) : todayStr;
  });
  const [scope, setScope] = useState<Scope>("day");

  const visitCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of allVisits) {
      if (v.scheduledFor) {
        const d = v.scheduledFor.substring(0, 10);
        counts[d] = (counts[d] ?? 0) + 1;
      }
    }
    return counts;
  }, [allVisits]);

  const displayedVisits = useMemo(
    () => (scope === "all" ? allVisits : allVisits.filter((v) => v.scheduledFor?.startsWith(selectedDate))),
    [allVisits, selectedDate, scope],
  );

  const filterByDate = scope === "day";
  const countLabel = `${displayedVisits.length} ${displayedVisits.length === 1 ? "visita" : "visitas"}`;

  const header = (
    <View style={styles.header}>
      <View>
        <Text accessibilityRole="header" style={styles.title}>Minhas visitas</Text>
        <Text style={styles.subtitle}>Visitas e checklists do dia</Text>
      </View>

      {rejectedSyncCount > 0 && (
        <Banner
          tone="danger"
          message={rejectedSyncCount === 1
            ? "1 registro recusado pelo servidor. Procure o gestor para conferir a visita."
            : `${rejectedSyncCount} registros recusados pelo servidor. Procure o gestor para conferir as visitas.`}
        />
      )}
      {pendingSyncCount > 0 && (
        <Banner
          tone="info"
          message={pendingSyncCount === 1 ? "1 registro aguardando envio" : `${pendingSyncCount} registros aguardando envio`}
          actionLabel={onSync ? "Sincronizar agora" : undefined}
          onAction={onSync}
        />
      )}

      <WeekCalendarStrip
        selectedDate={selectedDate}
        onSelectDate={(date) => { setSelectedDate(date); setScope("day"); }}
        visitCountsByDate={visitCountsByDate}
        enableMonthView
      />

      <SegmentedControl<Scope>
        accessibilityLabel="Período das visitas"
        value={scope}
        onChange={setScope}
        options={[{ value: "day", label: "Dia" }, { value: "all", label: "Todas" }]}
      />

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>
          {filterByDate ? `Visitas de ${selectedDate.split("-").reverse().join("/")}` : "Todas as visitas"}
        </Text>
        <Text style={styles.listCount}>{countLabel}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        contentContainerStyle={[styles.list, { maxWidth: MAX_CONTENT_WIDTH, paddingHorizontal: gutter }]}
        data={displayedVisits}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={
          <EmptyState
            icon="clipboard-outline"
            title={filterByDate ? "Nenhuma visita nesta data" : "Nenhuma visita atribuída"}
            description={filterByDate
              ? "Não há atendimentos agendados para este dia. Escolha outra data no calendário ou toque em Todas."
              : "Quando uma empresa for atribuída a você, ela aparecerá nesta lista."}
          />
        }
        renderItem={({ item }) => <VisitCard visit={item} onPress={() => onOpen(item.id)} />}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Adicionar nova visita"
        onPress={() => setCreateModalOpen(true)}
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
      >
        <Ionicons name="add" size={22} color={theme.colors.white} />
        <Text style={styles.fabText}>Nova visita</Text>
      </Pressable>

      <TechnicianCreateVisitModal
        visible={createModalOpen}
        clients={clients}
        onClose={() => setCreateModalOpen(false)}
        onSave={async (draft) => {
          await onCreateVisit?.(draft);
        }}
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}
