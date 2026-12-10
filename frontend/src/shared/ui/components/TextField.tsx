import { useState } from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import { PLACEHOLDER_COLOR, styles } from "./TextField.styles";
import type { IconName } from "./Button";

export type TextFieldProps = {
  label: string;
  error?: string;
  hint?: string;
  icon?: IconName;
  mask?: (text: string) => string;
  optional?: boolean;
} & TextInputProps;

export function TextField({
  label, error, hint, icon, mask, optional, secureTextEntry, onFocus, onBlur, onChangeText, editable, ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isPasswordField = Boolean(secureTextEntry);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        {optional && <Text style={styles.optional}> (opcional)</Text>}
      </Text>
      <View
        style={[
          styles.inputRow,
          focused && styles.inputFocused,
          Boolean(error) && styles.inputError,
          editable === false && styles.inputDisabled,
        ]}
      >
        {icon && <Ionicons name={icon} size={theme.size.icon} color={theme.colors.textSubtle} style={styles.icon} />}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={PLACEHOLDER_COLOR}
          secureTextEntry={isPasswordField && !revealed}
          editable={editable}
          style={styles.input}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          onChangeText={(text) => onChangeText?.(mask ? mask(text) : text)}
          {...inputProps}
        />
        {isPasswordField && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Ocultar senha" : "Mostrar senha"}
            hitSlop={8}
            onPress={() => setRevealed((current) => !current)}
            style={styles.toggle}
          >
            <Ionicons name={revealed ? "eye-off-outline" : "eye-outline"} size={theme.size.icon} color={theme.colors.textMuted} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}
