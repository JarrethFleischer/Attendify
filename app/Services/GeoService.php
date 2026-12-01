<?php

namespace App\Services;

class GeoService
{
    private const EARTH_RADIUS_M = 6372795.477598;

    /** Haversine distance between two points, in metres. */
    public static function distanceMetres(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) ** 2
           + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return self::EARTH_RADIUS_M * 2 * asin(min(1, sqrt($a)));
    }

    /** Is the point inside the GeoJSON polygon? Returns null when the office has no usable polygon. */
    public static function insideGeoJson(float $lat, float $lng, ?array $geojson): ?bool
    {
        $rings = self::outerRings($geojson ?? []);

        if (empty($rings)) {
            return null;
        }

        foreach ($rings as $ring) {
            if (self::inRing($lat, $lng, $ring)) {
                return true;
            }
        }

        return false;
    }

    private static function outerRings(array $g): array
    {
        return match ($g['type'] ?? null) {
            'FeatureCollection' => array_merge(...array_map(fn ($f) => self::outerRings($f), $g['features'] ?? [])),
            'Feature'           => self::outerRings($g['geometry'] ?? []),
            'Polygon'           => isset($g['coordinates'][0]) ? [$g['coordinates'][0]] : [],
            'MultiPolygon'      => array_map(fn ($p) => $p[0], $g['coordinates'] ?? []),
            default             => [],
        };
    }

    // Ray casting. GeoJSON points are [lng, lat].
    private static function inRing(float $lat, float $lng, array $ring): bool
    {
        $inside = false;
        $n = count($ring);

        for ($i = 0, $j = $n - 1; $i < $n; $j = $i++) {
            [$xi, $yi] = $ring[$i];
            [$xj, $yj] = $ring[$j];

            if ((($yi > $lat) !== ($yj > $lat))
                && ($lng < ($xj - $xi) * ($lat - $yi) / ($yj - $yi) + $xi)) {
                $inside = ! $inside;
            }
        }

        return $inside;
    }
}