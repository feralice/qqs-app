import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { theme } from "../theme";
import { styles } from "./DateField.styles";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

const pad = (value: number) => String(value).padStart(2, "0");
const toIso = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;

function parse(value: string): { year: number; month: number; day: number } | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) } : undefined;
}

export function formatDisplayDate(value: string): string {
  const parts = parse(value);
  return parts ? `${pad(parts.day)}/${pad(parts.month + 1)}/${parts.year}` : "Escolher data";
}

// Calendário próprio e em JS puro: funciona igual no celular e na web, sem módulo nativo.
export function DateField({
  label,
  buttonLabel,
  value,
  onChange,
}: {
  label: string;
  buttonLabel: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const selected = parse(value);
  const today = new Date();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => ({ year: selected?.year ?? today.getFullYear(), month: selected?.month ?? today.getMonth() }));

  const firstWeekday = new Date(view.year, view.month, 1).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells: (number | undefined)[] = [
    ...Array.from({ length: firstWeekday }, () => undefined),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  // Semanas completas de 7 células, para a última linha manter as colunas alinhadas.
  const weeks: (number | undefined)[][] = [];
  for (let start = 0; start < cells.length; start += 7) {
    const week = cells.slice(start, start + 7);
    while (week.length < 7) week.push(undefined);
    weeks.push(week);
  }

  function shift(delta: number) {
    const next = new Date(view.year, view.month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={[styles.field, open && styles.fieldOpen]}
      >
        <Ionicons name="calendar-outline" size={theme.size.icon} color={theme.colors.primary} />
        <Text style={styles.value}>{formatDisplayDate(value)}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={theme.size.iconSm} color={theme.colors.textSubtle} />
      </Pressable>

      {open && (
        <View style={styles.calendar}>
          <View style={styles.monthRow}>
            <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" onPress={() => shift(-1)} style={styles.nav}>
              <Ionicons name="chevron-back" size={theme.size.icon} color={theme.colors.text} />
            </Pressable>
            <Text style={styles.month}>{`${MONTHS[view.month]} ${view.year}`}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Próximo mês" onPress={() => shift(1)} style={styles.nav}>
              <Ionicons name="chevron-forward" size={theme.size.icon} color={theme.colors.text} />
            </Pressable>
          </View>
          <View style={styles.week}>
            {WEEKDAYS.map((weekday, index) => <Text key={index} style={styles.weekday}>{weekday}</Text>)}
          </View>
          {weeks.map((week, weekIndex) => (
            <View key={weekIndex} style={styles.week}>
              {week.map((day, index) => {
                if (!day) return <View key={`empty-${index}`} style={styles.cell} />;
                const iso = toIso(view.year, view.month, day);
                const isSelected = iso === value;
                const isToday = iso === toIso(today.getFullYear(), today.getMonth(), today.getDate());
                return (
                  <Pressable
                    key={iso}
                    accessibilityRole="button"
                    accessibilityLabel={`Escolher dia ${day}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => { onChange(iso); setOpen(false); }}
                    style={styles.cell}
                  >
                    <View style={[styles.day, isToday && !isSelected && styles.dayToday, isSelected && styles.daySelected]}>
                      <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>{day}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
