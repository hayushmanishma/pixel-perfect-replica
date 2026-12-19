import { z } from "zod/v4";

// The unified asset every provider adapter maps into. The phone app depends on this shape.
export const MemeAsset = z.object({
  id: z.string(),
  title: z.string(),
  type: z.enum(["image", "cutout", "gif"]),
  // Full-size picture for the preview.
  imageUrl: z.string(),
  // Small picture for result rows.
  thumbUrl: z.string(),
  // A copy the image operation is allowed to fetch for downloads and the sticker editor.
  downloadUrl: z.string(),
  width: z.number(),
  height: z.number(),
  sourceName: z.string(),
  sourceUrl: z.string(),
  licenseOrAttribution: z.string(),
  creator: z.string().nullable(),
  lang: z.enum(["en", "he"]),
  tags: z.array(z.string()),
});

export const SearchFilter = z.enum(["all", "images", "cutouts", "hebrew", "reactions"]);

export const SearchResult = z.object({
  query: z.string(),
  items: z.array(MemeAsset),
  nextCursor: z.number().nullable(),
  sources: z.array(z.object({ name: z.string(), ok: z.boolean(), count: z.number() })),
});
