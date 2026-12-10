import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { localDateString, localTimeString, toScheduledFor } from "../../shared/format/schedule";
import { BottomSheet } from "../../shared/ui/components/BottomSheet";
import { Button } from "../../shared/ui/components/Button";
import { DateField } from "../../shared/ui/components/DateField";
import { Banner } from "../../shared/ui/components/Feedback";
import { TextField } from "../../shared/ui/components/TextField";
import { formSheetStyles } from "../../shared/ui/formSheet.styles";
import { styles as chipStyles } from "./RescheduleSheet.styles";

const styles = { ...formSheetStyles, ...chipStyles };

export const RESCHEDULE_REASONS = ["Cliente pediu para remarcar", "Cliente em reunião", "Não consegui ir", "Imprevisto da equipe"];

export type RescheduleSheetProps = {
  visible: boolean;
  currentDate?: string;
  onClose: () => void;
  onConfirm: (input: { scheduledFor: string; reason: string }) => Promise<void> | void;
};

// Pensado para quem usa pouco o celular: motivos prontos para tocar, um campo de data com calendário e mensagens claras.
export function RescheduleSheet({ visible, currentDate, onClose, onConfirm }: RescheduleSheetProps) {
  const base = currentDate ? new Date(currentDate) : new Date();
  const [date, setDate] = useState(() => localDateString(base));
  const [time, setTime] = useState(() => localTimeString(base));
  const [reason, setReason] = useState("");
  const [invalidTime, setInvalidTime] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  async function confirm() {
    const scheduledFor = toScheduledFor(date, time);
    setInvalidTime(!scheduledFor);
    if (!scheduledFor || !reason.trim() || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await onConfirm({ scheduledFor, reason: reason.trim() });
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      visible={visible}
      title="Reagendar visita"
      onClose={onClose}
      footer={
        <>
          <Button label="Confirmar novo horário" icon="checkmark" loading={saving} disabled={!reason.trim()} onPress={confirm} />
          <Button label="Voltar" accessibilityLabel="Cancelar reagendamento" variant="ghost" disabled={saving} onPress={onClose} />
        </>
      }
    >
      <View style={styles.block}>
        <Text style={styles.label}>1. Por que vai remarcar?</Text>
        <View style={styles.chips}>
          {RESCHEDULE_REASONS.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={`Motivo: ${option}`}
              accessibilityState={{ selected: reason === option }}
              onPress={() => setReason(option)}
              style={[styles.chip, reason === option && styles.chipSelected]}
            >
              <Text style={[styles.chipText, reason === option && styles.chipTextSelected]}>{option}</Text>
            </Pressable>
          ))}
        </View>
        <TextField label="Ou escreva o motivo" value={reason} onChangeText={setReason} placeholder="Ex.: cliente sem acesso hoje" />
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>2. Nova data e horário</Text>
        <DateField label="Data" buttonLabel="Nova data" value={date} onChange={setDate} />
        <TextField label="Horário" accessibilityLabel="Novo horário" hint="HH:MM" value={time} onChangeText={setTime}
          placeholder="09:00" keyboardType="numbers-and-punctuation" />
      </View>

      {invalidTime && <Banner tone="danger" message="Horário inválido. Use o formato HH:MM, por exemplo 14:30." />}
      {failed && <Banner tone="danger" message="Não foi possível reagendar. Verifique a conexão e tente de novo." />}
    </BottomSheet>
  );
}
