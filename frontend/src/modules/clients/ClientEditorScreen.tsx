import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import type { ClientSummary, CreateClientRequest } from "@qqs/contracts";

import { Button } from "../../shared/ui/components/Button";
import { EmptyState } from "../../shared/ui/components/Feedback";
import { ScreenHeader } from "../../shared/ui/components/ScreenHeader";
import { Screen } from "../../shared/ui/layout/Screen";
import { ApiError } from "../../shared/http/api-error";
import type { ClientApi } from "./client-api";
import { ClientForm } from "./ClientForm";
import { styles } from "./ClientsScreen.styles";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) return "CNPJ já cadastrado em outra empresa.";
  if (error instanceof ApiError && error.status === 400) return "Dados inválidos. Confira os campos.";
  return "Não foi possível salvar. Verifique a conexão.";
}

export function ClientEditorScreen({
  api,
  clientId,
  focusStock = false,
  onDone,
  onBack,
}: {
  api: ClientApi;
  clientId?: string;
  focusStock?: boolean;
  onDone: () => void;
  onBack?: () => void;
}) {
  const [client, setClient] = useState<ClientSummary>();
  const [loading, setLoading] = useState(Boolean(clientId));
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string>();

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    api.listClients({ includeInactive: true }).then(
      (list) => {
        if (!active) return;
        const found = list.find((item) => item.id === clientId);
        setClient(found);
        setMissing(!found);
        setLoading(false);
      },
      () => {
        if (!active) return;
        setMissing(true);
        setLoading(false);
      },
    );
    return () => { active = false; };
  }, [api, clientId]);

  async function save(request: CreateClientRequest) {
    setSaving(true);
    setFormError(undefined);
    try {
      if (client) {
        const { systems: _systems, ...details } = request;
        await api.updateClient(client.id, details);
      } else {
        await api.createClient(request);
      }
      onDone();
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(target: ClientSummary) {
    setSaving(true);
    setFormError(undefined);
    try {
      await api.updateClient(target.id, { active: !target.active });
      onDone();
    } catch {
      setFormError("Não foi possível alterar a situação da empresa.");
    } finally {
      setSaving(false);
    }
  }

  if (clientId && (loading || missing)) {
    return (
      <Screen scroll>
        <ScreenHeader title="Editar empresa" onBack={onBack} />
        {loading ? <Text style={styles.loading}>Carregando empresa...</Text> : (
          <EmptyState icon="alert-circle-outline" title="Empresa não encontrada" description="Volte para a lista e tente de novo." />
        )}
      </Screen>
    );
  }

  return (
    <ClientForm
      key={client?.id ?? "new"}
      client={client}
      focusStock={focusStock}
      submitting={saving}
      error={formError}
      onSubmit={save}
      header={<ScreenHeader title={client ? "Editar empresa" : "Nova empresa"} onBack={onBack} />}
      secondaryActions={client ? (
        <Button
          label={client.active ? "Inativar empresa" : "Reativar empresa"}
          variant={client.active ? "danger" : "secondary"}
          icon={client.active ? "pause-circle-outline" : "play-circle-outline"}
          disabled={saving}
          onPress={() => void toggleActive(client)}
        />
      ) : undefined}
    />
  );
}
