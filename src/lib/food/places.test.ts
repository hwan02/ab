import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, fillFoodVariables, hoursNote, isBreakfast, isLateNight, renderFoodList, walkMinutes, type FoodPlace, type GPlace } from "./places.ts";

const pt = (day: number, hour: number, minute = 0) => ({ day, hour, minute });
const place = (id: string, over: Partial<GPlace> = {}): GPlace => ({
  id,
  displayName: { text: id },
  rating: 4.5,
  userRatingCount: 100,
  location: { latitude: 37.5665, longitude: 126.932 },
  businessStatus: "OPERATIONAL",
  ...over,
});

test("영업시간: 자정 넘는 마감은 야식, 9시 이전 오픈은 아침, 24시간은 둘 다", () => {
  const night = place("n", { regularOpeningHours: { periods: [{ open: pt(1, 18), close: pt(2, 2) }] } });
  const day = place("d", { regularOpeningHours: { periods: [{ open: pt(1, 11), close: pt(1, 21) }] } });
  const morning = place("m", { regularOpeningHours: { periods: [{ open: pt(1, 7), close: pt(1, 15) }] } });
  const allday = place("a", { regularOpeningHours: { periods: [{ open: pt(0, 0) }] } });
  assert.equal(isLateNight(night), true);
  assert.equal(isLateNight(day), false);
  assert.equal(isBreakfast(morning), true);
  assert.equal(isBreakfast(day), false);
  assert.equal(isLateNight(allday), true);
  assert.equal(isBreakfast(allday), true);
  assert.deepEqual(hoursNote(night, "latenight"), { ko: "18:00-02:00", en: "18:00-02:00" });
  assert.deepEqual(hoursNote(morning, "breakfast"), { ko: "07:00-15:00", en: "07:00-15:00" });
  assert.deepEqual(hoursNote(allday, "latenight"), { ko: "24시간", en: "Open 24h" });
});

test("시간 표기: 오픈-마감, 자정은 24:00, 요일별로 다르면 가장 흔한 시간대", () => {
  const p = (periods: { open: ReturnType<typeof pt>; close?: ReturnType<typeof pt> }[]) => place("x", { regularOpeningHours: { periods } });
  assert.equal(hoursNote(p([{ open: pt(1, 17), close: pt(2, 0) }])).ko, "17:00-24:00");
  assert.equal(hoursNote(p([{ open: pt(1, 11, 30), close: pt(1, 22, 30) }])).ko, "11:30-22:30");
  assert.equal(
    hoursNote(p([{ open: pt(1, 11), close: pt(1, 21) }, { open: pt(2, 11), close: pt(2, 21) }, { open: pt(6, 10), close: pt(6, 23) }])).ko,
    "11:00-21:00"
  );
  assert.equal(hoursNote(p([{ open: pt(1, 11), close: pt(2, 10) }])).ko, "11:00-익일 10:00");
  // 브레이크 타임: 12-15, 17-24 → 12:00-24:00
  assert.equal(hoursNote(p([{ open: pt(1, 12), close: pt(1, 15) }, { open: pt(1, 17), close: pt(2, 0) }])).ko, "12:00-24:00");
});

test("cleanName 은 '|' 로 이은 다국어 이름에서 첫 이름만", async () => {
  const { cleanName } = await import("./places.ts");
  assert.equal(cleanName("연남동 히포 브런치하우스 | Yeonnam Brunch Cafe Hippo | 延南洞早午餐"), "연남동 히포 브런치하우스");
  assert.equal(cleanName("White Rabbit"), "White Rabbit");
});

test("walkMinutes 는 직선거리에 골목 보정을 해 분으로", () => {
  const m = walkMinutes({ lat: 37.5665, lng: 126.932 }, { latitude: 37.5665, longitude: 126.9408 });
  assert.ok(m >= 10 && m <= 14, `got ${m}`);
});

test("classify: 리뷰 적은 곳·폐업 제외, 상황별 평점순, 영어 이름", () => {
  const results = {
    restaurant: [
      place("good", { rating: 4.7, userRatingCount: 500, regularOpeningHours: { periods: [{ open: pt(1, 17), close: pt(2, 1) }] } }),
      place("few", { userRatingCount: 3 }),
      place("closed", { businessStatus: "CLOSED_PERMANENTLY" }),
    ],
    korean: [place("kimchi", { rating: 4.2, userRatingCount: 80, regularOpeningHours: { periods: [{ open: pt(1, 7), close: pt(1, 14) }] } })],
    cafe: [place("cafe1")],
    bar: [],
  };
  const out = classify(results, new Map([["good", "Good Place"]]), { lat: 37.5665, lng: 126.932 });
  const by = (s: string) => out.filter((p) => p.situation === s).map((p) => p.google_place_id);
  assert.deepEqual(by("best"), ["good", "kimchi"]);
  assert.deepEqual(by("korean"), ["kimchi"]);
  assert.deepEqual(by("latenight"), ["good"]);
  assert.deepEqual(by("breakfast"), ["kimchi"]);
  assert.deepEqual(by("cafe"), ["cafe1"]);
  assert.equal(out.find((p) => p.google_place_id === "good")?.name_en, "Good Place");
});

const fp = (over: Partial<FoodPlace>): FoodPlace => ({
  situation: "latenight",
  google_place_id: null,
  name: "포차",
  name_en: "Pocha",
  category: null,
  walk_minutes: 5,
  rating: 4.4,
  rating_count: 100,
  hours_note: "새벽 2시까지",
  hours_note_en: "Until 2am",
  maps_url: "https://maps.google.com/x",
  note: null,
  sort_order: 0,
  hidden: false,
  ...over,
});

test("renderFoodList: 숨긴 곳 제외, 순서대로, 언어별, 링크 없음", () => {
  const list = [fp({ name: "B", name_en: "B-en", sort_order: 1 }), fp({ name: "A", sort_order: 0, note: "줄 김" }), fp({ name: "X", hidden: true })];
  assert.equal(renderFoodList(list, "ko"), "1. A\n   🚶 도보 5분 · ⭐ 4.4 · 🕒 새벽 2시까지\n   💬 줄 김\n\n2. B\n   🚶 도보 5분 · ⭐ 4.4 · 🕒 새벽 2시까지");
  assert.equal(renderFoodList(list, "en"), "1. Pocha\n   🚶 5 min walk · ⭐ 4.4 · 🕒 Until 2am\n\n2. B-en\n   🚶 5 min walk · ⭐ 4.4 · 🕒 Until 2am");
  assert.doesNotMatch(renderFoodList(list, "ko"), /https?:/);
});

test("fillFoodVariables: {맛집:야식} 을 목록으로, 모르는 상황·빈 목록은 지운다", () => {
  const places = [fp({ name: "A" })];
  assert.equal(fillFoodVariables("야식 추천드려요!\n{맛집:야식}", places, "ko"), "야식 추천드려요!\n1. A\n   🚶 도보 5분 · ⭐ 4.4 · 🕒 새벽 2시까지");
  assert.equal(fillFoodVariables("추천\n{맛집:카페}", places, "ko"), "추천");
  assert.equal(fillFoodVariables("추천 {맛집:없는상황}", places, "ko"), "추천");
});

test("renderFoodList/fillFoodVariables: links=true 면 지도 링크를 줄 아래에", () => {
  const list = [fp({ name: "A", maps_url: "https://maps.google.com/a" })];
  assert.equal(renderFoodList(list, "ko", 5, true), "1. A\n   🚶 도보 5분 · ⭐ 4.4 · 🕒 새벽 2시까지\n   📍 https://maps.google.com/a");
  assert.match(fillFoodVariables("{맛집:야식}", list, "ko", true), /maps\.google\.com\/a/);
  assert.doesNotMatch(fillFoodVariables("{맛집:야식}", list, "ko"), /https?:/);
});

test("renderFoodList: links 가 사이트 주소면 짧은 지도 링크", () => {
  const list = [fp({ id: "11111111-2222-3333-4444-555555555555", name: "A" })];
  assert.equal(renderFoodList(list, "ko", 5, "https://popotalk.vercel.app/"), "1. A\n   🚶 도보 5분 · ⭐ 4.4 · 🕒 새벽 2시까지\n   📍 https://popotalk.vercel.app/m/11111111-2222-3333-4444-555555555555");
});

test("cleanMapsUrl: cid 만 남겨 짧게", async () => {
  const { cleanMapsUrl } = await import("./places.ts");
  assert.equal(cleanMapsUrl("https://maps.google.com/?cid=11344157141254174701&g_mp=Cilnb29n"), "https://maps.google.com/?cid=11344157141254174701");
  assert.equal(cleanMapsUrl(null), null);
  assert.equal(renderFoodList([fp({ name: "A", maps_url: "https://maps.google.com/?cid=1&g_mp=x" })], "ko", 5, true), "1. A\n   🚶 도보 5분 · ⭐ 4.4 · 🕒 새벽 2시까지\n   📍 https://maps.google.com/?cid=1");
});

test("다국어 목록: 중국어·일본어 라벨, 영어+한글 이름, 익일·24시간 표기", async () => {
  const { localizeHours } = await import("./places.ts");
  assert.equal(localizeHours("11:00-익일 10:00", "en"), "11:00-10:00 (next day)");
  assert.equal(localizeHours("11:00-익일 10:00", "zh"), "11:00-次日10:00");
  assert.equal(localizeHours("11:00-익일 10:00", "ja"), "11:00-翌10:00");
  assert.equal(localizeHours("11:00-익일 10:00", "ko"), "11:00-익일 10:00");
  assert.equal(localizeHours("24시간", "zh"), "24小时");
  assert.equal(localizeHours("12:00-24:00", "zh"), "12:00-24:00");
  const list = [fp({ name: "새마을식당", name_en: "Saemaul", hours_note: "11:00-익일 10:00", hours_note_en: "11:00-익일 10:00", note: "줄 김" })];
  assert.equal(renderFoodList(list, "zh"), "1. Saemaul (새마을식당)\n   🚶 步行5分钟 · ⭐ 4.4 · 🕒 11:00-次日10:00");
  assert.equal(renderFoodList(list, "ja", 5, false, new Map([["줄 김", "行列あり"]])), "1. Saemaul (새마을식당)\n   🚶 徒歩5分 · ⭐ 4.4 · 🕒 11:00-翌10:00\n   💬 行列あり");
  assert.equal(renderFoodList(list, "en"), "1. Saemaul\n   🚶 5 min walk · ⭐ 4.4 · 🕒 11:00-10:00 (next day)");
});

test("hoursNote: 영어 칸에는 익일 대신 (next day)", () => {
  const p = place("x", { regularOpeningHours: { periods: [{ open: pt(1, 11), close: pt(2, 10) }] } });
  assert.deepEqual(hoursNote(p), { ko: "11:00-익일 10:00", en: "11:00-10:00 (next day)" });
});
