import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { EmployeeSummary } from "@qqs/contracts";

import { Avatar } from "../../shared/ui/components/Avatar";
import { Badge } from "../../shared/ui/components/Badge";
import { theme } from "../../shared/ui/theme";
import { styles } from "./TechnicianPicker.styles";

// `selectedIds` mantém a ordem de escolha: o primeiro é o técnico responsável.
export function TechnicianPicker({
  employees,
  selectedIds,
  onToggle,
}: {
  employees: EmployeeSummary[];
  selectedIds: string[];
  onToggle: (employeeId: string) => void;
}) {
  return (
    <View style={styles.list}>
      {employees.map((employee) => {
        const position = selectedIds.indexOf(employee.id);
        const selected = position >= 0;
        return (
          <Pressable
            key={employee.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`Selecionar técnico ${employee.name}`}
            onPress={() => onToggle(employee.id)}
            style={[styles.item, selected && styles.itemSelected]}
          >
            <Avatar name={employee.name} size={36} />
            <View style={styles.info}>
              <Text numberOfLines={1} style={styles.name}>{employee.name}</Text>
              {position === 0 && <Badge label="Responsável" variant="accent" />}
            </View>
            <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
              {selected && <Ionicons name="checkmark" size={14} color={theme.colors.white} />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
