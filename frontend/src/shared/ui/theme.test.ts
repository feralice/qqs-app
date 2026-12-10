import { test } from "node:test";
import assert from "node:assert/strict";

import { colors, theme } from "./theme";

test("theme exposes the Lagoa palette", () => {
  assert.equal(colors.primary, "#0B6FB8");
  assert.equal(colors.primaryDark, "#08528A");
  assert.equal(colors.primarySoft, "#E8F2FB");
  assert.equal(colors.accent, "#12A4A0");
  assert.equal(colors.accentSoft, "#E3F5F4");
  assert.equal(colors.text, "#0F2A3D");
  assert.equal(colors.textMuted, "#5A7084");
  assert.equal(colors.textSubtle, "#93A6B7");
  assert.equal(colors.background, "#F4F8FB");
  assert.equal(colors.surface, "#FFFFFF");
  assert.equal(colors.border, "#DDE7EF");
  assert.equal(colors.success, "#1E9E6A");
  assert.equal(colors.warning, "#C98207");
  assert.equal(colors.danger, "#D14343");
});

test("theme scales follow the spec", () => {
  assert.deepEqual(theme.spacing, { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 });
  assert.deepEqual(theme.radius, { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 });
  assert.deepEqual(theme.font, { xs: 11, sm: 12, md: 14, lg: 16, xl: 20, display: 26 });
});
