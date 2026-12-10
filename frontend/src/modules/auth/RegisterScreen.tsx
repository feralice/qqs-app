import { useState } from "react";
import { Pressable, Text } from "react-native";
import { useRouter } from "expo-router";

import { Button } from "../../shared/ui/components/Button";
import { TextField } from "../../shared/ui/components/TextField";
import { useAuth } from "./AuthContext";
import { styles } from "./LoginScreen.styles";
import { AuthLayout } from "./AuthLayout";
import { Banner } from "../../shared/ui/components/Feedback";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function registerErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("already registered")) {
    return "Esse e-mail já tem uma conta.";
  }
  if (message.includes("valid email")) {
    return "Digite um e-mail válido.";
  }
  if (message.includes("6 characters")) {
    return "A senha deve ter pelo menos 6 caracteres.";
  }
  return "Não consegui falar com o servidor. Verifique sua conexão.";
}

export function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    const nextNameError = name.trim() ? undefined : "Digite seu nome.";
    const nextEmailError = EMAIL_PATTERN.test(email.trim()) ? undefined : "Digite um e-mail válido.";
    const nextPasswordError = password.length >= 6 ? undefined : "A senha deve ter pelo menos 6 caracteres.";
    setNameError(nextNameError);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    return !nextNameError && !nextEmailError && !nextPasswordError;
  }

  async function handleSubmit() {
    setFormError(undefined);
    if (!validate()) return;

    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
    } catch (error) {
      console.error("[RegisterScreen] Erro de cadastro:", error);
      setFormError(registerErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Cadastro para técnicos de campo."
      footer={
        <>
          <Text style={styles.footerText}>Já tem acesso?</Text>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Já tenho conta</Text>
          </Pressable>
        </>
      }
    >
      {formError && <Banner tone="danger" message={formError} />}
      <TextField
        label="Nome"
        icon="person-outline"
        value={name}
        onChangeText={(value) => {
          setName(value);
          if (nameError) setNameError(undefined);
        }}
        placeholder="Seu nome completo"
        error={nameError}
      />
      <TextField
        label="E-mail"
        icon="mail-outline"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (emailError) setEmailError(undefined);
        }}
        placeholder="seuemail@empresa.com"
        error={emailError}
      />
      <TextField
        label="Senha"
        icon="lock-closed-outline"
        secureTextEntry
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (passwordError) setPasswordError(undefined);
        }}
        placeholder="Pelo menos 6 caracteres"
        error={passwordError}
      />
      <Button
        label="Criar conta"
        loading={loading}
        disabled={!name || !email || !password}
        onPress={handleSubmit}
      />
    </AuthLayout>
  );
}
