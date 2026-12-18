import { test } from "node:test";
import assert from "node:assert/strict";
import { composeReply, displayGuestName } from "./compose.ts";

test("답 하나: 인사 + 답 + 맺음말", () => {
  assert.equal(
    composeReply(["와이파이 이름은 POPO, 비밀번호는 1234 예요 :)"], "ko", "민지"),
    "민지님, 안녕하세요 :)\n\n와이파이 이름은 POPO, 비밀번호는 1234 예요.\n\n더 궁금한 점 있으시면 편하게 말씀해 주세요!"
  );
  assert.equal(composeReply(["The Wi-Fi is POPO."], "en", "KATHERINE"), "Hi Katherine! 😊\n\nThe Wi-Fi is POPO.\n\nIf you have any other questions, just let us know!");
});

test("답 여럿: 번호를 붙여 문단을 나눈다", () => {
  assert.equal(composeReply(["체크인은 4시예요.", "짐 보관은 무료예요."], "ko", null), "안녕하세요 :)\n\n1️⃣ 체크인은 4시예요.\n\n2️⃣ 짐 보관은 무료예요.\n\n더 궁금한 점 있으시면 편하게 말씀해 주세요!");
});

test("이미 인사로 시작하거나 맺음말로 끝나면 덧붙이지 않는다", () => {
  assert.equal(composeReply(["안녕하세요 민지님! 궁금한 점이 있으시면 편하게 물어봐 주세요."], "ko", "민지"), "안녕하세요 민지님! 궁금한 점이 있으시면 편하게 물어봐 주세요.");
  assert.equal(composeReply(["도착 시간을 알려주시면 안내해 드릴게요."], "ko", "민지"), "민지님, 안녕하세요 :)\n\n도착 시간을 알려주시면 안내해 드릴게요.");
});

test("감사 인사 답 하나는 그대로", () => {
  assert.equal(composeReply(["저도 감사합니다 :) 즐거운 여행 되세요!"], "ko", "민지"), "저도 감사합니다 :) 즐거운 여행 되세요!");
  assert.equal(composeReply([], "ko", "민지"), "");
});

test(":)는 한 통에 한 번만 (나머지는 마침표로)", () => {
  assert.equal(
    composeReply(["체크인은 4시예요 :) 늦게 오셔도 돼요.", "네, 짐 보관은 무료예요 :)\n걱정 마세요! :)"], "ko", "민지"),
    "민지님, 안녕하세요 :)\n\n1️⃣ 체크인은 4시예요. 늦게 오셔도 돼요.\n\n2️⃣ 네, 짐 보관은 무료예요.\n걱정 마세요!\n\n더 궁금한 점 있으시면 편하게 말씀해 주세요!"
  );
  // 답이 인사로 시작하면 그 인사의 :) 하나만 남긴다.
  assert.equal(composeReply(["지훈님 안녕하세요 :)\n와이파이는 POPO예요 :)"], "ko", "지훈"), "지훈님 안녕하세요 :)\n와이파이는 POPO예요.\n\n더 궁금한 점 있으시면 편하게 말씀해 주세요!");
});

test("displayGuestName: 대문자 영문 이름은 첫 글자만 대문자", () => {
  assert.equal(displayGuestName("CUT MEUTHIA"), "Cut Meuthia");
  assert.equal(displayGuestName("一琳"), "一琳");
  assert.equal(displayGuestName("Emma"), "Emma");
  assert.equal(displayGuestName("  "), null);
});
