import React, { useRef, useState, type ReactNode } from "react";
import { Image, Linking, Platform, Pressable, Text, View, type ScrollViewInstance } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { isValidCnpj, LIMITS, type ArrivalLocation, type ClientSummary, type CreateClientRequest } from "@qqs/contracts";

import { TextField } from "../../shared/ui/components/TextField";
import { Button } from "../../shared/ui/components/Button";
import { Card, Section } from "../../shared/ui/components/Card";
import { Collapsible } from "../../shared/ui/components/Collapsible";
import { Banner } from "../../shared/ui/components/Feedback";
import { Screen } from "../../shared/ui/layout/Screen";
import { formatCep, formatCnpj, onlyDigits } from "../../shared/format/masks";
import { theme } from "../../shared/ui/theme";
import { createLocalId } from "../sync/local-id";
import { ExpoLocationProvider } from "../location/expo-location-provider";
import { withLocationTimeout, type LocationResult } from "../location/location-provider";
import { composeAddress, emptyAddress, lookupCep as viaCep, type AddressParts } from "./address";
import { styles } from "./ClientForm.styles";

export function parseDecimal(value: string): number | undefined {
  const text = value.trim().replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(text)) return undefined;
  return Number(text);
}

const DEFAULT_CHECK_IN_RADIUS_METERS = 200;

type ErrorKey = "name" | "cnpj" | "address" | "street" | "city" | "uf" | "location" | "products";
type Errors = Partial<Record<ErrorKey, string>>;

async function readLocation(): Promise<LocationResult> {
  return withLocationTimeout(new ExpoLocationProvider()).getArrivalLocation();
}

async function geocodeWithExpo(address: string): Promise<ArrivalLocation | undefined> {
  const location = await import("expo-location");
  if (Platform.OS === "android" && !(await location.requestForegroundPermissionsAsync()).granted) {
    throw new Error("permission");
  }
  const [result] = await location.geocodeAsync(address);
  return result ? { latitude: result.latitude, longitude: result.longitude } : undefined;
}


export function ClientForm({
  submitting = false,
  error,
  onSubmit,
  client,
  header,
  secondaryActions,
  getLocation = readLocation,
  lookupCep = viaCep,
  geocode = geocodeWithExpo,
  canGeocode = Platform.OS !== "web",
  focusStock = false,
}: {
  client?: ClientSummary;
  header?: ReactNode;
  secondaryActions?: ReactNode;
  getLocation?: () => Promise<LocationResult>;
  lookupCep?: typeof viaCep;
  geocode?: (address: string) => Promise<ArrivalLocation | undefined>;
  canGeocode?: boolean;
  focusStock?: boolean;
  submitting?: boolean;
  error?: string;
  onSubmit: (request: CreateClientRequest) => void | Promise<void>;
}) {
  const [name, setName] = useState(client?.name ?? "");
  const [cnpj, setCnpj] = useState(client?.cnpj ? formatCnpj(client.cnpj) : "");
  const [mode, setMode] = useState<"parts" | "single">(client ? "single" : "parts");
  const [single, setSingle] = useState(client?.address ?? "");
  const [parts, setParts] = useState<AddressParts>(emptyAddress);
  const [cepStatus, setCepStatus] = useState<"idle" | "loading" | "found" | "missing">("idle");
  const [point, setPoint] = useState<ArrivalLocation | undefined>(
    client ? { latitude: client.latitude, longitude: client.longitude } : undefined,
  );
  const pointAddress = useRef(client?.address ?? "");
  const scrollRef = useRef<ScrollViewInstance>(null);
  const jumped = useRef(false);
  const [errors, setErrors] = useState<Errors>({});
  const [working, setWorking] = useState<"locate" | "gps" | "photo" | undefined>();
  const [photo, setPhoto] = useState(client?.photo);
  const [photoError, setPhotoError] = useState<string>();
  const [systems, setSystems] = useState<Array<{ name: string; type: string }>>([]);
  const [systemName, setSystemName] = useState("");
  const [systemType, setSystemType] = useState("");
  const [products, setProducts] = useState(() => (client?.products ?? []).map((product) => ({
    id: createLocalId(), name: product.name, liters: String(product.liters),
  })));

  const busy = submitting || working !== undefined;
  const address = mode === "single" ? single.trim() : composeAddress(parts);

  function clearError(...keys: ErrorKey[]) {
    setErrors((current) => {
      const next = { ...current };
      for (const key of keys) delete next[key];
      return next;
    });
  }

  function addressChanged(nextAddress: string) {
    if (nextAddress !== pointAddress.current) setPoint(undefined);
  }

  function updateParts(change: Partial<AddressParts>) {
    const next = { ...parts, ...change };
    setParts(next);
    addressChanged(composeAddress(next));
    clearError(...(Object.keys(change) as ErrorKey[]), "address");
  }

  async function changeCep(text: string) {
    const cep = formatCep(text);
    updateParts({ cep });
    if (onlyDigits(cep).length !== 8) {
      setCepStatus("idle");
      return;
    }
    setCepStatus("loading");
    const found = await lookupCep(cep);
    if (!found) {
      setCepStatus("missing");
      return;
    }
    setCepStatus("found");
    setParts((current) => {
      const next = {
        ...current,
        street: found.street || current.street,
        district: found.district || current.district,
        city: found.city,
        uf: found.uf,
      };
      addressChanged(composeAddress(next));
      return next;
    });
    clearError("street", "city", "uf", "address");
  }

  function setLocated(location: ArrivalLocation) {
    setPoint(location);
    pointAddress.current = address;
    clearError("location");
  }

  function failLocation(message: string) {
    setErrors((current) => ({ ...current, location: message }));
  }

  async function locateAddress() {
    if (!address) {
      failLocation("Preencha o endereço antes de localizar no mapa.");
      return;
    }
    setWorking("locate");
    clearError("location");
    try {
      const found = await geocode(address);
      if (found) setLocated(found);
      else failLocation("Endereço não encontrado no mapa. Confira o número e a cidade, ou use o GPS no local.");
    } catch {
      failLocation("Não foi possível localizar o endereço. Tente de novo ou use o GPS no local.");
    } finally {
      setWorking(undefined);
    }
  }

  async function captureLocation() {
    setWorking("gps");
    clearError("location");
    try {
      const result = await getLocation();
      if (result.status === "granted") setLocated(result.location);
      else failLocation(result.status === "denied"
        ? "Permita o acesso à localização para usar o GPS."
        : "O GPS não respondeu. Tente novamente no local da empresa.");
    } catch {
      failLocation("Não foi possível obter a localização.");
    } finally {
      setWorking(undefined);
    }
  }

  async function selectPhoto() {
    setWorking("photo");
    setPhotoError(undefined);
    try {
      const { launchImageLibraryAsync } = await import("expo-image-picker");
      const result = await launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, quality: 0.35, base64: true });
      if (result.canceled) return;
      const data = result.assets[0]?.base64;
      if (!data || !data.startsWith("/9j/") || data.length > 449_000) {
        setPhotoError("Selecione uma foto JPEG menor.");
        return;
      }
      setPhoto(`data:image/jpeg;base64,${data}`);
    } catch {
      setPhotoError("Não foi possível abrir a galeria.");
    } finally {
      setWorking(undefined);
    }
  }

  async function openMap() {
    const query = point ? `${point.latitude},${point.longitude}` : address;
    if (!query) return;
    try {
      await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`);
    } catch {
      failLocation("Não foi possível abrir o Google Maps.");
    }
  }

  function addSystem() {
    const systemLabel = systemName.trim();
    const type = systemType.trim();
    if (!systemLabel || !type || systems.some((system) => system.name === systemLabel)) return;
    setSystems((current) => [...current, { name: systemLabel, type }]);
    setSystemName("");
  }

  async function submit() {
    const found: Errors = {};
    if (!name.trim()) found.name = "Informe a razão social.";
    if (!isValidCnpj(cnpj)) found.cnpj = "CNPJ inválido. Confira os 14 dígitos.";
    if (mode === "single") {
      if (!single.trim()) found.address = "Informe o endereço.";
    } else {
      if (!parts.street.trim()) found.street = "Informe a rua.";
      if (!parts.city.trim()) found.city = "Informe a cidade.";
      if (!parts.uf.trim()) found.uf = "Informe a UF.";
    }
    if (address.length > LIMITS.shortText) {
      found[mode === "single" ? "address" : "street"] = `Endereço muito longo: use até ${LIMITS.shortText} caracteres.`;
    }
    if (!point) found.location = "Defina o local do check-in: localize no mapa ou capture a localização no local da empresa.";
    const stock = products.map((product) => ({ name: product.name.trim(), liters: parseDecimal(product.liters) ?? Number.NaN }));
    const invalidStock = stock.some((product) => !product.name || !Number.isFinite(product.liters) || product.liters < 0)
      || new Set(stock.map((product) => product.name.toLowerCase())).size !== stock.length;
    if (invalidStock) found.products = "Informe nomes únicos e quantidades válidas, em litros.";
    setErrors(found);
    if (Object.keys(found).length > 0 || !point) return;
    await onSubmit({
      name: name.trim(),
      cnpj: cnpj.trim(),
      address,
      latitude: point.latitude,
      longitude: point.longitude,
      radiusMeters: client?.radiusMeters ?? DEFAULT_CHECK_IN_RADIUS_METERS,
      systems,
      ...(stock.length || client?.products ? { products: stock } : {}),
      ...(photo !== undefined ? { photo } : {}),
    });
  }

  const hasErrors = Object.keys(errors).length > 0;
  const optionalSummary = [
    photo ? "foto" : undefined,
        systems.length ? `${systems.length} ${systems.length === 1 ? "sistema" : "sistemas"}` : undefined,
  ].filter(Boolean).join(" · ");
  const cepHint = { idle: undefined, loading: "Buscando CEP...", found: "Endereço encontrado.", missing: "CEP não encontrado. Preencha à mão." }[cepStatus];

  return (
    <Screen
      scroll
      keyboard
      scrollRef={scrollRef}
      footer={
        <>
          {error ? (
            <Text accessibilityRole="alert" style={styles.footerError}>{error}</Text>
          ) : hasErrors ? (
            <Text style={styles.footerError}>Revise os campos destacados.</Text>
          ) : null}
          <Button
            label={submitting ? "Salvando..." : client ? "Salvar alterações" : "Salvar empresa"}
            accessibilityLabel="Salvar empresa"
            icon="checkmark"
            loading={submitting}
            disabled={busy}
            onPress={submit}
          />
        </>
      }
    >
      {header}

      <Card>
        <Section step={1} title="Dados da empresa">
          <TextField label="Razão social" icon="business-outline" placeholder="Ex.: Gases da Amazônia Ltda." maxLength={LIMITS.name} value={name}
            editable={!submitting} error={errors.name} autoCapitalize="words"
            onChangeText={(text) => { setName(text); clearError("name"); }} />
          <TextField label="CNPJ" icon="card-outline" placeholder="00.000.000/0000-00" maxLength={LIMITS.cnpj} value={cnpj} mask={formatCnpj}
            keyboardType="number-pad" editable={!submitting} error={errors.cnpj}
            onChangeText={(text) => { setCnpj(text); clearError("cnpj"); }} />
        </Section>
      </Card>

      <Card>
        <Section step={2} title="Endereço"
          description={mode === "parts" ? "Digite o CEP e completamos rua, bairro e cidade." : undefined}>
          {mode === "single" ? (
            <>
              <TextField label="Endereço" icon="location-outline" maxLength={LIMITS.shortText} value={single} editable={!submitting} error={errors.address}
                multiline onChangeText={(text) => { setSingle(text); addressChanged(text.trim()); clearError("address"); }} />
              <Pressable accessibilityRole="button" accessibilityLabel="Preencher pelo CEP" onPress={() => setMode("parts")} style={styles.inlineLink}>
                <Ionicons name="search-outline" size={theme.size.iconSm} color={theme.colors.primary} />
                <Text style={styles.inlineLinkText}>Preencher pelo CEP</Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.row}>
                <View style={styles.cepField}>
                  <TextField label="CEP" placeholder="00000-000" value={parts.cep} mask={formatCep} keyboardType="number-pad"
                    editable={!submitting} hint={cepHint} onChangeText={(text) => { void changeCep(text); }} />
                </View>
                <View style={styles.numberField}>
                  <TextField label="Número" placeholder="s/n" maxLength={LIMITS.name} value={parts.number} editable={!submitting}
                    onChangeText={(text) => updateParts({ number: text })} />
                </View>
              </View>
              <TextField label="Rua" placeholder="Avenida, rua, estrada..." maxLength={LIMITS.name} value={parts.street} editable={!submitting} error={errors.street}
                onChangeText={(text) => updateParts({ street: text })} />
              <TextField label="Complemento" optional placeholder="Galpão, bloco, sala" maxLength={LIMITS.shortText} value={parts.complement} editable={!submitting}
                onChangeText={(text) => updateParts({ complement: text })} />
              <TextField label="Bairro" maxLength={LIMITS.name} value={parts.district} editable={!submitting}
                onChangeText={(text) => updateParts({ district: text })} />
              <View style={styles.row}>
                <View style={styles.cityField}>
                  <TextField label="Cidade" maxLength={LIMITS.name} value={parts.city} editable={!submitting} error={errors.city}
                    onChangeText={(text) => updateParts({ city: text })} />
                </View>
                <View style={styles.ufField}>
                  <TextField label="UF" placeholder="AM" value={parts.uf} autoCapitalize="characters" maxLength={2}
                    editable={!submitting} error={errors.uf} onChangeText={(text) => updateParts({ uf: text.toUpperCase() })} />
                </View>
              </View>
              {client && (
                <Pressable accessibilityRole="button" accessibilityLabel="Usar endereço salvo" onPress={() => {
                  setMode("single");
                  setParts(emptyAddress);
                  setCepStatus("idle");
                  addressChanged(single.trim());
                }} style={styles.inlineLink}>
                  <Ionicons name="arrow-undo-outline" size={theme.size.iconSm} color={theme.colors.primary} />
                  <Text style={styles.inlineLinkText}>Usar endereço salvo</Text>
                </Pressable>
              )}
            </>
          )}
        </Section>
      </Card>

      <Card>
        <Section step={3} title="Local do check-in" description="Onde o técnico precisa estar para registrar a chegada.">
          {point ? (
            <View style={styles.pointCard}>
              <View style={styles.pointIcon}>
                <Ionicons name="checkmark-circle" size={22} color={theme.colors.success} />
              </View>
              <View style={styles.pointText}>
                <Text style={styles.pointTitle}>Ponto definido</Text>
                <Text style={styles.pointCoords}>{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</Text>
              </View>
              <Pressable accessibilityRole="link" accessibilityLabel="Abrir no Google Maps" hitSlop={8} onPress={openMap} style={styles.pointMap}>
                <Ionicons name="map-outline" size={theme.size.icon} color={theme.colors.primary} />
              </Pressable>
            </View>
          ) : (
            <Text style={styles.pointMissing}>Nenhum ponto definido ainda.</Text>
          )}
          {canGeocode && (
            <Button label={point ? "Localizar de novo no mapa" : "Localizar no mapa"} accessibilityLabel="Localizar no mapa"
              icon="map-outline" variant={point ? "secondary" : "primary"} loading={working === "locate"} disabled={busy} onPress={locateAddress} />
          )}
          <Button label="Estou no local: usar GPS" icon="navigate-outline" variant={canGeocode || point ? "secondary" : "primary"}
            loading={working === "gps"} disabled={busy} onPress={captureLocation} />
          {errors.location && <Banner tone="danger" message={errors.location} />}
        </Section>
      </Card>

      <View onLayout={(event) => {
        if (!focusStock || jumped.current) return;
        jumped.current = true;
        scrollRef.current?.scrollTo({ y: Math.max(0, event.nativeEvent.layout.y - theme.spacing.sm), animated: true });
      }}>
        <Card>
          <Section step={4} title="Estoque de produtos" description="Litros de cada produto que a empresa mantém em estoque.">
            {products.length === 0 && <Text style={styles.pointMissing}>Nenhum produto cadastrado.</Text>}
            {products.map((product, index) => (
              <View key={product.id} style={styles.listItem}>
                <View style={styles.listItemHeader}>
                  <Text style={styles.listItemTitle}>Produto {index + 1}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Remover produto" hitSlop={8}
                    onPress={() => setProducts((items) => items.filter((item) => item.id !== product.id))}>
                    <Ionicons name="trash-outline" size={theme.size.icon} color={theme.colors.danger} />
                  </Pressable>
                </View>
                <TextField label="Nome do produto" maxLength={LIMITS.name} value={product.name} onChangeText={(productName) =>
                  setProducts((items) => items.map((item) => item.id === product.id ? { ...item, name: productName } : item))} />
                <TextField label="Quantidade em litros" keyboardType="decimal-pad" value={product.liters} onChangeText={(liters) =>
                  setProducts((items) => items.map((item) => item.id === product.id ? { ...item, liters } : item))} />
              </View>
            ))}
            <Button label="Adicionar produto" icon="add" variant="ghost" fullWidth={false} compact
              onPress={() => setProducts((items) => [...items, { id: createLocalId(), name: "", liters: "" }])} />
            {errors.products && <Text accessibilityRole="alert" style={styles.error}>{errors.products}</Text>}
          </Section>
        </Card>
      </View>

      <Collapsible title="Foto e sistemas" summary={optionalSummary || "Opcional"}
        initiallyOpen={Boolean(client?.photo)}>
        <View style={styles.optionalBlock}>
          <Text style={styles.subheading}>Foto da fachada</Text>
          {photo ? <Image source={{ uri: photo }} accessibilityLabel="Foto da empresa" style={styles.photo} /> : null}
          <View style={styles.row}>
            <Button label={photo ? "Trocar foto" : "Adicionar foto"} icon="image-outline" variant="secondary" fullWidth={false}
              compact loading={working === "photo"} disabled={busy} onPress={selectPhoto} />
            {photo && <Button label="Remover foto" variant="danger" fullWidth={false} compact disabled={busy} onPress={() => setPhoto(null)} />}
          </View>
          {photoError && <Text accessibilityRole="alert" style={styles.error}>{photoError}</Text>}
        </View>

        {!client && (
          <View style={styles.optionalBlock}>
            <Text style={styles.subheading}>Sistemas ({systems.length})</Text>
            {systems.map((system) => (
              <View key={system.name} style={styles.systemRow}>
                <Ionicons name="cog-outline" size={theme.size.iconSm} color={theme.colors.accent} />
                <Text numberOfLines={1} style={styles.systemText}>{system.name} ({system.type})</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remover ${system.name}`} hitSlop={8}
                  onPress={() => setSystems((current) => current.filter((item) => item.name !== system.name))}>
                  <Ionicons name="close" size={theme.size.icon} color={theme.colors.textMuted} />
                </Pressable>
              </View>
            ))}
            <View style={styles.row}>
              <View style={styles.cityField}>
                <TextField label="Nome do sistema" placeholder="Ex.: Torre 1" maxLength={LIMITS.name} value={systemName} onChangeText={setSystemName} />
              </View>
              <View style={styles.cityField}>
                <TextField label="Tipo do sistema" placeholder="Ex.: torre, caldeira" maxLength={LIMITS.name} value={systemType} onChangeText={setSystemType} />
              </View>
            </View>
            <Button label="Adicionar sistema" icon="add" variant="ghost" fullWidth={false} compact onPress={addSystem} />
          </View>
        )}
      </Collapsible>

      {secondaryActions}
    </Screen>
  );
}
