import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ClientSummary } from "@qqs/contracts";

import { SearchField } from "../../shared/ui/components/SearchField";
import { theme } from "../../shared/ui/theme";
import { styles } from "./ClientPicker.styles";

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const MAX_VISIBLE = 6;

export function matchesClient(client: ClientSummary, query: string): boolean {
  const text = normalize(query.trim());
  if (!text) return true;
  const digits = query.replace(/\D/g, "");
  return normalize(client.name).includes(text) || (digits.length > 0 && client.cnpj.includes(digits));
}

export function ClientPicker({
  clients,
  selectedId,
  onSelect,
}: {
  clients: ClientSummary[];
  selectedId?: string;
  onSelect: (client: ClientSummary) => void;
}) {
  const [query, setQuery] = useState("");
  const matching = useMemo(() => clients.filter((client) => matchesClient(client, query)), [clients, query]);
  const visible = matching.slice(0, MAX_VISIBLE);

  return (
    <View style={styles.container}>
      <SearchField label="Buscar empresa" placeholder="Buscar por nome ou CNPJ" value={query} onChangeText={setQuery} />
      {visible.map((client) => {
        const selected = client.id === selectedId;
        return (
          <Pressable
            key={client.id}
            accessibilityRole="button"
            accessibilityLabel={`Escolher ${client.name}`}
            accessibilityState={{ selected }}
            onPress={() => onSelect(client)}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <View style={styles.optionText}>
              <Text numberOfLines={1} style={styles.name}>{client.name}</Text>
              <Text numberOfLines={1} style={styles.address}>{client.address}</Text>
            </View>
            {selected && <Ionicons name="checkmark-circle" size={theme.size.icon} color={theme.colors.primary} />}
          </Pressable>
        );
      })}
      {matching.length > MAX_VISIBLE && (
        <Text style={styles.hint}>{`Mostrando ${MAX_VISIBLE} de ${matching.length}. Digite para refinar.`}</Text>
      )}
      {matching.length === 0 && clients.length > 0 && <Text style={styles.hint}>Nenhuma empresa encontrada para essa busca.</Text>}
    </View>
  );
}
