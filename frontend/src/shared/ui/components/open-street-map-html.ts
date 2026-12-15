const LEAFLET_JS_INTEGRITY = "sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH";
const LEAFLET_CSS_INTEGRITY = "sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H";

export const OSM_TILE_HOSTS = [
  "tile.openstreetmap.org",
  "a.tile.openstreetmap.org",
  "b.tile.openstreetmap.org",
  "c.tile.openstreetmap.org",
];

export function isAllowedMapRequestUrl(url: string): boolean {
  if (url === "about:blank") return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && OSM_TILE_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

function toSafeJsString(value: string): string {
  // Escaped so the label can never close the script element or start markup.
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(new RegExp(String.fromCharCode(0x2028), "g"), "\\u2028")
    .replace(new RegExp(String.fromCharCode(0x2029), "g"), "\\u2029");
}

export function buildOpenStreetMapHtml(input: {
  latitude: number;
  longitude: number;
  label: string;
}): string {
  if (!Number.isFinite(input.latitude) || !Number.isFinite(input.longitude)) {
    throw new Error("Coordenadas inválidas para o mapa.");
  }
  const label = toSafeJsString(input.label);
  return `<!doctype html>
<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="${LEAFLET_CSS_INTEGRITY}" crossorigin="" />
<style>html,body,#map{height:100%;margin:0} .leaflet-control-attribution{font-size:9px}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="${LEAFLET_JS_INTEGRITY}" crossorigin=""></script>
<script>
const point=[${input.latitude},${input.longitude}];
const map=L.map('map',{zoomControl:true}).setView(point,16);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
L.marker(point).addTo(map).bindPopup(document.createTextNode(${label})).openPopup();
</script></body></html>`;
}
