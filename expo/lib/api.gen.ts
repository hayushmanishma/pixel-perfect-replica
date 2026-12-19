// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface CreateTakedownReportInput {
  assetId: string;
  imageUrl: string;
  sourceName: string;
  sourceUrl: string;
  reason: "copyright" | "privacy" | "offensive" | "other";
  details?: string;
  contactEmail?: string;
}
export interface CreateTakedownReportOutput {
  id: string;
}
/** Report a picture for copyright, privacy or offensive content. Needs no account. */
export function createTakedownReport(input: CreateTakedownReportInput): Promise<CreateTakedownReportOutput> {
  return api.post<CreateTakedownReportOutput>(`/api/public/reports`, input);
}

export interface FetchImageInput {
  url: string;
}
export interface FetchImageOutput {
  base64: string;
  mime: string;
  bytes: number;
}
/** The bytes of a search result's picture, for saving, sharing and the sticker editor. */
export function fetchImage(input: FetchImageInput): Promise<FetchImageOutput> {
  return api.get<FetchImageOutput>(`/api/public/image` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SearchMemesInput {
  q?: string;
  filter?: "all" | "images" | "cutouts" | "hebrew" | "reactions";
  cursor?: number;
}
export interface SearchMemesOutput {
  query: string;
  items: {
    id: string;
    title: string;
    type: "image" | "cutout" | "gif" | "__unknown__";
    imageUrl: string;
    thumbUrl: string;
    downloadUrl: string;
    width: number;
    height: number;
    sourceName: string;
    sourceUrl: string;
    licenseOrAttribution: string;
    creator: string | null;
    lang: "en" | "he" | "__unknown__";
    tags: string[];
  }[];
  nextCursor: number | null;
  sources: {
    name: string;
    ok: boolean;
    count: number;
  }[];
}
/** Search memes, reaction pictures, cutouts and GIFs across every legal source. */
export function searchMemes(input: SearchMemesInput = {}): Promise<SearchMemesOutput> {
  return api.get<SearchMemesOutput>(`/api/public/search` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"items":{"items":{"props":{"type":{"enum":["image","cutout","gif"]},"lang":{"enum":["en","he"]}}}}}}) as SearchMemesOutput);
}
