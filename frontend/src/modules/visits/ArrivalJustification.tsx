import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { LIMITS } from "@qqs/contracts";

import { theme } from "../../shared/ui/theme";
import { describeArrivalIssue } from "./arrival";

export function ArrivalJustification({
  distanceMeters,
  accuracyMeters,
  radiusMeters,
  loading = false,
  onConfirm,
  onCancel,
}: {
  distanceMeters?: number;
  accuracyMeters?: number;
  radiusMeters?: number;
  loading?: boolean;
  onConfirm: (justification: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  const canConfirm = text.trim().length > 0 && !loading;

  return (
    <View
      style={{
        backgroundColor: theme.colors.white,
        borderColor: theme.colors.primary,
        borderRadius: theme.radius.md,
        borderWidth: 2,
        gap: theme.spacing.sm,
        marginVertical: theme.spacing.lg,
        padding: theme.spacing.lg,
      }}
    >
      <Text style={{ color: theme.colors.text, fontSize: theme.font.lg, fontWeight: "700" }}>
        {describeArrivalIssue({ distanceMeters, accuracyMeters }, radiusMeters)}
      </Text>
      <Text style={{ color: theme.colors.text }}>
        Explique o motivo para registrar a chegada. A visita ficará marcada para conferência do gestor.
      </Text>
      <TextInput
        accessibilityLabel="Justificativa da chegada"
        placeholder="Justificativa"
        maxLength={LIMITS.longText}
        multiline
        value={text}
        onChangeText={setText}
        style={{
          borderColor: theme.colors.primarySoft,
          borderRadius: theme.radius.md,
          borderWidth: 1,
          color: theme.colors.text,
          minHeight: 72,
          padding: theme.spacing.md,
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Confirmar chegada com justificativa"
        disabled={!canConfirm}
        onPress={() => onConfirm(text.trim())}
        style={{
          backgroundColor: canConfirm ? theme.colors.primary : theme.colors.primarySoft,
          borderRadius: theme.radius.md,
          padding: theme.spacing.md,
        }}
      >
        <Text style={{ color: theme.colors.white, fontWeight: "700", textAlign: "center" }}>Confirmar chegada</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Cancelar justificativa" onPress={onCancel}>
        <Text style={{ color: theme.colors.text, textAlign: "center" }}>Cancelar</Text>
      </Pressable>
    </View>
  );
}
