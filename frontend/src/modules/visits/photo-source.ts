export type PhotoSource = "camera" | "gallery";
export type PhotoPickResult = { status: "picked"; uri: string } | { status: "cancelled" } | { status: "denied" };

// Import tardio: o módulo nativo só é carregado quando alguém toca em adicionar foto.
export async function pickPhotoFromDevice(source: PhotoSource): Promise<PhotoPickResult> {
  const ImagePicker = await import("expo-image-picker");
  const permission = source === "camera"
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { status: "denied" };

  const options = { mediaTypes: ["images" as const], quality: 0.7, allowsEditing: false };
  const result = source === "camera"
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  const uri = result.assets?.[0]?.uri;
  return result.canceled || !uri ? { status: "cancelled" } : { status: "picked", uri };
}
