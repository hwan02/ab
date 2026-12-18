import { test } from "node:test";
import assert from "node:assert/strict";
import { fillGroupVariables, groupRule, renderGroup, reorder, type FoodGroup, type FoodGroupItem } from "./groups.ts";
import type { FoodPlace } from "./places.ts";

const place = (id: string, name: string, over: Partial<FoodPlace> = {}): FoodPlace => ({
  id,
  situation: "best",
  google_place_id: id,
  name,
  name_en: `${name}-en`,
  category: null,
  walk_minutes: 5,
  rating: 4.5,
  rating_count: 100,
  hours_note: null,
  hours_note_en: null,
  maps_url: `https://maps/${id}`,
  note: null,
  sort_order: 0,
  hidden: false,
  ...over,
});

const group: FoodGroup = { id: "g1", property_id: "p", name: "비 오는 날", intro: "비 오는 날엔 실내가 좋아요!", keywords: ["비", "rain"], sort_order: 0 };
const items: FoodGroupItem[] = [
  { id: "i2", group_id: "g1", food_place_id: "b", note: null, sort_order: 1 },
  { id: "i1", group_id: "g1", food_place_id: "a", note: "고양이 카페", sort_order: 0 },
];
const places = [place("a", "A카페"), place("b", "B서점")];

test("renderGroup: 문구 + 순서대로, 항목 메모 우선", () => {
  assert.equal(renderGroup(group, items, places, "ko"), "비 오는 날엔 실내가 좋아요!\n\n1. A카페\n   🚶 도보 5분 · ⭐ 4.5\n   💬 고양이 카페\n\n2. B서점\n   🚶 도보 5분 · ⭐ 4.5");
});

test("renderGroup: 영어는 영어 이름, 문구는 한국어일 때만", () => {
  assert.equal(renderGroup(group, items, places, "en"), "1. A카페-en\n   🚶 5 min walk · ⭐ 4.5\n\n2. B서점-en\n   🚶 5 min walk · ⭐ 4.5");
});

test("fillGroupVariables: {장소:그룹} 치환, 없는 그룹은 지움, links 는 지도 링크", () => {
  assert.match(fillGroupVariables("{장소:비 오는 날}", [group], items, places, "ko"), /^비 오는 날엔/);
  assert.equal(fillGroupVariables("안내\n{장소:없음}", [group], items, places, "ko"), "안내");
  assert.match(fillGroupVariables("{장소:비 오는 날}", [group], items, places, "ko", true), /https:\/\/maps\/a/);
});

test("groupRule: 키워드 없으면 꺼진 규칙", () => {
  assert.deepEqual(groupRule(group), { property_id: "p", food_group_id: "g1", name: "장소 · 비 오는 날", keywords: ["비", "rain"], answer: "{장소:비 오는 날}", enabled: true });
  assert.equal(groupRule({ ...group, keywords: [] }).enabled, false);
});

test("reorder: 드래그한 항목을 새 위치로", () => {
  const list = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(reorder(list, "c", 0).map((x) => x.id), ["c", "a", "b"]);
  assert.deepEqual(reorder(list, "a", 2).map((x) => x.id), ["b", "c", "a"]);
  assert.deepEqual(reorder(list, "zz", 0), list);
});

test("renderGroup: 다른 언어는 번역된 문구·메모를 쓰고, 번역이 없으면 문구를 뺀다", async () => {
  const { renderGroup: rg, groupTextsToTranslate } = await import("./groups.ts");
  const g = { id: "g", property_id: "p", name: "맛집", intro: "근처 맛집이에요!", keywords: [], sort_order: 0 };
  const items = [{ id: "i", group_id: "g", food_place_id: "f", note: "줄 김", sort_order: 0 }];
  const places = [{ id: "f", situation: "best", google_place_id: null, name: "포차", name_en: "Pocha", category: null, walk_minutes: 5, rating: 4.4, rating_count: 1, hours_note: null, hours_note_en: null, maps_url: null, note: null, sort_order: 0, hidden: false }] as never;
  assert.deepEqual(groupTextsToTranslate("{장소:맛집}", [g], items, places), ["근처 맛집이에요!", "줄 김"]);
  const zh = new Map([["근처 맛집이에요!", "附近的美食！"], ["줄 김", "排队长"]]);
  assert.equal(rg(g, items, places, "zh", false, zh), "附近的美食！\n\n1. Pocha (포차)\n   🚶 步行5分钟 · ⭐ 4.4\n   💬 排队长");
  assert.equal(rg(g, items, places, "zh"), "1. Pocha (포차)\n   🚶 步行5分钟 · ⭐ 4.4");
  assert.equal(rg(g, items, places, "ko"), "근처 맛집이에요!\n\n1. 포차\n   🚶 도보 5분 · ⭐ 4.4\n   💬 줄 김");
});
