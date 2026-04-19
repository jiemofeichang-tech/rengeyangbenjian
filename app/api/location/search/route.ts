import { NextResponse } from "next/server";
import type { BirthPlace } from "@/lib/schema";

type UpstreamResult = Record<string, unknown>;

const featureScoreMap: Record<string, number> = {
  PPLC: 320,
  PPLA: 280,
  PPLA2: 240,
  PPLA3: 220,
  PPLA4: 200,
  ADM1: 180,
  ADM2: 160,
  ADM3: 140,
  PPL: 100
};

function normalizeLocationText(text: string) {
  return text
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[·•.,，。()（）\-]/g, "")
    .replace(/(特别行政区|自治区|自治州|省|市|区|县|州)$/g, "");
}

function isChineseText(text: string) {
  return /[\u3400-\u9fff]/.test(text);
}

function buildQueryVariants(query: string) {
  const trimmed = query.trim();
  const normalized = normalizeLocationText(trimmed);
  const variants = new Set<string>([trimmed]);

  if (isChineseText(trimmed) && normalized) {
    variants.add(normalized);
    variants.add(`${normalized}市`);
  }

  return Array.from(variants).filter((item) => item.length >= 2);
}

function toBirthPlace(result: UpstreamResult): BirthPlace | null {
  const id = result.id;
  const name = result.name;
  const country = result.country;
  const latitude = result.latitude;
  const longitude = result.longitude;
  const timezone = result.timezone;
  const admin1 = result.admin1;
  const admin2 = result.admin2;
  const admin3 = result.admin3;
  const admin4 = result.admin4;
  const featureCode = result.feature_code;
  const population = result.population;

  if (
    typeof id !== "number" ||
    typeof name !== "string" ||
    typeof country !== "string" ||
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    typeof timezone !== "string"
  ) {
    return null;
  }

  return {
    id: `${id}`,
    name,
    country,
    admin1: typeof admin1 === "string" ? admin1 : undefined,
    admin2: typeof admin2 === "string" ? admin2 : undefined,
    admin3: typeof admin3 === "string" ? admin3 : undefined,
    admin4: typeof admin4 === "string" ? admin4 : undefined,
    latitude,
    longitude,
    timezone,
    featureCode: typeof featureCode === "string" ? featureCode : undefined,
    population: typeof population === "number" ? population : undefined
  };
}

function rankBirthPlace(place: BirthPlace, query: string) {
  const normalizedQuery = normalizeLocationText(query);
  const normalizedName = normalizeLocationText(place.name);
  const normalizedAdmin1 = place.admin1 ? normalizeLocationText(place.admin1) : "";
  const normalizedAdmin2 = place.admin2 ? normalizeLocationText(place.admin2) : "";
  const normalizedAdmin3 = place.admin3 ? normalizeLocationText(place.admin3) : "";
  const normalizedAdmin4 = place.admin4 ? normalizeLocationText(place.admin4) : "";

  let score = featureScoreMap[place.featureCode ?? ""] ?? 40;

  if (normalizedName === normalizedQuery) {
    score += 420;
  } else if (normalizedName.startsWith(normalizedQuery)) {
    score += 260;
  } else if (normalizedName.includes(normalizedQuery)) {
    score += 120;
  }

  if ([normalizedAdmin1, normalizedAdmin2, normalizedAdmin3, normalizedAdmin4].includes(normalizedQuery)) {
    score += 90;
  }

  if (place.population) {
    score += Math.min(180, Math.log10(place.population + 1) * 24);
  }

  if (isChineseText(query) && place.country === "中国") {
    score += 20;
  }

  return score;
}

async function fetchVariant(variant: string) {
  const upstream = new URL("https://geocoding-api.open-meteo.com/v1/search");
  upstream.searchParams.set("name", variant);
  upstream.searchParams.set("count", "8");
  upstream.searchParams.set("language", "zh");
  upstream.searchParams.set("format", "json");

  const response = await fetch(upstream.toString(), {
    headers: {
      Accept: "application/json"
    }
  }).catch(() => null);

  if (!response || !response.ok) {
    return [];
  }

  const data = (await response.json().catch(() => ({}))) as {
    results?: UpstreamResult[];
  };

  return Array.isArray(data.results) ? data.results : [];
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const variants = buildQueryVariants(query);
  const upstreamResults = await Promise.all(variants.map((variant) => fetchVariant(variant)));
  const merged = upstreamResults.flat();

  if (merged.length === 0) {
    return NextResponse.json({ results: [] });
  }

  const deduped = Array.from(
    merged
      .map((item) => toBirthPlace(item))
      .filter((item): item is BirthPlace => Boolean(item))
      .reduce<Map<string, BirthPlace>>((acc, item) => {
        const key = `${item.id}:${item.latitude}:${item.longitude}`;
        if (!acc.has(key)) {
          acc.set(key, item);
        }
        return acc;
      }, new Map())
      .values()
  );

  const results = deduped
    .sort((left, right) => rankBirthPlace(right, query) - rankBirthPlace(left, query))
    .slice(0, 8);

  return NextResponse.json({ results });
}
