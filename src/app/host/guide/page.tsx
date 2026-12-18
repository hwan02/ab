import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Header from "@/components/layout/Header";
import { PRODUCT_NAME } from "@/lib/airbnb/brand";

export const dynamic = "force-dynamic";

/**
 * 포포톡 호스트 가이드. 화면 캡처(public/guide/*.webp, 휴대폰 크기)에 빨간 번호를 달고, 같은 번호로 짧게 설명한다.
 * 캡처는 임시 데모 계정·데모 숙소로 찍었다(실제 게스트 정보 없음). 공동호스트 추가 절차는 에어비앤비 도움말(help/article/1534) 기준.
 */
export default async function HostGuidePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fhost%2Fguide");

  const cohostEmail = process.env.NEXT_PUBLIC_POPOTALK_COHOST_EMAIL || "seunghwansuh@kakao.com";

  return (
    <div className="min-h-dvh bg-gray-50">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-gray-900">가이드</h1>
        <p className="mt-1 text-sm text-gray-500">사진 속 빨간 번호를 보면서 따라 하세요.</p>

        <section className="mt-6 rounded-2xl border border-rose-100 bg-white p-5">
          <h2 className="text-base font-semibold text-gray-900">{PRODUCT_NAME}이 하는 일</h2>
          <ol className="mt-3 space-y-2 text-sm text-gray-700">
            <Flow n="1">게스트가 에어비앤비로 메시지를 보내요.</Flow>
            <Flow n="2">{PRODUCT_NAME}이 메시지를 읽고, 미리 적어 둔 답 중에서 맞는 걸 골라 답장을 만들어 둬요.</Flow>
            <Flow n="3">호스트님은 확인하고 [답장 보내기]만 누르면 돼요.</Flow>
          </ol>
        </section>

        <ol className="mt-10 space-y-14">
          <Step n={1} title="숙소 등록하기">
            <Shot
              src="/guide/01-home.webp"
              height={600}
              alt="내 숙소 화면"
              items={[
                <>
                  <b>숙소 등록</b>을 눌러요.
                </>,
                <>빨간 숫자는 답해야 할 메시지 수예요. 누르면 수신함이 열려요.</>,
              ]}
            />
            <Shot
              src="/guide/02-new.webp"
              alt="숙소 등록 화면"
              items={[
                <>숙소 이름. 내가 알아보기 쉬운 이름이면 돼요.</>,
                <>
                  <b>에어비앤비 리스팅 제목 (제일 중요)</b>. 에어비앤비에 올린 숙소 제목을 <b>그대로 복사해서</b> 붙여 넣어요. 이 제목으로 어느 숙소 메시지인지 알아봐요.
                </>,
                <>와이파이 이름과 비밀번호. 게스트가 물어보면 이걸로 답해요.</>,
                <>체크인·체크아웃 시간.</>,
              ]}
            />
            <Tip>다 쓰면 맨 아래 [등록하기]를 눌러요. 나중에 숙소 화면 아래 [숙소 정보]에서 고칠 수 있어요.</Tip>
          </Step>

          <Step n={2} title="에어비앤비에서 포포톡 초대하기">
            <p>
              {PRODUCT_NAME}이 게스트 메시지를 받으려면, 에어비앤비에서 {PRODUCT_NAME}을 <b>공동 호스트</b>로 초대해야 해요. 숙소마다 한 번씩 해요.
            </p>
            <Shot
              src="/guide/10-airbnb-cohost.webp"
              height={680}
              alt="에어비앤비 공동 호스트 화면"
              items={[
                <>
                  에어비앤비 앱에서 <b>리스팅 → 숙소 선택 → 공동 호스트</b>로 가서 <b>공동 호스트 추가하기</b>를 눌러요.
                </>,
              ]}
            />
            <Shot
              src="/guide/11-airbnb-invite-option.webp"
              height={450}
              alt="공동 호스트 추가 방법 고르기"
              start={2}
              items={[
                <>
                  <b>지인 초대하기</b>를 골라요.
                </>,
              ]}
            />
            <Shot
              src="/guide/12-airbnb-invite-email.webp"
              alt="공동 호스트 이메일 입력"
              start={3}
              items={[
                <>이메일 칸에 아래 주소를 넣어요.</>,
                <>
                  <b>다음</b>을 누르고, 권한은 <b>캘린더 및 메시지함 액세스</b>를 골라 초대를 보내요.
                </>,
              ]}
            />
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm">
              <div className="text-xs text-rose-500">초대할 이메일</div>
              <div className="mt-0.5 font-mono text-base text-gray-900">{cohostEmail}</div>
            </div>
            <Tip>{PRODUCT_NAME} 쪽에서 초대를 수락하면 연결이 끝나요. 가격·예약 변경 권한은 주지 않아도 돼요.</Tip>
          </Step>

          <Step n={3} title="자동응답 규칙 만들기">
            <p>
              규칙은 <b>“게스트가 이 단어를 쓰면, 이렇게 답한다”</b>는 짝이에요. 숙소 화면 아래 <b>[자동응답]</b>을 눌러요.
            </p>
            <Shot
              src="/guide/03-rules.webp"
              alt="자동응답 화면"
              items={[
                <>
                  보내는 방식. 처음엔 <b>확인 후 발송</b>으로 두세요(7단계).
                </>,
                <>새 규칙 만들기.</>,
                <>만든 규칙이 잘 되는지 미리 보기(4단계).</>,
                <>체크를 풀면 그 규칙은 쉬어요.</>,
              ]}
            />
            <Shot
              src="/guide/04-add.webp"
              alt="규칙 추가 화면"
              items={[
                <>규칙 이름. 나만 보는 이름이에요.</>,
                <>
                  키워드. 게스트가 쓸 법한 단어를 넣고 엔터를 눌러요. <b>영어도 같이</b> 넣으면 외국 게스트 메시지도 알아봐요.
                </>,
                <>
                  답변. 게스트에게 보낼 문장이에요. 아래 버튼(<Code>{"{와이파이비밀번호}"}</Code> 등)을 누르면 숙소 정보가 저절로 채워져요.
                </>,
              ]}
            />
            <Shot
              src="/guide/04b-save.webp"
              alt="번역해서 채우기와 저장"
              start={4}
              items={[
                <>
                  <b>번역해서 채우기</b>를 누르면 영어·중국어·일본어 답이 자동으로 만들어져요. 외국 게스트에겐 그 나라 말로 나가요.
                </>,
                <>
                  <b>규칙 추가</b>를 눌러 저장해요.
                </>,
              ]}
            />
          </Step>

          <Step n={4} title="잘 되는지 미리 보기">
            <p>자동응답 화면의 <b>[미리보기]</b>에서 게스트가 보낼 법한 메시지를 써 보세요.</p>
            <Shot
              src="/guide/05-preview.webp"
              alt="미리보기 화면"
              items={[<>게스트 메시지를 써요.</>, <>골라진 규칙이에요. 질문이 두 개면 규칙도 두 개가 골라져요.</>, <>실제로 나갈 답장이에요.</>]}
            />
            <Tip>원하는 규칙이 안 골라지면, 그 규칙의 키워드에 게스트가 쓴 단어를 더 넣으세요.</Tip>
          </Step>

          <Step n={5} title="맛집 추천 목록 만들기">
            <p>
              숙소 화면 아래 <b>[장소]</b>를 눌러요.
            </p>
            <Shot
              src="/guide/06-places.webp"
              alt="장소 화면"
              items={[
                <>숙소 근처(걸어서 15분) 맛집·카페·술집을 자동으로 모아 와요.</>,
                <>목록에 없는 곳은 구글 지도 앱에서 [공유 → 링크 복사]한 주소를 붙여 넣고 추가해요.</>,
                <>추천 목록(그룹)에 가게를 넣어요.</>,
              ]}
            />
            <Shot
              src="/guide/07-group.webp"
              alt="추천 목록(그룹) 화면"
              items={[
                <>새 추천 목록 만들기. 예) 비 오는 날, 아침 식사</>,
                <>게스트가 이 단어를 쓰면 이 목록이 나가요.</>,
                <>목록 앞에 붙일 한마디예요.</>,
                <>추천할 가게들. 가게마다 한 줄 메모를 달 수 있어요.</>,
              ]}
            />
            <Tip>게스트가 “맛집 추천해 주세요”라고 하면 한마디와 가게 목록이 함께 나가요. 외국 게스트에겐 그 나라 말로 나가요.</Tip>
          </Step>

          <Step n={6} title="수신함에서 답장 보내기">
            <p>
              숙소 화면 아래 <b>[수신함]</b>을 눌러요.
            </p>
            <Shot
              src="/guide/08-inbox.webp"
              height={400}
              alt="수신함 화면"
              items={[
                <>답해야 할 메시지만 모아 보여요.</>,
                <>
                  <b>답변 준비됨</b>: {PRODUCT_NAME}이 답장을 만들어 뒀어요.
                </>,
                <>
                  <b>답변 필요</b>: 맞는 규칙이 없어서 직접 답해야 해요.
                </>,
              ]}
            />
            <Shot
              src="/guide/09-reply.webp"
              alt="메시지를 연 화면"
              items={[
                <>만들어 둔 답장이에요. 고쳐도 돼요.</>,
                <>
                  <b>답장 보내기</b>를 누르면 에어비앤비 대화에 답장이 올라가요.
                </>,
                <>
                  자주 오는 질문이면 여기서 바로 규칙을 만들어요. 답할 필요가 없으면 왼쪽 <b>무시</b>를 눌러요.
                </>,
              ]}
            />
          </Step>

          <Step n={7} title="보내는 방식 고르기">
            <p>자동응답 화면 맨 위에서 골라요.</p>
            <ul className="space-y-2">
              <Mode name="확인 후 발송 (추천)">답장을 만들어 두기만 해요. 호스트님이 [답장 보내기]를 눌러야 나가요.</Mode>
              <Mode name="자동 발송">맞는 규칙이 있으면 바로 보내요. 규칙이 없는 질문이 섞여 있으면 보내지 않고 기다려요.</Mode>
              <Mode name="끔">메시지만 모으고 답장은 만들지 않아요.</Mode>
            </ul>
          </Step>

          <Step n={8} title="알아 두면 좋아요">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>에어비앤비 앱에서 직접 답한 메시지는, 같은 게스트의 다음 메시지가 오거나 하루가 지나면 [처리됨]으로 옮겨져요.</li>
              <li>에어비앤비 앱에서 메시지를 먼저 읽어 버리면 알림 메일이 안 와서 {PRODUCT_NAME}이 못 볼 수 있어요.</li>
              <li>예약하기 전 게스트에게는 에어비앤비가 링크와 사진을 막아요. 그래서 글만 나가요.</li>
              <li>할인·환불·취소처럼 호스트가 정해야 하는 건 “확인하고 바로 답드릴게요” 정도로만 규칙을 두세요.</li>
              <li>답장에 “테스트” 같은 단어는 쓰지 마세요. 에어비앤비 검토에 걸릴 수 있어요.</li>
            </ul>
          </Step>
        </ol>

        <p className="mt-12 text-xs text-gray-400">
          공동 호스트 절차 출처: 에어비앤비 도움말{" "}
          <a href="https://www.airbnb.co.kr/help/article/1534" target="_blank" rel="noopener noreferrer" className="underline">
            공동호스트 추가하기
          </a>
          ,{" "}
          <a href="https://www.airbnb.co.kr/help/article/1244" target="_blank" rel="noopener noreferrer" className="underline">
            공동호스트 권한
          </a>
          . 에어비앤비 화면은 업데이트에 따라 조금 다를 수 있어요. 사진 속 숙소와 게스트는 예시예요.{" "}
          <Link href="/host" className="underline">
            내 숙소로
          </Link>
        </p>
      </main>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li>
      <h2 className="flex items-center gap-3 text-lg font-bold text-gray-900">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-bold text-white">{n}</span>
        {title}
      </h2>
      <div className="mt-4 space-y-5 text-[15px] leading-relaxed text-gray-700">{children}</div>
    </li>
  );
}

/** 휴대폰 화면 캡처 한 장과, 사진 속 빨간 번호와 같은 번호의 설명. 넓은 화면에서는 나란히 놓는다. */
function Shot({ src, alt, items, start = 1, height = 844 }: { src: string; alt: string; items: React.ReactNode[]; start?: number; height?: number }) {
  return (
    <figure className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
      {/* 폭 제한은 감싸는 상자에 둔다. globals.css 의 img { max-width: 100% } 가 Tailwind 유틸리티보다 앞선다. */}
      <div className="mx-auto w-full max-w-[260px] shrink-0 sm:mx-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 캡처(public/guide), 크기 고정 */}
        <img src={src} alt={alt} width={390} height={height} loading="lazy" className="h-auto w-full rounded-2xl border border-gray-200 shadow-sm" />
      </div>
      <figcaption>
        <ol className="space-y-3">
          {items.map((item, i) => (
            <li key={i} className="flex gap-3">
              <Num>{start + i}</Num>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}

function Num({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">{children}</span>
  );
}

function Flow({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-bold text-rose-600">{n}</span>
      <span>{children}</span>
    </li>
  );
}

function Mode({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <li className="rounded-xl border border-gray-200 bg-white px-4 py-3">
      <div className="font-semibold text-gray-900">{name}</div>
      <div className="mt-0.5 text-sm text-gray-600">{children}</div>
    </li>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">💡 {children}</p>;
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-gray-100 px-1 text-[13px]">{children}</code>;
}
