import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Image, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ClientSummary } from "@qqs/contracts";

import { Avatar } from "../../shared/ui/components/Avatar";
import { Badge } from "../../shared/ui/components/Badge";
import { Button } from "../../shared/ui/components/Button";
import { Card } from "../../shared/ui/components/Card";
import { Banner, EmptyState } from "../../shared/ui/components/Feedback";
import { ScreenHeader } from "../../shared/ui/components/ScreenHeader";
import { SearchField } from "../../shared/ui/components/SearchField";
import { SegmentedControl } from "../../shared/ui/components/SegmentedControl";
import { Screen } from "../../shared/ui/layout/Screen";
import { onlyDigits } from "../../shared/format/masks";
import { theme } from "../../shared/ui/theme";
import type { ClientApi } from "./client-api";
import { styles } from "./ClientsScreen.styles";

type StatusFilter = "active" | "inactive" | "all";
const STOCK_PREVIEW = 3;

export function formatLiters(liters: number): string {
  return `${liters.toLocaleString("pt-BR", { maximumFractionDigits: 12 })} L`;
}

function matches(client: ClientSummary, query: string): boolean {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  const digits = onlyDigits(text);
  return client.name.toLowerCase().includes(text) || (digits.length > 0 && client.cnpj.includes(digits));
}

export function ClientsScreen({
  api,
  onOpenClient,
  onNewClient,
  reloadKey = 0,
}: {
  api: ClientApi;
  onOpenClient?: (clientId: string, section?: "stock") => void;
  onNewClient?: () => void;
  reloadKey?: number;
}) {
  const [clients, setClients] = useState<ClientSummary[]>();
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState<StatusFilter>("active");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await api.listClients({ includeInactive: true });
      setClients([...list].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const visible = useMemo(
    () => (clients ?? []).filter((client) => (filter === "all" || client.active === (filter === "active")) && matches(client, query)),
    [clients, filter, query],
  );

  return (
    <Screen scroll>
      <ScreenHeader title="Empresas" subtitle="Cadastro, local de check-in e estoque de cada empresa."
        action={onNewClient ? { label: "Nova empresa", icon: "add", onPress: onNewClient } : undefined} />
      <SearchField label="Buscar empresa" placeholder="Buscar por nome ou CNPJ" value={query} onChangeText={setQuery} />
      <SegmentedControl accessibilityLabel="Filtrar por situação" value={filter} onChange={setFilter}
        options={[{ value: "active", label: "Ativas" }, { value: "inactive", label: "Inativas" }, { value: "all", label: "Todas" }]} />

      {loadError && <Banner tone="danger" message="Não foi possível carregar as empresas. Verifique a conexão." actionLabel="Tentar novamente" onAction={load} />}
      {!clients && !loadError && <Text style={styles.loading}>Carregando empresas...</Text>}
      {clients && visible.length === 0 && (
        <EmptyState icon="business-outline"
          title={clients.length === 0 ? "Nenhuma empresa cadastrada" : "Nenhuma empresa encontrada"}
          description={clients.length === 0 ? "Toque em Nova empresa para cadastrar a primeira." : "Tente outra busca ou outro filtro."} />
      )}

      {visible.map((client) => {
        const products = client.products ?? [];
        return (
          <Card key={client.id}>
            <View style={styles.header}>
              {client.photo ? (
                <Image source={{ uri: client.photo }} accessibilityLabel={`Foto de ${client.name}`} style={styles.photo} />
              ) : (
                <Avatar name={client.name} size={48} />
              )}
              <View style={styles.headerText}>
                <Text numberOfLines={2} style={styles.name}>{client.name}</Text>
                <View style={styles.addressRow}>
                  <Ionicons name="location-outline" size={theme.size.iconSm} color={theme.colors.textSubtle} />
                  <Text numberOfLines={1} style={styles.address}>{client.address}</Text>
                </View>
              </View>
              <Badge label={client.active ? "Ativa" : "Inativa"} variant={client.active ? "success" : "neutral"} />
            </View>

            <View style={styles.stock}>
              <View style={styles.stockHeader}>
                <Ionicons name="water-outline" size={theme.size.icon} color={theme.colors.accent} />
                <Text style={styles.stockTitle}>Estoque</Text>
                <Text style={styles.systems}>{`${client.systems.length} ${client.systems.length === 1 ? "sistema" : "sistemas"}`}</Text>
              </View>
              {products.length === 0 ? (
                <Text style={styles.stockEmpty}>Sem estoque cadastrado</Text>
              ) : (
                <>
                  {products.slice(0, STOCK_PREVIEW).map((product) => (
                    <View key={product.name} style={styles.stockRow}>
                      <Text numberOfLines={1} style={styles.productName}>{product.name}</Text>
                      <Text style={styles.productLiters}>{formatLiters(product.liters)}</Text>
                    </View>
                  ))}
                  {products.length > STOCK_PREVIEW && (
                    <Text style={styles.stockMore}>{`+${products.length - STOCK_PREVIEW} ${products.length - STOCK_PREVIEW === 1 ? "produto" : "produtos"}`}</Text>
                  )}
                </>
              )}
            </View>

            {onOpenClient && (
              <View style={styles.actions}>
                <View style={styles.action}>
                  <Button label="Editar estoque" accessibilityLabel={`Editar estoque de ${client.name}`} icon="water-outline" variant="secondary" compact
                    onPress={() => onOpenClient(client.id, "stock")} />
                </View>
                <View style={styles.action}>
                  <Button label="Editar empresa" accessibilityLabel={`Editar ${client.name}`} icon="create-outline" variant="secondary" compact
                    onPress={() => onOpenClient(client.id)} />
                </View>
              </View>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
