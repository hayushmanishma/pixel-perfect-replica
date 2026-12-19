import { describe, expect, it } from "vitest";

import { applyFilter, dedupe, expandQuery, rank, type MemeAssetData } from "@/lib/meme-search/rank";

function asset(overrides: Partial<MemeAssetData>): MemeAssetData {
  return {
    id: "a",
    title: "Surprised cat",
    type: "image",
    imageUrl: "https://example.org/a.jpg",
    thumbUrl: "https://example.org/a.jpg",
    downloadUrl: "https://example.org/a.jpg",
    width: 800,
    height: 800,
    sourceName: "Test",
    sourceUrl: "https://example.org/a",
    licenseOrAttribution: "CC0",
    creator: null,
    lang: "en",
    tags: [],
    ...overrides,
  };
}

describe("meme ranking", () => {
  it("puts crisp static pictures before cutouts and GIFs", () => {
    const gif = asset({ id: "gif", type: "gif", imageUrl: "https://example.org/1.gif" });
    const cutout = asset({ id: "cutout", type: "cutout", imageUrl: "https://example.org/2.png" });
    const blurry = asset({ id: "blurry", width: 120, height: 120, imageUrl: "https://example.org/3.jpg" });
    const crisp = asset({ id: "crisp", imageUrl: "https://example.org/4.jpg" });
    const ordered = rank([gif, cutout, blurry, crisp], "surprised cat").map((item) => item.id);
    expect(ordered).toEqual(["crisp", "blurry", "cutout", "gif"]);
  });

  it("leads with the closest match among pictures of one kind", () => {
    const off = asset({ id: "off", title: "Angry dog", imageUrl: "https://example.org/5.jpg" });
    const on = asset({ id: "on", title: "Surprised cat face", imageUrl: "https://example.org/6.jpg" });
    expect(rank([off, on], "surprised cat")[0]?.id).toBe("on");
  });
});

describe("de-duplication", () => {
  it("keeps one copy of the same picture from two sources", () => {
    const first = asset({ id: "one", imageUrl: "https://example.org/a.jpg?size=large" });
    const sameUrl = asset({ id: "two", imageUrl: "http://EXAMPLE.org/a.jpg", title: "Other name" });
    const sameTitleAndSize = asset({ id: "three", imageUrl: "https://mirror.example/b.jpg" });
    expect(dedupe([first, sameUrl, sameTitleAndSize]).map((item) => item.id)).toEqual(["one"]);
  });
});

describe("Hebrew search", () => {
  it("translates everyday Hebrew into the words open catalogs use", () => {
    expect(expandQuery("חתול מצחיק")).toEqual({ original: "חתול מצחיק", english: "cat funny", lang: "he" });
  });

  it("keeps only Hebrew pictures under the Hebrew filter", () => {
    const he = asset({ id: "he", lang: "he" });
    const en = asset({ id: "en" });
    expect(applyFilter([he, en], "hebrew").map((item) => item.id)).toEqual(["he"]);
  });
});
