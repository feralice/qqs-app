import { useEffect, useMemo, useState } from "react";
import { Linking, Text } from "react-native";
import { useRouter } from "expo-router";
import type { VisitDetails } from "@qqs/contracts";

import { useAuth } from "../../src/modules/auth/AuthContext";
import { createVisitApi } from "../../src/modules/visits/visit-api";
import { AppShell } from "../../src/modules/auth/AppShell";
import { Button } from "../../src/shared/ui/components/Button";
import { Card } from "../../src/shared/ui/components/Card";
import { Banner, EmptyState } from "../../src/shared/ui/components/Feedback";
import { ScreenHeader } from "../../src/shared/ui/components/ScreenHeader";
import { Screen } from "../../src/shared/ui/layout/Screen";
import { styles } from "../../src/modules/admin/AdminHistoryScreen.styles";

export default function OperationsMap() {
  const router = useRouter();
  const { accessToken } = useAuth();
  const api = useMemo(() => createVisitApi(accessToken), [accessToken]);
  const [visits, setVisits] = useState<VisitDetails[]>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    void api.listVisits().then(
      (items) => { if (active) setVisits(items.filter((visit) => visit.arrival?.location)); },
      () => { if (active) setError("Não foi possível carregar os check-ins."); },
    );
    return () => { active = false; };
  }, [api]);

  return (
    <AppShell>
      <Screen scroll>
        <ScreenHeader title="Mapa de check-ins" subtitle="Onde os técnicos registraram chegada." onBack={() => router.replace("/admin" as never)} />
        {error && <Banner tone="danger" message={error} />}
        {!visits && !error && <Text style={styles.muted}>Carregando check-ins...</Text>}
        {visits?.length === 0 && <EmptyState icon="location-outline" title="Nenhum check-in com localização" description="Os check-ins feitos com GPS aparecerão aqui." />}
        {visits?.map((visit) => {
          const location = visit.arrival?.location;
          if (!location) return null;
          return (
            <Card key={visit.id}>
              <Text style={styles.heading}>{visit.clientName}</Text>
              {visit.arrival && <Text style={styles.muted}>{new Date(visit.arrival.arrivedAt).toLocaleString("pt-BR")}</Text>}
              <Button label="Ver no Google Maps" icon="map-outline" variant="secondary" onPress={async () => {
                try {
                  await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`);
                } catch {
                  setError("Não foi possível abrir o Google Maps.");
                }
              }} />
            </Card>
          );
        })}
      </Screen>
    </AppShell>
  );
}
