import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";

import { LateSyncBadge } from "./LateSyncBadge";

function render(lateSync?: boolean) {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(React.createElement(LateSyncBadge, { lateSync }));
  });
  return tree!.toJSON();
}

test("LateSyncBadge shows the warning only for a visit synced late", () => {
  assert.match(JSON.stringify(render(true)), /Sincronizada com atraso/);
  assert.equal(render(false), null);
  assert.equal(render(undefined), null);
});
