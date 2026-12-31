/**
 * 손님에게 나가는 사진 링크를 포포톡 주소로 만든다.
 *
 * 사진은 Supabase 저장소(property-photos 버킷)에 있지만, 손님에게는 supabase.co 주소 대신
 * 포포톡 주소(/r/<규칙 id>, /p/<저장 경로>)를 보낸다. 두 경로 모두 우리 버킷의 사진만 대신 보여 준다.
 */

export const PHOTO_BUCKET = "property-photos";

/** 손님에게 보내는 링크의 기본 주소. */
export function photoBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://popotalk.vercel.app").replace(/\/$/, "");
}

function storagePrefix(supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL): string | null {
  if (!supabaseUrl?.trim()) return null;
  // 환경변수 끝의 줄바꿈·빗금 같은 군더더기에 흔들리지 않게 origin 만 쓴다.
  let origin: string;
  try {
    origin = new URL(supabaseUrl.trim()).origin;
  } catch {
    return null;
  }
  return `${origin}/storage/v1/object/public/${PHOTO_BUCKET}/`;
}

const SAFE_PATH_RE = /^[A-Za-z0-9][A-Za-z0-9._\-/]*$/;

/** 버킷 안 경로로 쓸 수 있는지(상위 폴더 이동, 이상한 글자 없음). */
export function isSafeStoragePath(path: string): boolean {
  return SAFE_PATH_RE.test(path) && !path.split("/").some((p) => p === "" || p === "." || p === "..");
}

/** 우리 저장소 공개 주소면 버킷 안 경로를, 아니면 null. */
export function storagePathFromUrl(url: string | null | undefined, supabaseUrl?: string): string | null {
  const prefix = storagePrefix(supabaseUrl);
  if (!url || !prefix || !url.startsWith(prefix)) return null;
  const path = url.slice(prefix.length).split(/[?#]/)[0];
  return isSafeStoragePath(path) ? path : null;
}

/** 버킷 안 경로 → 저장소 공개 주소. */
export function storageUrl(path: string, supabaseUrl?: string): string | null {
  const prefix = storagePrefix(supabaseUrl);
  return prefix && isSafeStoragePath(path) ? prefix + path : null;
}

const VIDEO_RE = /\.(mp4|mov|m4v|webm)$/i;

/** 영상 파일 경로인지. 영상은 /v/ 페이지에서 재생한다. */
export function isVideoPath(path: string): boolean {
  return VIDEO_RE.test(path);
}

/** 글 안의 우리 저장소 주소를 포포톡 주소(사진 /p/, 영상 /v/)로 바꾼다. 발송 직전 마지막 안전장치. */
export function rewriteStorageLinks(text: string, baseUrl = photoBaseUrl(), supabaseUrl?: string): string {
  const prefix = storagePrefix(supabaseUrl);
  if (!prefix) return text;
  const re = new RegExp(`${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([A-Za-z0-9._\\-/]+)`, "g");
  return text.replace(re, (whole, path: string) => (isSafeStoragePath(path) ? `${baseUrl.replace(/\/$/, "")}/${isVideoPath(path) ? "v" : "p"}/${path}` : whole));
}

/**
 * 저장소 사진을 받아 그대로 돌려준다(주소창에 supabase 주소가 보이지 않게).
 * 이미지가 아니면 404. CDN 캐시를 걸어 Vercel 함수와 전송량 부담을 줄인다.
 */
export async function serveStorageImage(path: string, cacheControl: string): Promise<Response> {
  const url = storageUrl(path);
  if (!url) return new Response("Not found", { status: 404 });
  const upstream = await fetch(url, { cache: "no-store" });
  const type = upstream.headers.get("content-type") ?? "";
  if (!upstream.ok || !type.startsWith("image/") || !upstream.body) {
    return new Response("Not found", { status: 404 });
  }
  const headers = new Headers({ "Content-Type": type, "Cache-Control": cacheControl, "X-Content-Type-Options": "nosniff" });
  const len = upstream.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  return new Response(upstream.body, { status: 200, headers });
}

/** 파일 이름에 시각이 들어가 내용이 바뀌지 않는 저장소 사진. */
export const IMMUTABLE_CACHE = "public, max-age=86400, s-maxage=31536000, immutable";
/** 규칙 사진은 호스트가 바꿀 수 있으니 짧게. */
export const RULE_PHOTO_CACHE = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";
