import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { Text } from "react-native";
import { act, create } from "react-test-renderer";

import { layoutFor, MAX_CONTENT_WIDTH } from "./layout";
import { LayoutProvider } from "./LayoutProvider";
import { Grid } from "./Grid";
import { Screen } from "./Screen";

test("layoutFor switches to compact below 360 px", () => {
  assert.deepEqual(layoutFor(320), { width: 320, size: "compact", gutter: 12 });
  assert.deepEqual(layoutFor(359), { width: 359, size: "compact", gutter: 12 });
  assert.deepEqual(layoutFor(360), { width: 360, size: "regular", gutter: 16 });
  assert.deepEqual(layoutFor(412), { width: 412, size: "regular", gutter: 16 });
});

async function renderGrid(width: number) {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      <LayoutProvider width={width}>
        <Grid>
          <Text>A</Text>
          <Text>B</Text>
          <Text>C</Text>
          <Text>D</Text>
        </Grid>
      </LayoutProvider>,
    );
  });
  return tree!.root.findByProps({ testID: "grid" }).props.accessibilityHint as string;
}

test("Grid uses two columns on regular phones and one on compact", async () => {
  assert.equal(await renderGrid(400), "2 colunas");
  assert.equal(await renderGrid(340), "1 colunas");
});

test("Screen limits content width and applies the gutter", async () => {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      <LayoutProvider width={340}>
        <Screen>
          <Text>Conteúdo</Text>
        </Screen>
      </LayoutProvider>,
    );
  });
  const styled = tree!.root.findAll((node) => {
    const style = [node.props.style].flat(Infinity).filter(Boolean);
    return style.some((item: { maxWidth?: number }) => item?.maxWidth === MAX_CONTENT_WIDTH);
  });
  assert.ok(styled.length > 0);
  const flat = Object.assign({}, ...[styled[0]!.props.style].flat(Infinity).filter(Boolean));
  assert.equal(flat.paddingHorizontal, 12);
});
