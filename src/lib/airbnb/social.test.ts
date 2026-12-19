import { test } from "node:test";
import assert from "node:assert/strict";
import { acceptableSocialReply, socialPrompt } from "./social.ts";

test("socialPrompt: 앞 대화와 마지막 메시지를 넣는다", () => {
  const p = socialPrompt("Thank you for the new mirror!", [{ from: "guest", text: "The vanity light doesn't work" }, { from: "host", text: "I'll send a new mirror" }], "en", "Trisha");
  assert.match(p, /\[Guest\] The vanity light/);
  assert.match(p, /\[Host\] I'll send a new mirror/);
  assert.match(p, /Reply language: English/);
});

test("acceptableSocialReply: 비었거나 길거나 링크가 있으면 쓰지 않는다", () => {
  assert.ok(acceptableSocialReply("So glad you slept warm! Hope the new mirror works well 😊"));
  assert.ok(!acceptableSocialReply(""));
  assert.ok(!acceptableSocialReply("See https://example.com"));
  assert.ok(!acceptableSocialReply("x".repeat(401)));
});
