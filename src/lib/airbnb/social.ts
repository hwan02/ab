/**
 * 질문 없는 감사·근황 메시지("따뜻하게 잘 잤어요, 새 거울도 고마워요")에 대화 맥락을 읽고 짧게 답한다.
 *
 * 규칙 답("저도 감사합니다 :)")은 게스트가 말한 내용(잠, 거울, 택배)을 모르니 성의 없어 보인다.
 * 그래서 이 스레드의 앞 메시지와 앞서 보낸 답을 같이 넣고, 게스트가 한 말에만 맞장구치는 1~3문장을 쓰게 한다.
 * 새 안내·사실·약속은 넣지 않게 하고, 결과가 이상하면(비었거나 길거나 링크가 있으면) null 을 돌려 규칙 답을 쓴다.
 */

import { generateText } from "ai";
import { draftModelId } from "./draft.ts";
import type { AnswerLang } from "./rules.ts";

export interface ThreadTurn {
  from: "guest" | "host";
  text: string;
}

const LANG_NAME: Record<AnswerLang, string> = { ko: "Korean", en: "English", zh: "Chinese", ja: "Japanese" };

export function socialInstructions(): string {
  return [
    "You are the host of a short-term rental on Airbnb, replying to a guest.",
    "The guest's latest message has no question: it is thanks, a greeting, or a short update.",
    "Write a short, warm, natural reply (1-3 sentences) that responds to what the guest actually said, using the earlier conversation for context.",
    "Do NOT add any instructions, house information, facts, links, prices, or promises the conversation does not already contain.",
    "Do not mention that you are automated. No sign-off name. At most one emoji.",
    "Output only the reply text.",
  ].join("\n");
}

export function socialPrompt(latest: string, history: ThreadTurn[], lang: AnswerLang, guestName: string | null): string {
  const lines = history.slice(-8).map((t) => `[${t.from === "guest" ? "Guest" : "Host"}] ${t.text.slice(0, 1200)}`);
  return [
    `Guest name: ${guestName ?? "(unknown)"}`,
    `Reply language: ${LANG_NAME[lang]}`,
    "",
    "Earlier conversation (oldest first):",
    lines.length ? lines.join("\n\n") : "(none)",
    "",
    "Guest's latest message:",
    latest.slice(0, 2000),
  ].join("\n");
}

/** 모델 답이 그대로 보내도 될 모양인지. */
export function acceptableSocialReply(text: string): boolean {
  const t = text.trim();
  return t.length >= 2 && t.length <= 400 && !/https?:\/\/|www\.|\[.*\]/i.test(t);
}

export async function writeSocialReply(latest: string, history: ThreadTurn[], lang: AnswerLang, guestName: string | null): Promise<string | null> {
  try {
    const { text } = await generateText({
      model: draftModelId(),
      instructions: socialInstructions(),
      prompt: socialPrompt(latest, history, lang, guestName),
      maxOutputTokens: 300,
    });
    const t = text.trim();
    return acceptableSocialReply(t) ? t : null;
  } catch (e) {
    console.error("[airbnb social] failed", e instanceof Error ? e.message : e);
    return null;
  }
}
