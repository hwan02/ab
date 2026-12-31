import { test } from "node:test";
import assert from "node:assert/strict";
import { isSafeStoragePath, rewriteStorageLinks, storagePathFromUrl } from "./photoLink.ts";
import { withPhotoLink } from "./rules.ts";

const SB = "https://abc.supabase.co";
const PFX = `${SB}/storage/v1/object/public/property-photos/`;

test("저장소 사진 주소를 포포톡 /p/ 주소로 바꾼다", () => {
  const text = `사진: ${PFX}u1/1798-beam-zh.png 끝`;
  assert.equal(rewriteStorageLinks(text, "https://popotalk.vercel.app", SB), "사진: https://popotalk.vercel.app/p/u1/1798-beam-zh.png 끝");
});

test("다른 버킷·다른 주소는 그대로 둔다", () => {
  const text = `${SB}/storage/v1/object/public/other/a.png https://example.com/a.png`;
  assert.equal(rewriteStorageLinks(text, "https://popotalk.vercel.app", SB), text);
});

test("저장소 경로 검사: 상위 폴더 이동과 이상한 글자는 막는다", () => {
  assert.equal(isSafeStoragePath("u1/1798-a.png"), true);
  assert.equal(isSafeStoragePath("../secret"), false);
  assert.equal(isSafeStoragePath("u1/../x.png"), false);
  assert.equal(isSafeStoragePath("u1//x.png"), false);
  assert.equal(isSafeStoragePath("https://evil.com/x.png"), false);
  assert.equal(storagePathFromUrl(`${PFX}u1/a.png?x=1`, SB), "u1/a.png");
  assert.equal(storagePathFromUrl("https://evil.com/storage/v1/object/public/property-photos/a.png", SB), null);
});

test("규칙 사진 링크는 포포톡 /r/<id>?lang= 주소", () => {
  const out = withPhotoLink("안내", { id: "r1", photo_url: `${PFX}a.png` }, "https://popotalk.vercel.app/", "zh");
  assert.equal(out, "안내\n\n照片: https://popotalk.vercel.app/r/r1?lang=zh");
  assert.ok(!out.includes("supabase.co"));
});

test("환경변수 끝에 줄바꿈·빗금이 있어도 같은 저장소로 본다", () => {
  assert.equal(storagePathFromUrl(`${PFX}u1/a.png`, `${SB}/\n`), "u1/a.png");
});

test("영상 주소는 포포톡 /v/ 주소로 바꾼다", () => {
  assert.equal(rewriteStorageLinks(`영상: ${PFX}u1/1798-warehouse.mp4`, "https://popotalk.vercel.app", SB), "영상: https://popotalk.vercel.app/v/u1/1798-warehouse.mp4");
});
