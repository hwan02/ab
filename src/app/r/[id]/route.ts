import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { RULE_PHOTO_CACHE, serveStorageImage, storagePathFromUrl } from "@/lib/airbnb/photoLink";

type Lang = "ko" | "en" | "zh" | "ja";
const LANG_COLUMN: Record<Lang, "media_url" | "media_url_en" | "media_url_zh" | "media_url_ja"> = {
  ko: "media_url",
  en: "media_url_en",
  zh: "media_url_zh",
  ja: "media_url_ja",
};

/**
 * 자동응답 답장에 붙는 짧은 사진 링크(/r/<규칙 id>?lang=zh).
 * 규칙 사진이 같은 숙소 가이드 글의 사진이면, 손님 말(lang)에 맞는 가이드 그림을 보여 준다.
 * 우리 저장소 사진은 포포톡 주소에서 바로 보여 주고(주소창에 supabase 주소가 안 보이게), 그 밖의 주소는 예전처럼 넘긴다.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const admin = createAdminClient();
  const { data } = await admin.from("airbnb_reply_rules").select("photo_url, property_id").eq("id", id).maybeSingle();
  const photo = data?.photo_url as string | undefined;
  if (!photo || !/^https:\/\//.test(photo)) return new NextResponse("Not found", { status: 404 });
  let url: string = photo;

  const lang = req.nextUrl.searchParams.get("lang") as Lang | null;
  if (lang && lang in LANG_COLUMN && data?.property_id) {
    const { data: guides } = await admin
      .from("property_guides")
      .select("media_url, media_url_en, media_url_zh, media_url_ja")
      .eq("property_id", data.property_id);
    const guide = (guides ?? []).find((g) => [g.media_url, g.media_url_en, g.media_url_zh, g.media_url_ja].includes(photo));
    const localized = guide?.[LANG_COLUMN[lang]];
    if (localized && /^https:\/\//.test(localized)) url = localized;
  }

  const path = storagePathFromUrl(url);
  if (path) return serveStorageImage(path, RULE_PHOTO_CACHE);
  return NextResponse.redirect(url, 302);
}
