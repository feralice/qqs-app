import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";

import { PhotoEvidencePicker } from "./PhotoEvidencePicker";

test("PhotoEvidencePicker renders photos and allows removing and caption updates", () => {
  const photos = [
    {
      id: "photo-001",
      uri: "https://example.com/photo1.jpg",
      caption: "Torre 1 antes do tratamento",
      takenAt: "2026-09-22T14:00:00.000Z",
    },
  ];
  const removed: string[] = [];

  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(
      React.createElement(PhotoEvidencePicker, {
        photos,
        onAddPhoto: () => {},
        onRemovePhoto: (id: string) => {
          removed.push(id);
        },
        onUpdateCaption: () => {},
      }),
    );
  });

  const output = JSON.stringify(tree!.toJSON());
  assert.ok(output.includes("Torre 1 antes do tratamento"), "Deve exibir a legenda");
  assert.ok(output.includes("Fotos e Evidências"), "Deve exibir o título da seção");

  act(() => tree!.root.findByProps({ accessibilityLabel: "Remover foto" }).props.onPress());
  assert.deepEqual(removed, ["photo-001"]);
});

test("PhotoEvidencePicker adds the photo returned by the camera and the gallery", async () => {
  const added: Array<{ uri: string; caption?: string }> = [];
  const sources: string[] = [];
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      React.createElement(PhotoEvidencePicker, {
        photos: [],
        onAddPhoto: (photo) => added.push(photo),
        onRemovePhoto: () => undefined,
        onUpdateCaption: () => undefined,
        pickPhoto: async (source) => { sources.push(source); return { status: "picked" as const, uri: `file:///${source}.jpg` }; },
      }),
    );
  });
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Tirar foto com a câmera" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Escolher foto da galeria" }).props.onPress());

  assert.deepEqual(sources, ["camera", "gallery"]);
  assert.deepEqual(added.map((photo) => photo.uri), ["file:///camera.jpg", "file:///gallery.jpg"]);
});

test("PhotoEvidencePicker explains when the permission was denied and adds nothing when cancelled", async () => {
  const added: unknown[] = [];
  let result: { status: "denied" | "cancelled" } = { status: "denied" };
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      React.createElement(PhotoEvidencePicker, {
        photos: [],
        onAddPhoto: (photo) => added.push(photo),
        onRemovePhoto: () => undefined,
        onUpdateCaption: () => undefined,
        pickPhoto: async () => result,
      }),
    );
  });
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Tirar foto com a câmera" }).props.onPress());
  assert.match(JSON.stringify(tree!.toJSON()), /Permita o acesso à câmera/);

  result = { status: "cancelled" };
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Escolher foto da galeria" }).props.onPress());
  assert.doesNotMatch(JSON.stringify(tree!.toJSON()), /Permita o acesso/);
  assert.equal(added.length, 0);
});
