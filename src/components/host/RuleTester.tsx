"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Textarea } from "@/components/ui/Textarea";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import { ANSWER_LANG_LABELS, detectLanguage, pickAnswerForLang, renderAnswer, withPhotoLink, type ReplyRule } from "@/lib/airbnb/rules";
import { planReply } from "@/lib/airbnb/plan";
import { composeReply } from "@/lib/airbnb/compose";
import type { AirbnbReplyRule, Property } from "@/types/database";
import { fillFoodVariables, type FoodPlace } from "@/lib/food/places";
import { fillGroupVariables, groupTextsToTranslate, type FoodGroup, type FoodGroupItem } from "@/lib/food/groups";

type PropertyBits = Pick<Property, "id" | "name" | "wifi_ssid" | "wifi_password" | "checkin_time" | "checkout_time" | "address">;

/** 자동응답 > 테스트 탭. 게스트 메시지를 넣어 보면 감지 언어 · 매칭 규칙 · 나갈 답변을 미리 본다. 매칭·렌더는 plan.ts·rules.ts 그대로. */
export default function RuleTester({ propertyId, refreshKey = 0 }: { propertyId: string; refreshKey?: number }) {
  const supabase = useMemo(() => createClient(), []);

  const [property, setProperty] = useState<PropertyBits | null>(null);
  const [rules, setRules] = useState<AirbnbReplyRule[]>([]);
  const [food, setFood] = useState<FoodPlace[]>([]);
  const [groups, setGroups] = useState<FoodGroup[]>([]);
  const [groupItems, setGroupItems] = useState<FoodGroupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [guestName, setGuestName] = useState("민지");
  const [booked, setBooked] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ data: p }, { data: r }, { data: f }] = await Promise.all([
        supabase.from("properties").select("id, name, wifi_ssid, wifi_password, checkin_time, checkout_time, address").eq("id", propertyId).single(),
        supabase.from("airbnb_reply_rules").select("*").eq("property_id", propertyId).order("priority", { ascending: false }).order("created_at", { ascending: true }),
        supabase.from("food_places").select("*").eq("property_id", propertyId),
      ]);
      const { data: g } = await supabase.from("food_groups").select("*").eq("property_id", propertyId);
      const gids = ((g ?? []) as FoodGroup[]).map((x) => x.id);
      const { data: it } = gids.length ? await supabase.from("food_group_items").select("*").in("group_id", gids) : { data: [] };
      if (cancelled) return;
      setProperty((p as PropertyBits) ?? null);
      setRules((r as AirbnbReplyRule[]) ?? []);
      setFood((f as FoodPlace[]) ?? []);
      setGroups((g as FoodGroup[]) ?? []);
      setGroupItems((it as FoodGroupItem[]) ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, propertyId, refreshKey]);

  // 실제 발송과 같은 순서: 답할 규칙 고르기 → 이번 메시지 언어 감지 → 규칙마다 그 언어 답변.
  const plan = useMemo(() => {
    if (!message.trim()) return null;
    const p = planReply(message, rules as ReplyRule[]);
    const detected = detectLanguage(p.focus || message);
    return { ...p, detected, picked: p.matches.map((m) => ({ rule: m.rule, ...pickAnswerForLang(m.rule, detected) })) };
  }, [message, rules]);

  // 한국어가 아닌 답장이면 그룹 문구·메모를 번역해 실제 발송과 같게 보여 준다.
  const [translated, setTranslated] = useState<{ key: string; map: Map<string, string> } | null>(null);
  const need = useMemo(() => {
    const foreign = plan?.picked.filter((p) => p.answerLang !== "ko") ?? [];
    if (foreign.length === 0) return null;
    const lang = foreign[0].answerLang;
    const texts = [...new Set(foreign.filter((p) => p.answerLang === lang).flatMap((p) => groupTextsToTranslate(p.text, groups, groupItems, food)))];
    return texts.length ? { lang, texts, key: `${lang}|${texts.join("\u0000")}` } : null;
  }, [plan, groups, groupItems, food]);
  useEffect(() => {
    if (!need || translated?.key === need.key) return;
    let cancelled = false;
    fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ texts: need.texts, target: need.lang }) })
      .then((r) => r.json())
      .then((d: { translations?: string[] }) => {
        if (cancelled || !d.translations) return;
        setTranslated({ key: need.key, map: new Map(need.texts.map((t, i) => [t, d.translations![i]])) });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [need, translated?.key]);

  const result = useMemo(() => {
    if (!plan) return null;
    const texts = plan.picked.map(({ rule, text: template, answerLang }) => {
      const text = renderAnswer(template, {
        guestName: guestName.trim() || "게스트",
        propertyName: property?.name,
        checkIn: "2026-12-23",
        checkOut: "2026-12-27",
        checkinTime: property?.checkin_time,
        checkoutTime: property?.checkout_time,
        wifiSsid: property?.wifi_ssid,
        wifiPassword: property?.wifi_password,
        address: property?.address,
      });
      // 실제 발송과 같은 규칙: 예약 확정 게스트에게만 링크(장소 지도·규칙 사진)를 붙인다.
      const withFood = fillGroupVariables(fillFoodVariables(text, food.filter((x) => !x.hidden), answerLang, booked), groups, groupItems, food, answerLang, booked, translated?.map);
      return booked && typeof window !== "undefined" ? withPhotoLink(withFood, rule, window.location.origin, answerLang) : withFood;
    });
    const answerLang = plan.picked[0]?.answerLang ?? plan.detected;
    // 실제 발송과 같게 인사·번호·맺음말을 붙인다
    const text = composeReply(texts, answerLang, guestName.trim() || null);
    return { rules: plan.picked.map((p) => p.rule), unanswered: plan.unanswered, hold: plan.hold, text, detected: plan.detected, answerLang };
  }, [plan, property, guestName, food, groups, groupItems, booked, translated]);

  if (loading) return <div className="p-8 text-sm text-gray-500">불러오는 중...</div>;

  return (
    <div>

      <div className="mb-3 flex flex-wrap items-end gap-3">
        <div className="w-48">
          <Input label="게스트 이름" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
        </div>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1" role="radiogroup" aria-label="게스트 상태">
          {[
            { v: true, label: "예약 확정" },
            { v: false, label: "예약 전 문의" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              role="radio"
              aria-checked={booked === o.v}
              onClick={() => setBooked(o.v)}
              className={cn("rounded-md px-3 py-1.5 text-sm font-medium", booked === o.v ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900")}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      {!booked && <p className="mb-2 text-xs text-gray-400">예약 전 게스트에게는 에어비앤비가 링크를 막아 링크 없이 나갑니다.</p>}
      <Textarea label="게스트 메시지" placeholder="예) 혹시 와이파이 비밀번호가 뭔가요?" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />

      {result && (
        <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-b border-gray-100 px-4 py-3 text-sm">
            <dt className="text-gray-500">감지 언어</dt>
            <dd className="font-medium text-gray-900">{ANSWER_LANG_LABELS[result.detected]}</dd>
            <dt className="text-gray-500">매칭 규칙</dt>
            <dd className={cn("font-medium", result.rules.length ? "text-gray-900" : "text-gray-400")}>
              {result.rules.length ? result.rules.map((r) => r.name).join(" + ") : "없음"}
            </dd>
            {result.unanswered.length > 0 && (
              <>
                <dt className="text-gray-500">규칙 없는 질문</dt>
                <dd className="text-amber-700">
                  <ul className="space-y-0.5">
                    {result.unanswered.map((q) => (
                      <li key={q}>“{q}”</li>
                    ))}
                  </ul>
                  <p className="mt-1 text-xs text-gray-500">이런 질문이 섞이면 자동 발송 모드여도 보내지 않고 수신함에 확인 대기로 둡니다.</p>
                </dd>
              </>
            )}
            {result.hold && (
              <>
                <dt className="text-gray-500">자동 발송</dt>
                <dd className="text-amber-700">
                  안 함 · {result.hold}
                  <p className="mt-1 text-xs text-gray-500">질문이 없는 메시지라 키워드만으로 보내지 않고 수신함에 확인 대기로 둡니다.</p>
                </dd>
              </>
            )}
            {result.rules.length > 0 && (
              <>
                <dt className="text-gray-500">답변 언어</dt>
                <dd className="font-medium text-gray-900">
                  {ANSWER_LANG_LABELS[result.answerLang]}
                  {result.answerLang !== result.detected && <span className="ml-1 font-normal text-gray-400">({ANSWER_LANG_LABELS[result.detected]} 답변 없음)</span>}
                </dd>
              </>
            )}
          </dl>
          <div className="px-4 py-3">
            <p className="mb-1 text-xs text-gray-500">나갈 답변</p>
            {result.rules.length ? (
              <p className="whitespace-pre-wrap text-sm text-gray-900">{result.text}</p>
            ) : (
              <p className="text-sm text-gray-400">없음</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
