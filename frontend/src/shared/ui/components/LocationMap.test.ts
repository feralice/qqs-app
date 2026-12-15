import { test } from "node:test";
import assert from "node:assert/strict";

import { buildOpenStreetMapHtml } from "./open-street-map-html";

test("buildOpenStreetMapHtml keeps a hostile label inert", () => {
  const html = buildOpenStreetMapHtml({
    latitude: -3.1,
    longitude: -60.02,
    label: "</script><img src=x onerror=alert(1)>",
  });
  assert.ok(!html.includes("</script><img"));
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("\\u003c/script\\u003e"));
  assert.ok(html.includes("createTextNode"));
});

test("buildOpenStreetMapHtml escapes ampersands in the label", () => {
  const html = buildOpenStreetMapHtml({ latitude: 1, longitude: 2, label: "A & B" });
  assert.ok(html.includes("A \\u0026 B"));
});

test("buildOpenStreetMapHtml rejects non finite coordinates", () => {
  assert.throws(() => buildOpenStreetMapHtml({ latitude: Number.NaN, longitude: 2, label: "x" }));
  assert.throws(() => buildOpenStreetMapHtml({ latitude: 1, longitude: Infinity, label: "x" }));
});

test("buildOpenStreetMapHtml pins Leaflet with integrity", () => {
  const html = buildOpenStreetMapHtml({ latitude: 1, longitude: 2, label: "x" });
  assert.match(html, /integrity="sha384-[A-Za-z0-9+/=]+"/);
  assert.match(html, /crossorigin=""/);
});
