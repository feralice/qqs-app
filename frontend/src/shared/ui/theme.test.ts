import { test } from "node:test";
import assert from "node:assert/strict";

import { colors, theme } from "./theme";

test("theme exposes the Quimi Quality brand palette", () => {
  assert.equal(colors.primary, "#2E60C6");
  assert.equal(colors.primaryDark, "#1C3F8F");
  assert.equal(colors.primarySoft, "#E8EEFB");
  assert.equal(colors.accent, "#2B8A84");
  assert.equal(colors.sky, "#43A6EF");
  assert.equal(colors.teal, "#70BFBA");
  assert.equal(colors.aqua, "#B0F1EC");
  assert.equal(colors.accentSoft, "#E3F6F4");
  assert.equal(colors.text, "#172A4D");
  assert.equal(colors.textMuted, "#5C6378");
  assert.equal(colors.textSubtle, "#87868A");
  assert.equal(colors.background, "#F4F8FC");
  assert.equal(colors.surface, "#FFFFFF");
  assert.equal(colors.border, "#DCE4F0");
  assert.equal(colors.success, "#1E9E6A");
  assert.equal(colors.warning, "#C98207");
  assert.equal(colors.danger, "#D14343");
});

test("theme scales follow the spec", () => {
  assert.deepEqual(theme.spacing, { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 });
  assert.deepEqual(theme.radius, { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 });
  assert.deepEqual(theme.font, { xs: 11, sm: 12, md: 14, lg: 16, xl: 20, display: 26 });
});
