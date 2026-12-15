import React, { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { LIMITS, type EmployeeSummary, type VisitDetails, type VisitPhoto } from "@qqs/contracts";

import type { LocationProvider } from "../location/location-provider";
import { startVisit } from "./start-visit";
import { evaluateArrival, type ArrivalEvaluation } from "./arrival";
import { ArrivalJustification } from "./ArrivalJustification";
import { finishVisit } from "./finish-visit";
import type { VisitApi } from "./visit-api";
import type { SyncApi } from "../sync/sync-runner";
import { SyncQueue } from "../sync/sync-queue";
import { VisitStore } from "./visit-store";
import { LocationMap } from "../../shared/ui/components/LocationMap";
import { VisitTimer } from "./VisitTimer";
import { StaffPicker } from "../../shared/ui/components/StaffPicker";
import { ServiceReportCard } from "../../shared/ui/components/ServiceReportCard";
import { PhotoEvidencePicker } from "../../shared/ui/components/PhotoEvidencePicker";
import { Button } from "../../shared/ui/components/Button";
import { Badge } from "../../shared/ui/components/Badge";
import { Card, Section } from "../../shared/ui/components/Card";
import { Banner } from "../../shared/ui/components/Feedback";
import { RescheduleSheet } from "./RescheduleSheet";
import { createLocalId } from "../sync/local-id";
import { Screen } from "../../shared/ui/layout/Screen";
import { styles } from "./VisitDetailsScreen.styles";

export type VisitDetailsScreenProps = {
  visit: VisitDetails;
  api: SyncApi & Partial<Pick<VisitApi, "listEmployees" | "rescheduleVisit">>;
  locationProvider: LocationProvider;
  employeeId?: string;
  queue?: SyncQueue;
  store?: VisitStore;
  availableEmployees?: EmployeeSummary[];
};

export function VisitDetailsScreen({
  visit,
  api,
  locationProvider,
  employeeId = "employee-001",
  queue = new SyncQueue(),
  store = new VisitStore(),
  availableEmployees,
}: VisitDetailsScreenProps) {
  const [current, setCurrent] = useState(visit);
  const [message, setMessage] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [pendingArrival, setPendingArrival] = useState<ArrivalEvaluation>();
  const busy = useRef(false);

  // States for service execution
  const [description, setDescription] = useState(visit.description ?? "");
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>(
    () => visit.attendants?.map((a) => a.id) ?? [],
  );
  const [photos, setPhotos] = useState<VisitPhoto[]>(() => visit.photos ?? []);
  const [employees, setEmployees] = useState<EmployeeSummary[]>(
    () => availableEmployees ?? [],
  );
  const [liveLocation, setLiveLocation] = useState<{ latitude: number; longitude: number }>({
    latitude: -3.10194,
    longitude: -60.025,
  });

  useEffect(() => {
    if (availableEmployees) {
      setEmployees(availableEmployees);
    } else if (api.listEmployees) {
      api.listEmployees()
        .then((items) => {
          if (items && items.length > 0) setEmployees(items);
        })
        .catch(() => {
        });
    }
  }, [api, availableEmployees]);

  useEffect(() => {
    if (current.status === "assigned") {
      locationProvider.getArrivalLocation().then((res) => {
        if (res.status === "granted" && res.location) {
          setLiveLocation({
            latitude: res.location.latitude,
            longitude: res.location.longitude,
          });
        }
      });
    }
  }, [current.status, locationProvider]);

  async function handleStart() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    const arrival = await evaluateArrival(locationProvider, current.clientLocation);
    busy.current = false;
    if (arrival.outsideRadius) {
      setPendingArrival(arrival);
      setLoading(false);
      return;
    }
    await confirmArrival(arrival);
  }

  async function confirmArrival(arrival: ArrivalEvaluation, justification?: string) {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    await store.set(current);
    const result = await startVisit({
      visitId: current.id,
      now: new Date().toISOString(),
      arrival,
      justification,
      queue,
      store,
      api,
    });
    setPendingArrival(undefined);
    setCurrent(store.get(current.id) ?? current);
    setMessage(
      result.syncStatus === "synced"
        ? arrival.location
          ? "Chegada confirmada com sucesso via GPS no mapa!"
          : "Chegada registrada sem localização GPS."
        : "Chegada salva no aparelho; será sincronizada assim que houver rede.",
    );
    setLoading(false);
    busy.current = false;
  }

  async function handleFinish() {
    // A second tap would queue a second check-out with a fresh operation id.
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    const attendantsToSave = employees.filter((emp) => selectedStaffIds.includes(emp.id));
    const result = await finishVisit({
      visitId: current.id,
      clientId: current.clientId,
      employeeId,
      now: new Date().toISOString(),
      locationProvider,
      queue,
      store,
      api,
      description,
      attendants: attendantsToSave,
      photos,
    });
    setCurrent(result.visit);
    setMessage(
      result.syncStatus === "synced"
        ? "Atendimento finalizado e sincronizado com sucesso!"
        : "Atendimento finalizado localmente no aparelho (sincronização pendente).",
    );
    setLoading(false);
    busy.current = false;
  }

  async function handleReschedule({ scheduledFor, reason }: { scheduledFor: string; reason: string }) {
    if (!api.rescheduleVisit) throw new Error("reschedule unavailable");
    const updated = await api.rescheduleVisit(current.id, { operationId: createLocalId(), scheduledFor, reason });
    await store.set(updated);
    setCurrent((previous) => ({ ...previous, scheduledFor: updated.scheduledFor }));
    setMessage("Visita reagendada. O administrador já pode ver a nova data.");
  }

  function handleToggleStaff(id: string) {
    setSelectedStaffIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length >= LIMITS.listItems ? prev : [...prev, id],
    );
  }

  function handleAddPhoto(photo: VisitPhoto) {
    setPhotos((prev) => (prev.length >= LIMITS.listItems ? prev : [...prev, photo]));
  }

  function handleRemovePhoto(photoId: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  }

  function handleUpdateCaption(photoId: string, caption: string) {
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, caption } : p)),
    );
  }

  const coordinates = current.arrival?.location ?? liveLocation;
  const isInProgress = current.status === "in_progress";
  const isCompleted = current.status === "completed";
  const isAssigned = current.status === "assigned";

  const footer = (isAssigned && !pendingArrival) || isInProgress ? (
    <Button
      label={isAssigned ? "Registrar chegada" : "Marcar Saída"}
      icon={isAssigned ? "location-outline" : "log-out-outline"}
      variant={isAssigned ? "primary" : "danger"}
      loading={loading}
      onPress={isAssigned ? handleStart : handleFinish}
    />
  ) : undefined;

  const statusLabel = isCompleted ? "Atendimento Concluído" : isInProgress ? "Em andamento" : "Aguardando chegada";

  return (
    <Screen scroll keyboard footer={footer}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>{current.clientName}</Text>
        {current.clientAddress && <Text style={styles.address}>{current.clientAddress}</Text>}
        <View style={styles.badges}>
          <Badge label={statusLabel} variant={isCompleted ? "success" : isInProgress ? "accent" : "neutral"} />
          {(current.employeeIds?.length ?? 0) > 1 && <Badge label={`Equipe de ${current.employeeIds?.length}`} variant="accent" iconName="people-outline" />}
        </View>
      </View>

      {isAssigned && api.rescheduleVisit && (
        <Button label="Reagendar" accessibilityLabel="Reagendar visita" icon="calendar-outline" variant="secondary" onPress={() => setRescheduling(true)} />
      )}

      {(isInProgress || isCompleted) && (
        <VisitTimer
          arrivedAt={current.arrival?.arrivedAt}
          finishedAt={current.finishedAt}
          status={current.status}
        />
      )}

      {isAssigned ? (
        <LocationMap
          latitude={liveLocation.latitude}
          longitude={liveLocation.longitude}
          address={current.clientAddress}
          clientName={current.clientName}
          isLivePreview={true}
          onConfirmArrival={handleStart}
          confirmArrivalLoading={loading}
        />
      ) : (
        <LocationMap
          latitude={coordinates.latitude}
          longitude={coordinates.longitude}
          address={current.clientAddress}
          clientName={current.clientName}
          timestamp={current.arrival?.arrivedAt}
          departureLocation={current.departure?.location}
          departureTime={current.departure?.leftAt ?? current.finishedAt}
        />
      )}

      {pendingArrival && (
        <ArrivalJustification
          distanceMeters={pendingArrival.distanceMeters}
          accuracyMeters={pendingArrival.location?.accuracy}
          radiusMeters={current.clientLocation?.radiusMeters}
          loading={loading}
          onConfirm={(justification) => confirmArrival(pendingArrival, justification)}
          onCancel={() => setPendingArrival(undefined)}
        />
      )}

      {current.arrival?.outsideRadius && (
        <Banner
          tone="warning"
          message={`Chegada fora do raio${current.arrival.justification ? `: ${current.arrival.justification}` : ""}`}
        />
      )}

      <Section title="Sistemas para vistoria">
        <Card>
          {current.systems.map((system, index) => (
            <View
              key={system.id}
              style={[styles.systemRow, index === current.systems.length - 1 && styles.systemRowLast]}
            >
              <View style={[styles.systemDot, isCompleted && styles.systemDotCompleted]} />
              <Text style={styles.system}>{system.name}</Text>
            </View>
          ))}
        </Card>
      </Section>

      <StaffPicker
        employees={employees}
        selectedIds={selectedStaffIds}
        onToggle={handleToggleStaff}
        editable={!isCompleted}
      />

      <ServiceReportCard
        value={description}
        onChangeText={setDescription}
        editable={!isCompleted}
      />

      <PhotoEvidencePicker
        photos={photos}
        onAddPhoto={handleAddPhoto}
        onRemovePhoto={handleRemovePhoto}
        onUpdateCaption={handleUpdateCaption}
        editable={!isCompleted}
      />

      {message && <Banner tone="success" message={message} />}

      <RescheduleSheet
        visible={rescheduling}
        currentDate={current.scheduledFor}
        onClose={() => setRescheduling(false)}
        onConfirm={handleReschedule}
      />
    </Screen>
  );
}
