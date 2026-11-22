import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * 서버에서 한국어 문장 여러 개를 한 언어로 번역한다. translations 테이블 캐시를 먼저 보고,
 * 없는 것만 Google Translate v2 로 번역해 캐시에 넣는다(/api/translate 와 같은 캐시).
 * 키가 없거나 실패하면 번역된 것만 담아 돌려준다(빠진 문장은 호출한 쪽에서 생략).
 */
export async function translateFromKo(
  admin: SupabaseClient,
  texts: string[],
  lang: "en" | "zh" | "ja"
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const uniq = [...new Set(texts.map((t) => t.trim()).filter(Boolean))];
  if (uniq.length === 0) return out;
  const target = lang === "zh" ? "zh-CN" : lang;

  const { data: cached } = await admin
    .from("translations")
    .select("source_text, translated_text")
    .eq("target_lang", target)
    .in("source_text", uniq);
  for (const row of cached ?? []) out.set(row.source_text, row.translated_text);

  const missing = uniq.filter((t) => !out.has(t));
  const key = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (missing.length === 0 || !key) return out;

  try {
    const params = new URLSearchParams({ key, target, source: "ko", format: "text" });
    missing.forEach((t) => params.append("q", t));
    const res = await fetch(`https://translation.googleapis.com/language/translate/v2?${params}`, { method: "POST" });
    const data = (await res.json()) as { data?: { translations?: { translatedText: string }[] } };
    const rows = (data.data?.translations ?? []).map((t, i) => ({
      source_text: missing[i],
      target_lang: target,
      translated_text: t.translatedText,
    }));
    for (const r of rows) out.set(r.source_text, r.translated_text);
    if (rows.length) await admin.from("translations").upsert(rows, { onConflict: "source_text,target_lang" });
  } catch {
    // 번역 실패: 문구·메모 없이 목록만 나간다
  }
  return out;
}
