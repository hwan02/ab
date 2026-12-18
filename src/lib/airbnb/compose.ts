/**
 * 규칙 답변 여러 개를 게스트에게 보낼 답장 한 통으로 묶는다. 순수 함수라 서버 동기화와 미리보기가 같이 쓴다.
 *
 *   Emma님, 안녕하세요 :)          ← 인사(게스트 이름). 답이 이미 인사로 시작하면 넣지 않는다.
 *
 *   1️⃣ 체크인은 오후 4시부터예요…   ← 답이 둘 이상이면 번호를 붙여 문단을 나눈다.
 *
 *   2️⃣ 네, 짐 보관은 무료예요…
 *
 *   더 궁금한 점 있으시면 편하게 말씀해 주세요!   ← 맺음말. 답이 이미 그런 말로 끝나면 넣지 않는다.
 *
 * 감사·인사 답장 하나만 나갈 때는 그대로 보낸다(“저도 감사합니다 :)” 앞에 인사를 붙이면 어색하다).
 */

import type { AnswerLang } from "./rules.ts";

const GREETING: Record<AnswerLang, (name: string | null) => string> = {
  ko: (n) => (n ? `${n}님, 안녕하세요 :)` : "안녕하세요 :)"),
  en: (n) => (n ? `Hi ${n}! 😊` : "Hi there! 😊"),
  zh: (n) => (n ? `${n}您好 :)` : "您好 :)"),
  ja: (n) => (n ? `${n}さん、こんにちは :)` : "こんにちは :)"),
};

const CLOSING: Record<AnswerLang, string> = {
  ko: "더 궁금한 점 있으시면 편하게 말씀해 주세요!",
  en: "If you have any other questions, just let us know!",
  zh: "还有其他问题的话，随时告诉我们哦！",
  ja: "ほかにも気になることがあれば、気軽に聞いてくださいね！",
};

const NUMBERS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"];

/** 답이 인사로 시작하는지. 그러면 따로 인사를 붙이지 않는다. */
const STARTS_WITH_GREETING = /^\s*(?:\S{1,20}\s*님[,!]?\s*)?(?:안녕|반갑|hi\b|hello|hey|dear|你好|您好|こんにちは|こんばんは)/i;

/** 감사·인사만 하는 답. 이것 하나만 나갈 때는 앞뒤를 붙이지 않는다. */
const SOCIAL_ANSWER = /^\s*(?:저도\s*감사|감사|고맙|천만에|thank|you'?re welcome|谢谢|謝謝|不客气|ありがとう|こちらこそ)/i;

/** 답 끝부분에 이미 “더 물어보세요” 같은 맺음말이 있는지. */
const HAS_CLOSING = /궁금|말씀|연락|알려\s*주|문의|물어|let us know|feel free|any (?:other )?questions|ask us|contact us|随时|告诉我们|联系|問い合わせ|お気軽|気軽に|聞いて|ご連絡|教えて/i;

/** 게스트 이름: 메일에 대문자로 오는 영문 이름("KATHERINE", "CUT MEUTHIA")은 첫 글자만 대문자로. */
export function displayGuestName(name: string | null | undefined): string | null {
  const n = name?.trim();
  if (!n || n === "게스트") return null;
  if (/^[A-Z][A-Z' -]+$/.test(n)) return n.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
  return n;
}

export function composeReply(answers: string[], lang: AnswerLang, guestName?: string | null): string {
  const parts = answers.map((a) => a.trim()).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1 && SOCIAL_ANSWER.test(parts[0])) return parts[0];

  const out: string[] = [];
  if (!STARTS_WITH_GREETING.test(parts[0])) out.push(GREETING[lang](displayGuestName(guestName)));
  if (parts.length === 1) out.push(parts[0]);
  else parts.forEach((p, i) => out.push(`${NUMBERS[i] ?? `${i + 1}.`} ${p}`));
  const tail = parts[parts.length - 1].slice(-80);
  if (!HAS_CLOSING.test(tail)) out.push(CLOSING[lang]);
  return out.join("\n\n");
}
