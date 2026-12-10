import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import { styles } from "./Collapsible.styles";

export function Collapsible({
  title,
  summary,
  initiallyOpen = false,
  children,
}: {
  title: string;
  summary?: string;
  initiallyOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={styles.header}
      >
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          {summary && <Text numberOfLines={1} style={styles.summary}>{summary}</Text>}
        </View>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={theme.size.icon} color={theme.colors.textMuted} />
      </Pressable>
      {open && <View style={styles.body}>{children}</View>}
    </View>
  );
}
