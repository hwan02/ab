/**
 * 게스트 메시지 메일 한 통에 어떤 규칙들로 답할지 정한다. 순수 함수라 서버 동기화와 자동응답 테스트 탭이 같이 쓴다.
 *
 * 1. 메일 본문을 메시지 단위로 나눈다. 에어비앤비는 호스트가 아직 안 읽은 메시지를 오래된 것부터
 *    "본문 / 이름 / 예약자 / 본문 …" 으로 묶어 보낸다. 이모지 반응("'…'에 반응(😊)했습니다.")은 뺀다.
 *    공동 호스트 계정에는 다른 호스트가 보낸 메시지("이름 / 호스트")도 섞여 오는데, 그 앞 메시지들은
 *    이미 답한 것이므로 마지막 호스트 메시지 뒤의 게스트 메시지만 본다.
 * 2. 이번에 답할 메시지만 남긴다. 호스트가 앱에서 이미 답한 질문에 다시 답하지 않으려는 것이다.
 *    - 맨 끝 메시지가 질문 없는 인사("알겠습니다, 감사합니다")면 그 인사에만 답한다.
 *    - 중간에 그런 인사 메시지가 있으면 그 앞은, "네, …"·"감사합니다. …"로 시작하는 메시지가 있으면 그 앞은
 *      이미 답한 것으로 본다.
 * 3. 남은 메시지를 문장으로 나눠 질문 문장마다 규칙을 하나씩 고르고, 질문 순서대로 모두 답한다.
 *    인사말 키워드(감사합니다, okay, hello …)로만 걸린 규칙은 질문의 답으로 치지 않는다.
 *    규칙을 못 찾은 질문은 unanswered 로 돌려준다. 하나라도 있으면 자동 발송하지 않는다.
 * 4. 질문 문장이 없으면(인사, 도착 시간 알림 등) 가장 잘 맞는 규칙 하나로 답한다.
 *    - 감사 인사가 든 메시지("따뜻하게 잘 잤어요, 감사합니다")는 인사말 키워드 규칙으로만 답한다.
 *      문장 속 낱말("따뜻", "mirror")에 안내문이 붙어 나가지 않게 하려는 것이다.
 *    - 그 밖에 인사말이 아닌 키워드로 걸린 답은 hold 를 달아 자동 발송하지 않는다.
 * 번역된 메시지는 한국어 번역과 원문을 따로 보고, 규칙 없는 질문이 적은 쪽(같으면 한국어 번역)을 쓴다.
 */

import { matchRule, type MatchResult, type ReplyRule } from "./rules.ts";

export interface ReplyPlan {
  /** 이번에 답할 게스트 메시지(이미 답한 앞 메시지와 반응을 뺀 것). 언어 감지에 쓴다. */
  focus: string;
  /** 답할 규칙. 질문 순서. 비어 있으면 보낼 답이 없다. */
  matches: MatchResult[];
  /** 맞는 규칙이 없는 질문 문장. */
  unanswered: string[];
  /**
   * 질문이 없는데 인사말이 아닌 키워드로만 규칙이 걸린 경우의 사유. 있으면 자동 발송하지 않고 호스트 확인으로 넘긴다.
   * 예: "따뜻하게 잘 잤어요, 감사합니다" 에 '따뜻' 키워드로 난방 안내가 나가던 사고(2026-12-19).
   */
  hold?: string;
  /** 질문 없는 감사·근황 메시지. 규칙 답 대신 대화 맥락을 읽고 짧게 답할 수 있다(src/lib/airbnb/social.ts). */
  social?: boolean;
}

const TRANSLATION_LABEL_RE = /원문에서 자동 번역된 메시지\s*[:：]?/;

/**
 * 묶음 메일에서 메시지 앞의 "이름 / 역할" 머리. 게스트는 "예약자", 숙소 소유자·공동 호스트는 "호스트".
 * 첫 게스트 메시지의 머리는 파서가 떼고, 호스트 메시지의 머리는 남긴다(src/lib/airbnb/mail/parse.ts).
 */
const SENDER_HEADER_RE = /(?:^|\n[ \t]*\n)[ \t]*[^\n]{1,60}\n[ \t]*\n[ \t]*(예약자|Booker|Guest|호스트|공동 ?호스트|Host|Co-?host)[ \t]*(?=\n|$)/gi;
const HOST_ROLE_RE = /^(?:호스트|공동 ?호스트|Host|Co-?host)$/i;

export type Sender = "guest" | "host";

/** 게스트가 호스트 메시지에 이모지로 반응만 한 메시지. */
export const REACTION_RE = /에 반응\([^)]*\)했습니다\.?$|reacted (?:with )?.{0,4} to /i;

/** 숙박 문의 메일 머리의 에어비앤비 안내문("24시간 이내에 예약 요청에 응답해 주세요…"). 게스트 말은 그 아래 “…” 안에 있다. */
const INQUIRY_NOTICE_RE = /예약 요청에 응답해 주세요/;

function stripInquiryNotice(text: string): string {
  if (!INQUIRY_NOTICE_RE.test(text)) return text;
  const quoted = text.match(/“([\s\S]+)”\s*$/);
  if (quoted) return quoted[1];
  return text
    .split(/\n\s*\n/)
    .filter((p) => !INQUIRY_NOTICE_RE.test(p) && !/특별가 제안/.test(p))
    .join("\n\n");
}

/** 메일 본문을 보낸 사람별 메시지로 나눈다. 오래된 것부터. 반응 메시지와 에어비앤비 안내문은 뺀다. */
export function threadMessages(text: string): { sender: Sender; text: string }[] {
  const body = stripInquiryNotice(text);
  const out: { sender: Sender; text: string }[] = [];
  let sender: Sender = "guest";
  let from = 0;
  for (const m of body.matchAll(SENDER_HEADER_RE)) {
    out.push({ sender, text: body.slice(from, m.index).trim() });
    sender = HOST_ROLE_RE.test(m[1]) ? "host" : "guest";
    from = m.index + m[0].length;
  }
  out.push({ sender, text: body.slice(from).trim() });
  return out.filter((m) => m.text && !REACTION_RE.test(m.text));
}

/** 마지막 메시지를 보낸 쪽. 호스트면 이미 답한 대화라 보낼 답이 없다. */
export function lastSender(text: string): Sender | null {
  const messages = threadMessages(text);
  return messages.length ? messages[messages.length - 1].sender : null;
}

/** 호스트(소유자·공동 호스트)가 보낸 메시지만 든 메일. 게스트 말이 없어 수신함에 보일 필요가 없다. */
export function isHostOnly(text: string | null | undefined): boolean {
  if (!text) return false;
  const messages = threadMessages(text);
  return messages.length > 0 && messages.every((m) => m.sender === "host");
}

/** 답할 게스트 메시지. 마지막 호스트 메시지 뒤의 것만. 오래된 것부터. */
export function guestMessages(text: string): string[] {
  const messages = threadMessages(text);
  const lastHost = messages.map((m) => m.sender).lastIndexOf("host");
  return messages.slice(lastHost + 1).map((m) => m.text);
}

/** 번역 블록이 있으면 [한국어 번역, 원문], 없으면 [메시지]. */
function languageBlocks(message: string): string[] {
  const parts = message.split(TRANSLATION_LABEL_RE);
  if (parts.length < 2) return [message];
  return [parts[0].trim(), parts.slice(1).join(" ").trim()];
}

// ---------------------------------------------------------------------------
// 문장 나누기
// ---------------------------------------------------------------------------

/** 줄 앞의 번호·글머리표. "1、" "2." "3)" "-" "•" */
const LIST_MARKER_RE = /^\s*(?:\d{1,2}\s*[、.)．](?!\d)|[-•*·▪])\s*/;
const TERMINAL_END_RE = /[.?!。？！…~]["'”’)\]]*$/;
/** 이보다 긴 줄이 문장 부호 없이 끝나면 메일이 자동으로 줄을 접은 것으로 보고 다음 줄과 잇는다. */
const WRAP_MIN_LENGTH = 40;

/** 문장으로 나눈다. 메일의 자동 줄바꿈은 잇고, 짧은 줄·번호 목록·문장 부호에서 끊는다. */
export function sentences(block: string): string[] {
  const lines = block
    .replace(/[￼�]/g, "")
    .split("\n")
    .map((l) => l.trim());
  const joined: string[] = [];
  for (const line of lines) {
    const prev = joined[joined.length - 1];
    if (!line) {
      if (prev !== "") joined.push("");
      continue;
    }
    const wrapped = prev && prev.length >= WRAP_MIN_LENGTH && !TERMINAL_END_RE.test(prev) && !LIST_MARKER_RE.test(line);
    if (wrapped) joined[joined.length - 1] = `${prev} ${line}`;
    else joined.push(line.replace(LIST_MARKER_RE, ""));
  }

  const out: string[] = [];
  for (const line of joined) {
    if (!line) continue;
    // ?!。？！ 뒤, 또는 공백이 따르는 마침표 뒤에서 끊는다. "2.5km" 의 점은 그대로 둔다.
    for (const s of line.split(/(?<=[?!。？！]+["'”’)\]]*)(?![?!。？！"'”’)\]])\s*|(?<=\.+["'”’)\]]*)\s+/)) {
      const t = s.trim();
      if (/[\p{L}\p{N}]/u.test(t)) out.push(t);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// 인사·질문 판별
// ---------------------------------------------------------------------------

/** 인사·감사·맞장구 말. 이것만으로 된 문장은 답할 질문이 아니고, 이것으로만 걸린 규칙은 질문의 답이 아니다. */
const COURTESY_RE = new RegExp(
  [
    // 한국어. 한 글자 맞장구("네", "예")는 앞뒤가 한글이 아닐 때만("네트워크", "예약" 제외).
    "감사(?:합니다|해요|드립니다|드려요|했습니다|했어요|합니당)?",
    "고맙(?:습니다|어요)",
    "고마워요?",
    "안녕(?:하세요|하십니까|히\\s*계세요)?",
    "반갑습니다|반가워요",
    "알겠(?:습니다|어요|습니당|어)",
    "알았(?:습니다|어요)",
    "확인(?:했습니다|했어요|했습니당)",
    "좋아요|좋습니다",
    "수고하세요|수고하셨습니다",
    "잘\\s*부탁(?:드립니다|드려요|해요)",
    "[가-힣]{1,4}\\s*주셔서", // "알려주셔서", "도와주셔서" (감사합니다)
    "(?<![가-힣])(?:네네|네에|넵|넹|네|예|응)(?![가-힣])",
    "[ㅎㅋㅠㅜ]+",
    // English
    "\\b(?:thank(?:s| you| u)?|thankyou|thx|ty|ok(?:ay|ok)?|okie|noted|got it|sure|great|perfect|awesome|alright|all right|sounds good|yes|yeah|yep)\\b",
    "\\b(?:hello|hi+|hey|dear|good (?:morning|afternoon|evening|night)|how are you(?: doing)?|cheers|much appreciated|appreciate it)\\b",
    "\\b(?:so|very) much\\b",
    // 中文
    "谢谢|謝謝|感谢|感謝|多谢|多謝|你好|您好|好的|好滴|好哒|好噠|收到|了解|明白了?|没问题|沒問題|辛苦了|麻烦了|麻煩了",
    // 日本語
    "ありがとう(?:ございます|ございました)?|こんにちは|こんばんは|おはよう(?:ございます)?|了解(?:です|しました)|わかりました|分かりました|承知しました|よろしくお願い(?:します|いたします)|はい",
  ].join("|"),
  "gi"
);

/** 감사 인사. 이게 든 질문 없는 메시지는 감사 답만 한다. */
const GRATITUDE_RE = /감사|고맙|고마워|thank|thx|appreciate|谢谢|謝謝|感谢|感謝|多谢|多謝|ありがとう/i;

/** 메시지 첫머리의 맞장구. 이걸로 시작하면 바로 앞 메시지들에는 호스트가 이미 답한 것으로 본다. */
const ACK_START_RE =
  /^(?:(?:네|넵|넹|예)(?![가-힣])|알겠|알았|확인했|감사|고맙|고마워|ok\b|okay|noted|got it|thank|好的|收到|了解|明白|谢谢|謝謝|はい|わかりました|ありがとう)/i;

/** 인사말을 빼고 남은 글자 무게. 한글·한자·가나는 2, 그 밖의 글자·숫자는 1. */
function weightWithoutCourtesy(s: string): number {
  const rest = s.toLowerCase().replace(COURTESY_RE, " ");
  let w = 0;
  for (const ch of rest.replace(/[^\p{L}\p{N}]/gu, "")) w += /[가-힣一-鿿぀-ヿ]/.test(ch) ? 2 : 1;
  return w;
}

function hasCourtesy(s: string): boolean {
  return new RegExp(COURTESY_RE.source, "i").test(s.toLowerCase());
}

/** 인사말 문장인지. 인사말이 있고, 빼고 남은 게 이름 정도(무게 12 이하)면 인사로 본다. "Hi Seunghwan, how are you?" */
export function isCourtesy(sentence: string): boolean {
  return hasCourtesy(sentence) && weightWithoutCourtesy(sentence) <= 12;
}

/** 키워드가 통째로 인사말인지. "감사합니다", "thanks", "okay" */
function isCourtesyKeyword(keyword: string): boolean {
  return hasCourtesy(keyword) && weightWithoutCourtesy(keyword) === 0;
}

/**
 * 질문(또는 해 달라는 요청) 문장인지. 놓치면 인사 답만 나가고 질문이 묻히므로 넓게 잡는다.
 * 질문이 아닌데 질문으로 잡히면 규칙이 없을 때 호스트 확인으로 넘어갈 뿐이다.
 */
const QUESTION_RE = new RegExp(
  [
    "[?？]",
    // 한국어: 묻는 어미, 요청, 의문사
    "(?:나요|까요|인가요|는가요|한가요|던가요|습니까|입니까|는지|은지|인지|건지|을지|할지|될지)(?![가-힣])",
    "주세요|주실|주시겠|주시면|부탁|(?:알려|가르쳐)\\s*(?:주(?!셔)|줘|줄)|궁금|여쭤|여쭙|문의|싶은데|싶어요|싶습니다|가능|되나|될까|있나|있을까|없나|어디|언제|어떻게|어떤|몇|무엇|뭐|얼마|왜",
    // English: 문장 첫머리 조동사, 묻는 말
    "^(?:can|could|would|will|may|is|are|do|does|did|should|shall|any)\\b",
    "\\b(?:can|could|would|will|may) (?:i|we|you|they|my|our)\\b",
    "\\b(?:how|where|when|what|which|who|why|whether|is there|are there|please|let (?:me|us) know|tell (?:me|us)|wonder(?:ing)?|possible)\\b",
    // 中文
    "[吗嗎嘛呢]|请问|請問|怎么|怎麼|哪|几|幾|多少|可以|能不能|能否|是否|有没有|有沒有|什么|什麼|为什么|為什麼",
    // 日本語
    "(?:か|ですか|ますか|でしょうか)(?=[\\s。!！]|$)|教えて|どこ|いつ|どう|どれ|何|いくら|ください|下さい|可能",
  ].join("|"),
  "i"
);

export function isQuestion(sentence: string): boolean {
  return !isCourtesy(sentence) && QUESTION_RE.test(sentence.trim());
}

// ---------------------------------------------------------------------------
// 답할 메시지 고르기
// ---------------------------------------------------------------------------

function anyBlock(message: string, test: (block: string) => boolean): boolean {
  return languageBlocks(message).some(test);
}

/** 질문 없이 맞장구로 시작하거나 인사뿐인 메시지. "알겠습니다", "Thank you for the information!" */
function isAckOnly(message: string): boolean {
  if (anyBlock(message, (b) => sentences(b).some(isQuestion))) return false;
  return startsWithAck(message) || anyBlock(message, (b) => sentences(b).every(isCourtesy));
}

/** 앞서 받은 답에 대한 맞장구로 시작하는 메시지. "네, 후기에 사진도 넣어야 하나요?" */
function startsWithAck(message: string): boolean {
  return anyBlock(message, (b) => ACK_START_RE.test(b.trim()));
}

/** 이번에 답할 메시지들. 앞쪽은 호스트가 이미 앱에서 답했을 수 있는 메시지다. */
function latestMessages(messages: string[]): string[] {
  const last = messages.length - 1;
  if (isAckOnly(messages[last])) return [messages[last]];
  for (let i = last; i >= 0; i--) {
    if (isAckOnly(messages[i])) return messages.slice(i + 1);
    if (i > 0 && startsWithAck(messages[i])) return messages.slice(i);
  }
  return messages;
}

// ---------------------------------------------------------------------------
// 규칙 고르기
// ---------------------------------------------------------------------------

interface BlockResult {
  questions: number;
  matches: MatchResult[];
  unanswered: string[];
}

/** 한 문장 안에서 질문을 잇는 말. "공항 픽업과 짐 보관 되나요" 같은 명사 접속(와/과/랑)은 오탐이 많아 넣지 않는다. */
const CONJUNCTION_RE = /\s+and\s+|\s(?:그리고|및|또한|또)\s|以及|还有|還有|另外|并且|並且|[與与和及]/i;

function answerQuestions(block: string, rules: ReplyRule[], substantive: ReplyRule[]): BlockResult {
  const questions = sentences(block).filter(isQuestion);
  const matches: MatchResult[] = [];
  const unanswered: string[] = [];
  const add = (m: MatchResult) => {
    if (matches.some((x) => x.rule.id === m.rule.id)) return;
    const rule = rules.find((r) => r.id === m.rule.id) ?? m.rule;
    matches.push({ rule, matchedKeywords: m.matchedKeywords });
  };
  for (const q of questions) {
    // "픽업 서비스와(與) 짐 보관이 되나요?", "Can we check in early and leave our luggage?":
    // 이어진 말 중 그 자체로 질문인 것마다 규칙을 고른다. 하나도 못 고르면 문장 통째로 본다.
    const parts = q.split(CONJUNCTION_RE).map((x) => x.trim()).filter((x) => /[\p{L}\p{N}]/u.test(x));
    if (parts.length > 1) {
      const asked = parts.filter(isQuestion).map((x) => ({ text: x, m: matchRule(x, substantive) }));
      if (asked.some((a) => a.m)) {
        for (const a of asked) {
          if (a.m) add(a.m);
          else unanswered.push(a.text);
        }
        continue;
      }
    }
    const m = matchRule(q, substantive);
    if (m) add(m);
    else unanswered.push(q);
  }
  return { questions: questions.length, matches, unanswered };
}

export function planReply(message: string, rules: ReplyRule[]): ReplyPlan {
  const messages = guestMessages(message);
  if (messages.length === 0) return { focus: "", matches: [], unanswered: [] };
  const latest = latestMessages(messages);
  const focus = latest.join("\n\n");

  // 인사말 키워드를 뺀 규칙. 질문 문장에는 이것으로만 답한다.
  const substantive = rules.map((r) => ({ ...r, keywords: r.keywords.filter((k) => !isCourtesyKeyword(k)) }));

  // 번역 메시지는 한국어 번역끼리, 원문끼리 모아 따로 본다.
  const blocks = latest.map(languageBlocks);
  const translated = blocks.map((b) => b[0]).join("\n\n");
  const original = blocks.map((b) => b[b.length - 1]).join("\n\n");
  const candidates = translated === original ? [translated] : [translated, original];
  const results = candidates.map((c) => answerQuestions(c, rules, substantive));

  if (results.every((r) => r.questions === 0)) {
    // 인사말 키워드만 남긴 규칙
    const courtesyRules = rules.map((r) => ({ ...r, keywords: r.keywords.filter(isCourtesyKeyword) }));
    if (GRATITUDE_RE.test(focus)) {
      const m = matchRule(focus, courtesyRules);
      return { focus, matches: m ? [m] : [], unanswered: [], social: true };
    }
    const m = matchRule(focus, rules);
    if (!m) return { focus, matches: [], unanswered: [] };
    const byCourtesy = m.matchedKeywords.every(isCourtesyKeyword);
    return {
      focus,
      matches: [m],
      unanswered: [],
      hold: byCourtesy ? undefined : `질문 없는 메시지에 키워드(${m.matchedKeywords.join(", ")})만 걸림`,
    };
  }
  const asked = results.filter((r) => r.questions > 0);
  const best = asked.reduce((a, b) => (b.unanswered.length < a.unanswered.length || (b.unanswered.length === a.unanswered.length && b.matches.length > a.matches.length) ? b : a));
  return { focus, matches: best.matches, unanswered: best.unanswered };
}
