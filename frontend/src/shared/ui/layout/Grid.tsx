import { Children, type ReactNode } from "react";
import { View } from "react-native";

import { theme } from "../theme";
import { useLayout } from "./layout";
import { styles } from "./Grid.styles";

export function Grid({
  children,
  columns = 2,
  gap = theme.spacing.md,
}: {
  children: ReactNode;
  columns?: number;
  gap?: number;
}) {
  const { size } = useLayout();
  const count = size === "compact" ? 1 : columns;
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let index = 0; index < items.length; index += count) rows.push(items.slice(index, index + count));

  return (
    <View testID="grid" accessibilityHint={`${count} colunas`} style={[styles.grid, { gap }]}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={[styles.row, { gap }]}>
          {row.map((item, index) => (
            <View key={index} style={styles.cell}>{item}</View>
          ))}
          {Array.from({ length: count - row.length }, (_, index) => (
            <View key={`empty-${index}`} style={styles.cell} />
          ))}
        </View>
      ))}
    </View>
  );
}
