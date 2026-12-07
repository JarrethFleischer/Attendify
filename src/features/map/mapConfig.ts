import { APP_CONFIG } from '../../config/constants'
import mapboxgl from 'mapbox-gl'
import type { GeoJSONSourceSpecification } from 'mapbox-gl'

export const MAPBOX_TOKEN = APP_CONFIG.mapbox.accessToken

export const MAP_CENTER: [number, number] = [101.6612704, 2.9228809]
export const MAP_STYLE = APP_CONFIG.mapbox.styleUrl
export const FALLBACK_MAP_STYLE = APP_CONFIG.mapbox.fallbackStyleUrl

mapboxgl.accessToken = MAPBOX_TOKEN

export const BOUNDARY = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [101.6611087, 2.9229845],
            [101.6614543, 2.9229991],
            [101.6614857, 2.9227899],
            [101.6610605, 2.9227711],
            [101.6610479, 2.922928],
            [101.661117, 2.9229322],
            [101.6611087, 2.9229845],
          ],
        ],
      },
    },
  ],
}

export function addBoundaryLayer(map: mapboxgl.Map) {
  if (!map.isStyleLoaded() || map.getSource('boundary')) return
  map.addSource('boundary', {
    type: 'geojson',
    data: BOUNDARY as unknown as GeoJSONSourceSpecification['data'],
  })
  map.addLayer({
    id: 'boundary-fill',
    type: 'fill',
    source: 'boundary',
    paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.16 },
  })
  map.addLayer({
    id: 'boundary-line',
    type: 'line',
    source: 'boundary',
    paint: { 'line-color': '#1d4ed8', 'line-width': 2 },
  })
}