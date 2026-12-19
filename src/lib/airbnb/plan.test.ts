import { test } from "node:test";
import assert from "node:assert/strict";
import { guestMessages, isCourtesy, isHostOnly, isQuestion, lastSender, planReply, sentences } from "./plan.ts";
import type { ReplyRule } from "./rules.ts";

const rule = (id: string, keywords: string[], priority = 0): ReplyRule => ({
  id,
  property_id: "p",
  name: id,
  keywords,
  answer: id,
  answer_en: null,
  priority,
  enabled: true,
});

const RULES: ReplyRule[] = [
  rule("pickup", ["픽업", "機場接送", "pickup"], 11),
  rule("wifi", ["와이파이", "wifi"], 10),
  rule("luggage", ["짐", "luggage", "캐리어", "行李"], 9),
  rule("checkin", ["체크인", "check in"], 8),
  rule("checkout", ["체크아웃", "check out", "退房"], 8),
  rule("address", ["주소", "address"], 7),
  rule("dryer", ["드라이기", "吹風機"], 7),
  rule("bus", ["버스", "bus"], 6),
  rule("stairs", ["계단", "엘리베이터", "stairs", "elevator"], 6),
  rule("bath", ["화장실", "욕실", "廁所"], 6),
  rule("heat", ["난방", "따뜻", "추워", "heating", "cold", "暖氣", "地暖"], 6),
  rule("thanks", ["감사합니다", "감사해요", "thank", "thanks", "okay", "알겠습니다"], -4),
  rule("hello", ["안녕하세요", "hello"], -5),
];

const TRANSLATED = (ko: string, original: string) => `${ko}\n\n원문에서 자동 번역된 메시지:\n\n${original}`;
const BATCH = (...messages: string[]) => messages.join("\n\nKATE\n\n예약자\n\n");
const ids = (text: string) => planReply(text, RULES).matches.map((m) => m.rule.id);

test("guestMessages: 묶음 메일을 메시지별로 나누고 반응은 뺀다", () => {
  assert.deepEqual(guestMessages(BATCH("알겠습니다", "짐 맡겨도 될까요?")), ["알겠습니다", "짐 맡겨도 될까요?"]);
  assert.deepEqual(guestMessages(BATCH("우아 숙소 예뻐요", "'안녕하세요, 예약 감사합니다'에 반응(❤️)했습니다.")), ["우아 숙소 예뻐요"]);
  assert.deepEqual(guestMessages("'체크인 안내'에 반응(😊)했습니다."), []);
});

test("sentences: 메일 줄바꿈은 잇고 번호 목록·짧은 줄·문장 부호에서 끊는다", () => {
  assert.deepEqual(sentences("1、請問廁所都是在房間內嗎\n2、吹風機有幾台\n3、有地暖還是暖氣嗎？￼\n謝謝您的回答"), [
    "請問廁所都是在房間內嗎",
    "吹風機有幾台",
    "有地暖還是暖氣嗎？",
    "謝謝您的回答",
  ]);
  assert.deepEqual(sentences("Hello is there any bus stop nearby as the subway is 16 minutes away? Can I have the address so I can\ncheck the location? Thankyou"), [
    "Hello is there any bus stop nearby as the subway is 16 minutes away?",
    "Can I have the address so I can check the location?",
    "Thankyou",
  ]);
  assert.deepEqual(sentences("네\n후기에 사진을 추가해야 하나요??"), ["네", "후기에 사진을 추가해야 하나요??"]);
  assert.deepEqual(sentences("역까지 2.5km 정도예요. 괜찮아요"), ["역까지 2.5km 정도예요.", "괜찮아요"]);
});

test("인사 문장과 질문 문장을 가른다", () => {
  for (const s of ["안녕하세요?", "감사합니다 😀", "Hi Seunghwan, how are you?", "好的～谢谢啦🥰", "Noted. Thankyou so much", "네, 알겠습니다 ~ 감사합니다 🥰"]) {
    assert.equal(isCourtesy(s), true, s);
    assert.equal(isQuestion(s), false, s);
  }
  for (const s of ["체크인 시간을 12시로 앞당길 수 있나요", "주차 가능한지 알려주세요", "Can I have the address", "房子附近有便利店吗", "近くに駅はありますか", "Okay, can we bring a pet?"]) {
    assert.equal(isQuestion(s), true, s);
  }
  for (const s of ["아마 4-5시 사이 입실할것 같습니다!", "I can pay for them", "예약 확정 메일 받았습니다."]) {
    assert.equal(isQuestion(s), false, s);
  }
});

test("질문이 여러 개면 질문 순서대로 규칙을 모두 고른다", () => {
  assert.deepEqual(ids("1、請問廁所都是在房間內嗎\n2、吹風機有幾台\n3、有地暖還是暖氣嗎？\n謝謝您的回答"), ["bath", "dryer", "heat"]);
  assert.deepEqual(ids("와이파이 비번이 뭐예요?\n그리고 주소도 알려주세요. 감사합니다!"), ["wifi", "address"]);
  // 번역 메시지: 한국어 번역에서 고른다
  assert.deepEqual(
    ids(TRANSLATED("근처에 버스 정류장이 있나요? 주소를 알려주실 수 있나요? 감사합니다", "Is there any bus stop nearby? Can I have the address? Thankyou")),
    ["bus", "address"]
  );
  // 한 문장에 질문 두 개가 접속어로 이어진 경우
  assert.deepEqual(ids("你好，請問有提供機場接送服務與行李寄放服務嗎？"), ["pickup", "luggage"]);
  assert.deepEqual(ids("Can we check in early and is there an elevator?"), ["checkin", "stairs"]);
  // 접속어 뒤가 질문이 아니면 문장 통째로 하나
  assert.deepEqual(ids("我和朋友可以提前check in吗"), ["checkin"]);
  // 한 질문에 키워드가 여럿 걸려도 답은 하나
  assert.deepEqual(ids("캐리어가 큰데 엘리베이터 없이 계단으로 올라가기 힘들까요?"), ["luggage"]);
});

test("질문 끝의 감사 인사로 감사 답을 보내지 않는다", () => {
  const p = planReply("혹시 수건을 더 받을 수 있을까요? 감사합니다", RULES);
  assert.deepEqual(p.matches, []);
  assert.deepEqual(p.unanswered, ["혹시 수건을 더 받을 수 있을까요?"]);
  // okay·hello 같은 인사 키워드만으로는 질문의 답이 되지 않는다
  assert.deepEqual(planReply("Okay, can we bring a pet?", RULES).unanswered, ["Okay, can we bring a pet?"]);
});

test("규칙 있는 질문과 없는 질문이 섞이면 있는 것만 답하고 없는 것을 돌려준다", () => {
  const p = planReply("와이파이 비번 알려주세요. 그리고 수건 더 주실 수 있나요?", RULES);
  assert.deepEqual(p.matches.map((m) => m.rule.id), ["wifi"]);
  assert.deepEqual(p.unanswered, ["그리고 수건 더 주실 수 있나요?"]);
});

test("질문이 없으면 전처럼 가장 잘 맞는 규칙 하나", () => {
  assert.deepEqual(ids("감사합니다 😀"), ["thanks"]);
  assert.deepEqual(ids("안녕하세요?"), ["hello"]);
  assert.deepEqual(ids("네에 ㅎㅎ 아마 4-5시 사이 체크인할 것 같습니다!"), ["checkin"]);
  assert.deepEqual(ids("이미지가 전송됨"), []);
});

test("질문 없는 감사 메시지에 문장 속 낱말로 안내문을 보내지 않는다 (2026-12-19 사고)", () => {
  const trisha = TRANSLATED(
    "안녕하세요! 네, 매우 따뜻하게 잤습니다! 걱정해주시고 도움을 주셔서 대단히 감사합니다☺️\n그리고 새 거울을 주셔서 감사합니다! 방금 택배를 봤는데 지금 열어 볼게요.\n도움을 주셔서 정말 감사합니다!",
    "Hello! Yes we slept very warmly! Thank you so much for your\nworry and your help☺️\nAnd thank you for the new mirror! We just saw the package\nand I’ll open it now.\nI really appreciate all your help!"
  );
  const p = planReply(trisha, RULES);
  assert.deepEqual(p.matches.map((m) => m.rule.id), ["thanks"]);
  assert.equal(p.hold, undefined);
});

test("질문 없이 인사말 아닌 키워드로만 걸리면 hold 를 달아 자동 발송하지 않는다", () => {
  const p = planReply("방이 좀 추워서 담요 덮고 잤어요", RULES);
  assert.deepEqual(p.matches.map((m) => m.rule.id), ["heat"]);
  assert.ok(p.hold);
  assert.equal(planReply("안녕하세요?", RULES).hold, undefined);
  // 질문이면 지금처럼 답한다
  assert.equal(planReply("난방은 어떻게 켜나요?", RULES).hold, undefined);
});

test("묶음 메일: 끝이 맞장구면 앞 질문은 이미 답한 것으로 본다", () => {
  assert.deepEqual(ids(BATCH("알겠습니다", "짐을 먼저 맡겨도 될까요?", "알겠습니다")), ["thanks"]);
  assert.deepEqual(ids(BATCH("체크아웃이 완료되었습니다.", "감사합니다.")), ["thanks"]);
  assert.deepEqual(
    ids(BATCH(TRANSLATED("큰 짐이 있으면 2층까지 힘들까요?", "Is it hard with big luggage?"), TRANSLATED("알겠습니다. 정말 감사합니다", "Noted. Thankyou so much"))),
    ["thanks"]
  );
});

test("묶음 메일: 중간 맞장구나 '네, …'로 시작하는 메시지 앞은 답한 것으로 본다", () => {
  assert.deepEqual(ids(BATCH("알겠습니다", "와이파이 비번 뭐예요?", "주소도 알려주세요")), ["wifi", "address"]);
  assert.deepEqual(ids(BATCH("조금 늦게 체크아웃해도 될까요?", "네\n짐 어디에 두면 되나요?")), ["luggage"]);
  // 맞장구 없이 이어 보낸 질문은 모두 답한다
  assert.deepEqual(ids(BATCH("와이파이 비번 뭐예요?", "주소도 알려주세요")), ["wifi", "address"]);
  // 반응 메시지는 빼고 본다
  assert.deepEqual(ids(BATCH("감사해요 숙소가 넘 예뻐요", "'예약 감사합니다'에 반응(❤️)했습니다.")), ["thanks"]);
});

test("공동 호스트 메일: 다른 호스트가 보낸 메시지 뒤의 게스트 메시지만 답한다", () => {
  const HOST = (text: string) => `YEON\n\n호스트\n\n${text}`;
  // 호스트 메시지만 온 메일: 답할 것 없음
  assert.deepEqual(guestMessages(HOST("3층에 있습니다.")), []);
  assert.equal(lastSender(HOST("3층에 있습니다.")), "host");
  assert.deepEqual(planReply(HOST("주소는 능동로7길입니다. 와이파이는 체크인 전에 보내드려요"), RULES).matches, []);
  // 게스트 질문 → 호스트 답 → 게스트 질문: 마지막 질문만
  const mixed = `와이파이 비번 뭐예요?\n\nYEON\n\n호스트\n\n체크인 전에 보내드려요\n\nKATE\n\n예약자\n\n주소도 알려주세요`;
  assert.deepEqual(guestMessages(mixed), ["주소도 알려주세요"]);
  assert.deepEqual(ids(mixed), ["address"]);
  assert.equal(lastSender(mixed), "guest");
  // 게스트 질문 뒤에 호스트가 답한 메일: 답할 것 없음
  assert.deepEqual(ids(`와이파이 비번 뭐예요?\n\nYEON\n\n호스트\n\n체크인 전에 보내드려요`), []);
});

test("isHostOnly: 호스트가 보낸 메시지만 든 메일", () => {
  assert.equal(isHostOnly("YEON\n\n호스트\n\n네 감사해요^^"), true);
  assert.equal(isHostOnly("YEON\n\n호스트\n\n3층이에요\n\nYEON\n\n호스트\n\n엘리베이터는 없어요"), true);
  assert.equal(isHostOnly("엘리베이터 있나요?\n\nYEON\n\n호스트\n\n없어요"), false);
  assert.equal(isHostOnly("엘리베이터 있나요?"), false);
  assert.equal(isHostOnly(null), false);
});

test("질문 없는 감사 메시지는 social 로 표시한다", () => {
  assert.equal(planReply("새 거울 고마워요! 따뜻하게 잘 잤어요", RULES).social, true);
  assert.equal(planReply("난방은 어떻게 켜나요?", RULES).social, undefined);
});
