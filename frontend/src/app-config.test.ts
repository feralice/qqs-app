import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const app = JSON.parse(readFileSync(path.join(root, "app.json"), "utf8")).expo;
const eas = JSON.parse(readFileSync(path.join(root, "eas.json"), "utf8"));

test("android config disables backup and blocks unused permissions", () => {
  assert.equal(app.android.allowBackup, false);
  assert.ok(app.android.package);
  assert.ok(app.android.blockedPermissions.includes("android.permission.RECORD_AUDIO"));
  assert.ok(app.android.blockedPermissions.includes("android.permission.ACCESS_BACKGROUND_LOCATION"));
  assert.ok(!app.android.permissions.includes("android.permission.ACCESS_BACKGROUND_LOCATION"));
  assert.ok(!app.android.blockedPermissions.includes("android.permission.READ_EXTERNAL_STORAGE"));
  assert.ok(!app.android.blockedPermissions.includes("android.permission.WRITE_EXTERNAL_STORAGE"));
  assert.ok(!("usesCleartextTraffic" in app.android));
});

test("eas profiles use https API urls", () => {
  for (const profile of ["preview", "production"]) {
    assert.match(eas.build[profile].env.EXPO_PUBLIC_API_URL, /^https:\/\//);
  }
  assert.equal(eas.build.preview.android.buildType, "apk");
  assert.equal(eas.build.production.android.buildType, "app-bundle");
});
