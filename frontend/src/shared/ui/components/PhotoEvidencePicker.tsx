import React, { useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LIMITS, type VisitPhoto } from "@qqs/contracts";

import { pickPhotoFromDevice, type PhotoPickResult, type PhotoSource } from "../../device/photo-source";
import { theme } from "../theme";
import { styles } from "./PhotoEvidencePicker.styles";

export type PhotoEvidencePickerProps = {
  photos: VisitPhoto[];
  onAddPhoto: (photo: VisitPhoto) => void;
  onRemovePhoto: (photoId: string) => void;
  onUpdateCaption: (photoId: string, caption: string) => void;
  editable?: boolean;
  pickPhoto?: (source: PhotoSource) => Promise<PhotoPickResult>;
};

export function PhotoEvidencePicker({
  photos,
  onAddPhoto,
  onRemovePhoto,
  onUpdateCaption,
  editable = true,
  pickPhoto = pickPhotoFromDevice,
}: PhotoEvidencePickerProps) {
  const [notice, setNotice] = useState<string>();
  const full = photos.length >= LIMITS.listItems;
  async function handleCapture(source: PhotoSource) {
    if (full) return;
    setNotice(undefined);
    let result: PhotoPickResult;
    try {
      result = await pickPhoto(source);
    } catch {
      setNotice("Não foi possível abrir agora. Tente de novo.");
      return;
    }
    if (result.status === "denied") {
      setNotice(source === "camera"
        ? "Permita o acesso à câmera nas configurações do celular para tirar fotos."
        : "Permita o acesso às fotos nas configurações do celular para escolher da galeria.");
      return;
    }
    if (result.status !== "picked") return;
    onAddPhoto({
      id: `photo-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      uri: result.uri,
      caption: "",
      takenAt: new Date().toISOString(),
    });
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="camera" size={18} color={theme.colors.primary} />
          <Text style={styles.title}>Fotos e Evidências</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {photos.length} {photos.length === 1 ? "foto" : "fotos"}
          </Text>
        </View>
      </View>
      <Text style={styles.subtitle}>
        Adicione fotos dos equipamentos, sistemas e condições gerais:
      </Text>

      {editable && (
        <View style={styles.actionsRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tirar foto com a câmera"
            accessibilityState={{ disabled: full }}
            disabled={full}
            onPress={() => handleCapture("camera")}
            style={[styles.actionButton, full && styles.actionButtonDisabled]}
          >
            <Ionicons name="camera-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.actionText}>Tirar Foto</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Escolher foto da galeria"
            accessibilityState={{ disabled: full }}
            disabled={full}
            onPress={() => handleCapture("gallery")}
            style={[styles.actionButton, full && styles.actionButtonDisabled]}
          >
            <Ionicons name="images-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.actionText}>Galeria</Text>
          </Pressable>
        </View>
      )}

      {editable && full && (
        <Text style={styles.notice}>{`Limite de ${LIMITS.listItems} fotos por visita atingido. Remova uma para adicionar outra.`}</Text>
      )}

      {notice && <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text>}

      {photos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="image-outline" size={32} color={theme.colors.borderStrong} />
          <Text style={styles.emptyText}>Nenhuma evidência fotográfica anexada.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {photos.map((photo) => (
            <View key={photo.id} style={styles.photoCard}>
              <View style={styles.imagePlaceholder}>
                <Image
                  accessibilityLabel={photo.caption || "Foto da visita"}
                  resizeMode="cover"
                  source={{ uri: photo.uri }}
                  style={styles.imagePreview}
                />
              </View>

              {editable && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remover foto"
                  onPress={() => onRemovePhoto(photo.id)}
                  style={styles.deleteButton}
                >
                  <Ionicons name="trash" size={14} color={theme.colors.white} />
                </Pressable>
              )}

              <TextInput
                accessibilityLabel="Legenda da foto"
                editable={editable}
                maxLength={LIMITS.shortText}
                onChangeText={(text) => onUpdateCaption(photo.id, text)}
                placeholder="Adicione uma legenda para a foto..."
                placeholderTextColor={theme.colors.textSubtle}
                style={styles.captionInput}
                value={photo.caption ?? ""}
              />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
