import { useState } from "react";
import { LIMITS } from "@qqs/contracts";

import { Button } from "../../shared/ui/components/Button";
import { TextField } from "../../shared/ui/components/TextField";
import { useAuth } from "./AuthContext";
import { AuthLayout } from "./AuthLayout";
import { Banner } from "../../shared/ui/components/Feedback";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loginErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("credentials")) {
    return "E-mail ou senha inválidos.";
  }
  if (message.includes("too many")) {
    return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  }
  return "Não consegui falar com o servidor. Verifique sua conexão.";
}

export function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    const nextEmailError = EMAIL_PATTERN.test(email.trim()) ? undefined : "Digite um e-mail válido.";
    const nextPasswordError = password.length >= 6 ? undefined : "A senha deve ter pelo menos 6 caracteres.";
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    return !nextEmailError && !nextPasswordError;
  }

  async function handleSubmit() {
    setFormError(undefined);
    if (!validate()) return;

    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (error) {
      console.error("[LoginScreen] Erro de login:", error);
      setFormError(loginErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Bem-vindo de volta"
      subtitle="Entre para ver suas visitas e a agenda da equipe."
    >
      {formError && <Banner tone="danger" message={formError} />}
      <TextField
        label="E-mail"
        icon="mail-outline"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        maxLength={LIMITS.email}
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
        maxLength={LIMITS.loginPassword}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (passwordError) setPasswordError(undefined);
        }}
        placeholder="Digite sua senha"
        error={passwordError}
      />
      <Button
        label="Entrar"
        loading={loading}
        disabled={!email || !password}
        onPress={handleSubmit}
      />
    </AuthLayout>
  );
}
