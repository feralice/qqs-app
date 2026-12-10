import { Pressable, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import { styles } from "./SearchField.styles";

export function SearchField({
  value,
  onChangeText,
  placeholder = "Buscar",
  label = "Buscar",
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  label?: string;
}) {
  return (
    <View style={styles.field}>
      <Ionicons name="search-outline" size={theme.size.icon} color={theme.colors.textSubtle} />
      <TextInput
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textSubtle}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        returnKeyType="search"
        style={styles.input}
      />
      {value.length > 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" hitSlop={8} onPress={() => onChangeText("")}>
          <Ionicons name="close-circle" size={theme.size.icon} color={theme.colors.textSubtle} />
        </Pressable>
      )}
    </View>
  );
}
