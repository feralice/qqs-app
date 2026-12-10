import React, { useState } from "react";
import { Text, View } from "react-native";
import type { ClientSummary } from "@qqs/contracts";

import { BottomSheet } from "../../shared/ui/components/BottomSheet";
import { Button } from "../../shared/ui/components/Button";
import { Banner } from "../../shared/ui/components/Feedback";
import { DateField } from "../../shared/ui/components/DateField";
import { TextField } from "../../shared/ui/components/TextField";
import { localDateString, localTimeString, toScheduledFor } from "../../shared/format/schedule";
import { ClientPicker } from "../clients/ClientPicker";
import { formSheetStyles as styles } from "../../shared/ui/formSheet.styles";

export type TechnicianVisitDraft = {
  client: ClientSummary;
  scheduledFor: string;
};

export type TechnicianCreateVisitModalProps = {
  visible: boolean;
  clients: ClientSummary[];
  onClose: () => void;
  onSave: (draft: TechnicianVisitDraft) => Promise<void> | void;
};

export function TechnicianCreateVisitModal({ visible, clients, onClose, onSave }: TechnicianCreateVisitModalProps) {
  const [client, setClient] = useState<ClientSummary>();
  const [date, setDate] = useState(localDateString);
  const [time, setTime] = useState(localTimeString);
  const [invalid, setInvalid] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save() {
    const scheduledFor = toScheduledFor(date, time);
    setInvalid(!scheduledFor);
    if (!client || !scheduledFor || saving) return;
    setSaving(true);
    try {
      await onSave({ client, scheduledFor });
      setClient(undefined);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      visible={visible}
      title="Adicionar visita"
      onClose={onClose}
      footer={
        <>
          <Button label="Salvar visita" accessibilityLabel="Salvar visita do técnico" icon="checkmark" loading={saving}
            disabled={!client} onPress={save} />
          <Button label="Cancelar" accessibilityLabel="Cancelar criação da visita" variant="ghost" onPress={onClose} />
        </>
      }
    >
      <View style={styles.block}>
        <Text style={styles.label}>1. Empresa</Text>
        {clients.length === 0 ? (
          <Banner tone="warning" message="Nenhuma empresa disponível. Conecte-se à internet uma vez para baixar a lista de empresas." />
        ) : (
          <ClientPicker clients={clients} selectedId={client?.id} onSelect={setClient} />
        )}
      </View>
      <View style={styles.block}>
        <Text style={styles.label}>2. Data e horário</Text>
        <View style={styles.row}>
          <View style={styles.halfCol}>
            <DateField label="Data" buttonLabel="Data da visita" value={date} onChange={setDate} />
          </View>
          <View style={styles.halfCol}>
            <TextField label="Horário" accessibilityLabel="Horário da visita" hint="HH:MM" value={time}
              onChangeText={setTime} placeholder="09:00" keyboardType="numbers-and-punctuation" />
          </View>
        </View>
      </View>
      {invalid && <Banner tone="danger" message="Data ou horário inválidos." />}
    </BottomSheet>
  );
}
