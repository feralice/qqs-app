import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import type { ClientSummary, EmployeeSummary } from "@qqs/contracts";

import { Button } from "../../shared/ui/components/Button";
import { Banner } from "../../shared/ui/components/Feedback";
import { BottomSheet } from "../../shared/ui/components/BottomSheet";
import { DateField } from "../../shared/ui/components/DateField";
import { TextField } from "../../shared/ui/components/TextField";
import { ClientPicker } from "../clients/ClientPicker";
import { TechnicianPicker } from "./TechnicianPicker";
import { localDateString, toScheduledFor } from "../../shared/format/schedule";
import { formSheetStyles as styles } from "../../shared/ui/formSheet.styles";

export { toScheduledFor };

export type AdminScheduleDraft = {
  client: ClientSummary;
  // Equipe escolhida; o primeiro é o técnico responsável.
  employeeIds: string[];
  scheduledFor: string;
};

export type AdminScheduleModalProps = {
  visible: boolean;
  onClose: () => void;
  onSave: (data: AdminScheduleDraft) => Promise<void> | void;
  employees: EmployeeSummary[];
  clients: ClientSummary[];
  loading?: boolean;
};

export function AdminScheduleModal({
  visible,
  onClose,
  onSave,
  employees,
  clients,
  loading = false,
}: AdminScheduleModalProps) {
  const [client, setClient] = useState<ClientSummary>();
  const [dateError, setDateError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [date, setDate] = useState(localDateString);
  const [time, setTime] = useState("09:00");

  // Técnico desativado ou removido da lista sai da seleção.
  useEffect(() => {
    setSelectedIds((current) => {
      const valid = current.filter((id) => employees.some((employee) => employee.id === id));
      return valid.length === current.length ? current : valid;
    });
  }, [employees]);

  function toggle(employeeId: string) {
    setSelectedIds((current) => (current.includes(employeeId) ? current.filter((id) => id !== employeeId) : [...current, employeeId]));
  }

  async function handleSubmit() {
    const scheduledFor = toScheduledFor(date, time);
    setDateError(!scheduledFor);
    if (!client || !scheduledFor || selectedIds.length === 0) return;
    setSaveError(false);
    try {
      await onSave({ client, employeeIds: selectedIds, scheduledFor });
      setClient(undefined);
      setSelectedIds([]);
      onClose();
    } catch {
      setSaveError(true);
    }
  }

  const canSave = Boolean(client) && selectedIds.length > 0 && !loading;

  return (
    <BottomSheet
      visible={visible}
      title="Agendar visita"
      onClose={onClose}
      footer={
        <>
          <Button label="Confirmar agendamento" accessibilityLabel="Salvar agendamento" icon="checkmark" loading={loading}
            disabled={!canSave} onPress={handleSubmit} />
          <Button label="Cancelar" accessibilityLabel="Cancelar agendamento" variant="ghost" disabled={loading} onPress={onClose} />
        </>
      }
    >
      <View style={styles.block}>
        <Text style={styles.label}>1. Empresa</Text>
        {clients.length === 0 ? (
          <Banner tone="warning" message="Cadastre uma empresa antes de agendar." />
        ) : (
          <ClientPicker clients={clients} selectedId={client?.id} onSelect={setClient} />
        )}
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>2. Técnicos</Text>
        <Text style={styles.help}>Escolha quem vai atender. O primeiro escolhido fica como responsável.</Text>
        {employees.length === 0 ? (
          <Banner tone="warning" message="Cadastre um técnico ativo para agendar." />
        ) : (
          <TechnicianPicker employees={employees} selectedIds={selectedIds} onToggle={toggle} />
        )}
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>3. Data e horário</Text>
        <View style={styles.row}>
          <View style={styles.halfCol}>
            <DateField label="Data" buttonLabel="Data do agendamento" value={date} onChange={setDate} />
          </View>
          <View style={styles.halfCol}>
            <TextField label="Horário" accessibilityLabel="Horário do agendamento" hint="HH:MM" value={time}
              onChangeText={setTime} placeholder="09:00" keyboardType="numbers-and-punctuation" />
          </View>
        </View>
      </View>

      {dateError && <Banner tone="danger" message="Data ou horário inválidos." />}
      {saveError && <Banner tone="danger" message="Não foi possível agendar. Verifique a conexão e tente novamente." />}
    </BottomSheet>
  );
}
