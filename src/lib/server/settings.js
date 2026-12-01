import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { getDb } from "./db";
import { CMS_KEYS, defaultsFor } from "@/lib/shared/cms-fields";

export const contentTag = (key) => `cms:${key}`;
export const BRAND_TAG = contentTag("brand");

const readers = Object.fromEntries(
  CMS_KEYS.map((key) => [
    key,
    unstable_cache(
      async () => {
        const db = getDb();
        if (!db) return null;
        const doc = await db.collection("settings").findOne({ _id: key }, { projection: { published: 1 } });
        return doc?.published ?? null;
      },
      [`site-content-${key}`],
      { tags: [contentTag(key)], revalidate: 3600 },
    ),
  ]),
);

/**
 * Published site content merged over the shipped interface copy. Falls back to
 * the defaults when storage is unconfigured or failing — this is interface copy,
 * not business data.
 */
export const getSiteContent = cache(async (key) => {
  const defaults = defaultsFor(key);
  if (!getDb()) return defaults;
  try {
    const published = await readers[key]();
    return { ...defaults, ...(published || {}) };
  } catch {
    return defaults;
  }
});

export const getBrand = () => getSiteContent("brand");
