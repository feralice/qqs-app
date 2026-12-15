import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LIMITS, type EmployeeSummary } from "@qqs/contracts";

import { ApiError } from "../../shared/http/api-error";
import { Avatar } from "../../shared/ui/components/Avatar";
import { BottomSheet } from "../../shared/ui/components/BottomSheet";
import { Button } from "../../shared/ui/components/Button";
import { Card } from "../../shared/ui/components/Card";
import { Banner, EmptyState } from "../../shared/ui/components/Feedback";
import { ScreenHeader } from "../../shared/ui/components/ScreenHeader";
import { SearchField } from "../../shared/ui/components/SearchField";
import { TextField } from "../../shared/ui/components/TextField";
import { Screen } from "../../shared/ui/layout/Screen";
import { theme } from "../../shared/ui/theme";
import type { createEmployeeApi } from "./employee-api";
import { styles } from "./EmployeesScreen.styles";

type Api = ReturnType<typeof createEmployeeApi>;
type Editor = { id?: string; name: string; email: string; password: string };

const sortByName = (items: EmployeeSummary[]) => [...items].sort((left, right) => left.name.localeCompare(right.name, "pt-BR"));

export function EmployeesScreen({ api, onBack }: { api: Api; onBack?: () => void }) {
  const [employees, setEmployees] = useState<EmployeeSummary[]>();
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<EmployeeSummary>();
  const [editor, setEditor] = useState<Editor>();
  const [confirm, setConfirm] = useState<EmployeeSummary>();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let current = true;
    void api.list().then(
      (items) => { if (current) { setEmployees(sortByName(items)); setLoadFailed(false); } },
      () => { if (current) setLoadFailed(true); },
    );
    return () => { current = false; };
  }, [api, reload]);

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    return (employees ?? []).filter((employee) => !text || employee.name.toLowerCase().includes(text) || employee.email.toLowerCase().includes(text));
  }, [employees, query]);

  function openEditor(next: Editor) {
    setFailure(undefined);
    setOptions(undefined);
    setEditor(next);
  }

  async function save() {
    if (!editor || pending) return;
    setFailure(undefined);
    const { id, password } = editor;
    const profile = { name: editor.name.trim(), email: editor.email.trim() };
    if (!profile.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) || (!id && password.length < 8)) {
      setFailure("Informe nome, e-mail válido e, para uma nova conta, senha com pelo menos 8 caracteres.");
      return;
    }
    if (!id && new TextEncoder().encode(password).length > 72) {
      setFailure("A senha pode ter no máximo 72 bytes (cerca de 72 caracteres sem acentos).");
      return;
    }
    setPending(true);
    try {
      const employee = id ? await api.update(id, profile) : await api.create({ ...profile, password });
      setEmployees((items) => sortByName([...(items ?? []).filter((item) => item.id !== employee.id), employee]));
      setEditor(undefined);
    } catch (error) {
      setFailure(error instanceof ApiError && error.status === 409 ? "Este e-mail já tem uma conta." : "Não foi possível salvar o técnico.");
    } finally {
      setPending(false);
    }
  }

  async function deactivate() {
    if (!confirm || pending) return;
    setFailure(undefined);
    setPending(true);
    try {
      await api.deactivate(confirm.id);
      setEmployees((items) => items?.filter(({ id }) => id !== confirm.id));
      setConfirm(undefined);
    } catch {
      setFailure("Não foi possível desativar esse técnico. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Screen scroll>
        <ScreenHeader title="Equipe" subtitle="Contas dos técnicos que atendem às empresas." onBack={onBack}
          action={employees ? { label: "Adicionar técnico", icon: "person-add-outline", onPress: () => openEditor({ name: "", email: "", password: "" }) } : undefined} />
        {employees && employees.length > 0 && <SearchField label="Buscar técnico" placeholder="Buscar por nome ou e-mail" value={query} onChangeText={setQuery} />}

        {loadFailed && !employees && (
          <Banner tone="danger" message="Não foi possível carregar os técnicos." actionLabel="Tentar novamente" onAction={() => setReload((value) => value + 1)} />
        )}
        {!employees && !loadFailed && <Text style={styles.loading}>Carregando técnicos...</Text>}
        {employees?.length === 0 && <EmptyState icon="people-outline" title="Nenhum técnico ativo" description="Toque em Adicionar técnico para criar a primeira conta." />}
        {employees && employees.length > 0 && visible.length === 0 && <EmptyState icon="search-outline" title="Nenhum técnico encontrado" description="Tente outro nome ou e-mail." />}

        {visible.map((employee) => (
          <Card key={employee.id} onPress={() => { setFailure(undefined); setOptions(employee); }} accessibilityLabel={`Opções de ${employee.name}`}>
            <View style={styles.row}>
              <Avatar name={employee.name} size={44} />
              <View style={styles.info}>
                <Text numberOfLines={1} style={styles.name}>{employee.name}</Text>
                <Text numberOfLines={1} style={styles.email}>{employee.email}</Text>
              </View>
              <Ionicons name="ellipsis-horizontal" size={theme.size.icon} color={theme.colors.textSubtle} />
            </View>
          </Card>
        ))}
      </Screen>

      <BottomSheet visible={Boolean(options)} title={options?.name ?? ""} onClose={() => setOptions(undefined)}>
        {options && (
          <View style={styles.sheetActions}>
            <Text style={styles.email}>{options.email}</Text>
            <Button label="Editar" accessibilityLabel={`Editar ${options.name}`} icon="create-outline" variant="secondary"
              onPress={() => openEditor({ ...options, password: "" })} />
            <Button label="Desativar" accessibilityLabel={`Desativar ${options.name}`} icon="person-remove-outline" variant="danger"
              onPress={() => { setConfirm(options); setOptions(undefined); }} />
          </View>
        )}
      </BottomSheet>

      <BottomSheet visible={Boolean(editor)} title={editor?.id ? "Editar técnico" : "Novo técnico"}
        onClose={() => { setEditor(undefined); setFailure(undefined); }}
        footer={
          <>
            <Button label="Salvar técnico" loading={pending} onPress={save} />
            <Button label="Cancelar" variant="ghost" disabled={pending} onPress={() => { setEditor(undefined); setFailure(undefined); }} />
          </>
        }>
        {editor && (
          <>
            <TextField label="Nome" icon="person-outline" maxLength={LIMITS.name} value={editor.name} editable={!pending} onChangeText={(name) => setEditor({ ...editor, name })} />
            <TextField label="E-mail" icon="mail-outline" maxLength={LIMITS.email} value={editor.email} editable={!pending} autoCapitalize="none" keyboardType="email-address"
              onChangeText={(email) => setEditor({ ...editor, email })} />
            {!editor.id && (
              <TextField label="Senha inicial" icon="lock-closed-outline" hint="Mínimo de 8 caracteres" maxLength={LIMITS.password.max} value={editor.password} editable={!pending} secureTextEntry
                onChangeText={(password) => setEditor({ ...editor, password })} />
            )}
            {failure && <Banner tone="danger" message={failure} />}
          </>
        )}
      </BottomSheet>

      <BottomSheet visible={Boolean(confirm)} title={`Desativar ${confirm?.name ?? ""}?`}
        onClose={() => { setConfirm(undefined); setFailure(undefined); }}
        footer={
          <>
            <Button label="Confirmar desativação" variant="danger" loading={pending} onPress={deactivate} />
            <Button label="Cancelar" variant="ghost" disabled={pending} onPress={() => { setConfirm(undefined); setFailure(undefined); }} />
          </>
        }>
        <Text style={styles.email}>O técnico perderá acesso ao app. As visitas já registradas ficam no histórico.</Text>
        {failure && <Banner tone="danger" message={failure} />}
      </BottomSheet>
    </>
  );
}
