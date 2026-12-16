import { useEffect, useMemo, useState } from "react";
import { Linking, Text } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { VisitDetails } from "@qqs/contracts";

import { useAuth } from "../../../src/modules/auth/AuthContext";
import { createVisitApi } from "../../../src/modules/visits/visit-api";
import { AppShell } from "../../../src/modules/auth/AppShell";
import { Button } from "../../../src/shared/ui/components/Button";
import { Card } from "../../../src/shared/ui/components/Card";
import { Banner } from "../../../src/shared/ui/components/Feedback";
import { ScreenHeader } from "../../../src/shared/ui/components/ScreenHeader";
import { RescheduleSheet } from "../../../src/modules/visits/RescheduleSheet";
import { createLocalId } from "../../../src/modules/sync/local-id";
import { Screen } from "../../../src/shared/ui/layout/Screen";
import { LateSyncBadge } from "../../../src/modules/admin/LateSyncBadge";
import { styles } from "../../../src/modules/admin/AdminHistoryScreen.styles";

export default function AdminVisit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { session } = useAuth();
  const api = useMemo(() => createVisitApi(session), [session]);
  const [visit, setVisit] = useState<VisitDetails | null>();
  const [rescheduling, setRescheduling] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    void api.getVisit(id).then(
      (item) => { if (active) setVisit(item); },
      () => { if (active) setVisit(null); },
    );
    return () => { active = false; };
  }, [api, id]);

  const location = visit?.arrival?.location ?? visit?.clientLocation;
  return (
    <AppShell>
      <Screen scroll>
        <ScreenHeader title={visit?.clientName ?? "Visita"} onBack={() => router.back()} />
        {visit === undefined && <Text style={styles.muted}>Carregando visita...</Text>}
        {visit === null && <Banner tone="danger" message="Não foi possível carregar esta visita." />}
        {visit && (
          <Card>
            <LateSyncBadge lateSync={visit.lateSync} />
            {visit.clientAddress && <Text style={styles.muted}>{visit.clientAddress}</Text>}
            {visit.scheduledFor && <Text style={styles.muted}>{new Date(visit.scheduledFor).toLocaleString("pt-BR")}</Text>}
            {visit.description && <Text style={styles.muted}>{visit.description}</Text>}
            {visit.reschedules?.map((entry) => (
              <Text key={entry.at} style={styles.muted}>
                {`Reagendada em ${new Date(entry.at).toLocaleDateString("pt-BR")}: ${entry.reason}`}
              </Text>
            ))}
            {visit.status === "assigned" && (
              <Button label="Reagendar" icon="calendar-outline" variant="secondary" onPress={() => setRescheduling(true)} />
            )}
            {location && (
              <Button
                label={visit.arrival?.location ? "Ver check-in no Google Maps" : "Ver empresa no Google Maps"}
                icon="map-outline"
                variant="secondary"
                onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`)}
              />
            )}
          </Card>
        )}
      </Screen>
      <RescheduleSheet
        visible={rescheduling}
        currentDate={visit?.scheduledFor}
        onClose={() => setRescheduling(false)}
        onConfirm={async ({ scheduledFor, reason }) => {
          if (!id) return;
          setVisit(await api.rescheduleVisit(id, { operationId: createLocalId(), scheduledFor, reason }));
        }}
      />
    </AppShell>
  );
}
