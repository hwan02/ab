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
        <p className="mt-1 text-[15px] text-gray-500">처음이셔도 괜찮아요. 사진 속 빨간 번호를 따라 하나씩 해 보세요 :)</p>

        <section className="mt-6 rounded-2xl border border-rose-100 bg-white p-5">
          <h2 className="text-base font-semibold text-gray-900">{PRODUCT_NAME}이 하는 일</h2>
          <ol className="mt-3 space-y-2 text-[15px] text-gray-700">
            <Flow n="1">게스트가 에어비앤비로 메시지를 보내요.</Flow>
            <Flow n="2">{PRODUCT_NAME}이 메시지를 읽고, 호스트님이 미리 적어 둔 답 중에서 맞는 걸 골라 답장을 만들어 둬요.</Flow>
            <Flow n="3">보내는 방법은 두 가지 중에 골라요. 외국 게스트에겐 그 나라 말로 나가요.</Flow>
          </ol>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Way icon="👆" name="직접 누르기" href="#s6">
              만들어 둔 답장을 보고 <b>[답장 보내기]</b>만 누르면 나가요. 고쳐서 보내도 돼요.
            </Way>
            <Way icon="⚡" name="자동으로 보내기" href="#s7">
              누르지 않아도 {PRODUCT_NAME}이 바로 보내요. 메시지가 오고 보통 5분 안에 나가요.
            </Way>
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-base font-semibold text-gray-900">처음 하루, 이것만 하면 돼요</h2>
          <ul className="mt-3 space-y-2 text-[15px] text-gray-700">
            <Check href="#s1">숙소 등록하기 (리스팅 제목은 꼭 그대로 복사)</Check>
            <Check href="#s2">에어비앤비에서 {PRODUCT_NAME}을 공동 호스트로 초대하기</Check>
            <Check href="#s3">자주 받는 질문 5개쯤 규칙으로 만들기</Check>
            <Check href="#s4">미리보기로 답이 잘 나오는지 확인하기</Check>
            <Check href="#s5">근처 맛집 추천 목록 만들기</Check>
            <Check href="#s7">며칠은 직접 눌러 보내 보고, 괜찮으면 자동 발송 켜기</Check>
          </ul>
        </section>

        <nav className="mt-4 rounded-2xl border border-gray-200 bg-white p-5 text-[15px]">
          <h2 className="text-base font-semibold text-gray-900">목차</h2>
          <ol className="mt-3 grid gap-1.5 text-gray-700 sm:grid-cols-2">
            {TOC.map(([id, label], i) => (
              <li key={id}>
                <a href={`#${id}`} className="hover:text-rose-600 hover:underline">
                  {i + 1}. {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <ol className="mt-12 space-y-16">
          <Step id="s1" n={1} title="숙소 등록하기">
            <Shot
              src="/guide/01-home.webp"
              height={600}
              alt="내 숙소 화면"
              items={[
                <>
                  <b>숙소 등록</b>을 눌러요.
                </>,
                <>빨간 숫자는 답해야 할 메시지 수예요. 누르면 그 숙소의 수신함이 열려요.</>,
              ]}
            />
            <Shot
              src="/guide/02-new.webp"
              alt="숙소 등록 화면"
              items={[
                <>숙소 이름. 내가 알아보기 쉬운 이름이면 돼요.</>,
                <>
                  <b>에어비앤비 리스팅 제목 (제일 중요)</b>. 에어비앤비에 올린 숙소 제목을 <b>그대로 복사해서</b> 붙여 넣어요. {PRODUCT_NAME}은 이 제목으로 “어느 숙소에 온 메시지인지” 알아봐요.
                </>,
                <>와이파이 이름과 비밀번호. 게스트가 물어보면 이걸로 답해요.</>,
                <>체크인·체크아웃 시간.</>,
              ]}
            />
            <Note title="여기 적은 정보는 답장에 그대로 들어가요">
              와이파이, 체크인·체크아웃 시간, 주소는 규칙 답변 속 <Code>{"{와이파이비밀번호}"}</Code> 같은 자리에 채워져요. 그래서 와이파이 비밀번호를 바꾸면 <b>숙소 정보만 고치면</b> 모든 답장이 같이 바뀌어요. 숙소 메뉴의 <b>[숙소 정보]</b>에서 언제든 고칠 수 있어요.
            </Note>
            <Tip>숙소가 여러 개면 숙소마다 등록해요. 이때 리스팅 제목은 숙소마다 달라야 해요. 에어비앤비에서 제목을 바꾸셨다면 여기 제목도 같이 바꿔 주세요.</Tip>
          </Step>

          <Step id="s2" n={2} title="에어비앤비에서 포포톡 초대하기">
            <p>
              {PRODUCT_NAME}이 게스트 메시지를 받으려면, 에어비앤비에서 {PRODUCT_NAME}을 <b>공동 호스트</b>로 초대해야 해요. 숙소마다 한 번씩만 하면 돼요.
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
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm">
              <div className="text-xs text-rose-500">초대할 이메일</div>
              <div className="mt-0.5 font-mono text-base text-gray-900">{cohostEmail}</div>
            </div>
            <Tip>
              {PRODUCT_NAME} 쪽에서 초대를 수락하면 연결이 끝나요. 그다음부터는 게스트 메시지가 오면 보통 5분 안에 {PRODUCT_NAME} 수신함에 들어와요. 가격·예약 변경 권한은 주지 않아도 돼요.
            </Tip>
          </Step>

          <Step id="s3" n={3} title="자동응답 규칙 만들기">
            <p>
              규칙은 <b>“게스트가 이 단어를 쓰면, 이렇게 답한다”</b>는 짝이에요. 예를 들면 이렇게요.
            </p>
            <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
              <div className="text-xs text-gray-400">키워드</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {["와이파이", "wifi", "인터넷", "无线网"].map((k) => (
                  <span key={k} className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">
                    {k}
                  </span>
                ))}
              </div>
              <div className="mt-3 text-xs text-gray-400">답변</div>
              <p className="mt-1 text-gray-800">와이파이 이름은 {"{와이파이이름}"}, 비밀번호는 {"{와이파이비밀번호}"} 예요 :)</p>
            </div>

            <Sub>처음이라면: 기본 규칙부터</Sub>
            <Shot
              src="/guide/17-rules-empty.webp"
              height={600}
              alt="규칙이 없는 자동응답 화면"
              items={[
                <>
                  이 안내가 보이면 리스팅 제목이 비어 있는 거예요. <b>[숙소 정보]</b>에서 넣어 주세요. 이게 없으면 메시지가 이 숙소로 들어오지 않아요.
                </>,
                <>
                  <b>기본 규칙 넣기</b>를 누르면 와이파이·체크인·체크아웃 규칙 3개가 <b>꺼진 상태로</b> 들어와요. 답변을 내 숙소에 맞게 고친 뒤 체크해서 켜세요.
                </>,
              ]}
            />

            <Sub>자동응답 화면 둘러보기</Sub>
            <p>
              숙소 메뉴의 <b>[자동응답]</b>을 눌러요.
            </p>
            <Shot
              src="/guide/03-rules.webp"
              alt="자동응답 화면"
              items={[
                <>
                  보내는 방식. 처음엔 <b>확인 후 발송</b>으로 두세요(
                  <a href="#s7" className="underline">
                    7단계
                  </a>
                  ).
                </>,
                <>새 규칙 만들기.</>,
                <>
                  만든 규칙이 잘 되는지 미리 보기(
                  <a href="#s4" className="underline">
                    4단계
                  </a>
                  ).
                </>,
                <>체크를 풀면 그 규칙은 잠깐 쉬어요. 지우지 않아도 돼요.</>,
              ]}
            />

            <Sub>새 규칙 만들기</Sub>
            <Shot
              src="/guide/04-add.webp"
              alt="규칙 추가 화면"
              items={[
                <>규칙 이름. 나만 보는 이름이에요.</>,
                <>
                  키워드. 게스트가 쓸 법한 단어를 넣고 엔터를 눌러요. <b>영어·중국어 단어도 같이</b> 넣으면 외국 게스트 메시지도 알아봐요.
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
                  <b>번역해서 채우기</b>를 누르면 영어·중국어·일본어 답이 자동으로 만들어져요. 그냥 저장해도 빈 칸은 자동으로 번역돼요. 위의 <b>사진</b>에 한 장 붙이면(예: 찾아오는 길 사진) 예약한 게스트에게 사진 링크가 같이 나가요.
                </>,
                <>
                  <b>규칙 추가</b>를 눌러 저장해요.
                </>,
              ]}
            />

            <Sub>규칙 고치기·지우기</Sub>
            <Shot
              src="/guide/15-rule-open.webp"
              alt="규칙을 펼친 화면"
              items={[<>목록에서 규칙을 누르면 답변이 보여요. [편집]으로 고쳐요.</>, <>필요 없으면 [삭제]. 잠깐만 안 쓰려면 지우지 말고 체크만 푸세요.</>]}
            />

            <Note title="좋은 규칙을 만드는 요령">
              <ul className="mt-1 list-disc space-y-1.5 pl-5">
                <li>
                  <b>규칙 하나에 주제 하나.</b> 와이파이 따로, 주차 따로 만들어요. 게스트가 둘 다 물으면 {PRODUCT_NAME}이 두 답을 이어서 보내요.
                </li>
                <li>
                  <b>키워드는 짧게, 여러 개.</b> “주차”, “차 대”, “parking”, “停车”처럼요. 긴 문장보다 짧은 단어가 잘 걸려요.
                </li>
                <li>
                  <b>답은 대화하듯 짧고 친절하게.</b> 게스트가 제일 궁금한 걸 첫 줄에 써요.
                </li>
                <li>처음 만들면 좋은 규칙: 와이파이, 체크인 시간, 체크아웃 시간, 짐 보관, 찾아오는 길, 주차, 현관 비밀번호를 언제 보내는지.</li>
                <li>
                  <b>현관 비밀번호 숫자나 개인 전화번호는 넣지 마세요.</b> 예약하기 전 게스트에게도 나갈 수 있어요.
                </li>
                <li>할인·환불·취소처럼 호스트가 정해야 하는 건 “확인하고 바로 답드릴게요” 정도로만 답해요.</li>
                <li>
                  한 질문에 규칙 두 개가 같이 걸리면 규칙 편집의 <b>고급 → 먼저 보낼 순서</b> 숫자가 큰 쪽이 나가요. 보통은 0 그대로 두면 돼요.
                </li>
              </ul>
            </Note>
          </Step>

          <Step id="s4" n={4} title="잘 되는지 미리 보기">
            <p>
              자동응답 화면의 <b>[미리보기]</b>에서 게스트가 보낼 법한 메시지를 써 보세요. 진짜로 보내지는 않아요.
            </p>
            <Shot
              src="/guide/05-preview.webp"
              alt="미리보기 화면"
              items={[
                <>게스트 메시지를 써요. 영어나 중국어로 써 보면 그 나라 말 답도 볼 수 있어요.</>,
                <>골라진 규칙이에요. 질문이 두 개면 규칙도 두 개가 골라져요.</>,
                <>실제로 나갈 답장이에요.</>,
              ]}
            />
            <Tip>
              원하는 규칙이 안 골라지면, 그 규칙 키워드에 게스트가 쓴 단어를 더 넣으세요. 맞는 규칙이 없는 질문은 <b>규칙 없는 질문</b>으로 따로 보여요. 위의 <b>예약 전 문의</b>를 누르면 예약 전 게스트에게 나가는 답(링크·사진 빠짐)도 볼 수 있어요.
            </Tip>
          </Step>

          <Step id="s5" n={5} title="맛집·장소 추천 관리하기">
            <p>
              “근처 맛집 있어요?”는 게스트가 정말 많이 물어보는 질문이에요. 한 번 목록을 만들어 두면, 그 뒤로는 {PRODUCT_NAME}이 <b>추천 문구 + 가게 목록</b>을 알아서 보내요. 숙소 메뉴의 <b>[장소]</b>를 눌러요.
            </p>

            <Sub>① 근처 가게 모으기</Sub>
            <Shot
              src="/guide/06-places.webp"
              alt="장소 화면"
              items={[
                <>
                  처음엔 <b>[주변 장소 수집]</b>을 눌러요. 숙소에서 걸어서 15분 안 맛집·카페·술집을 모아 <b>맛집·한식·아침·야식·카페·술집</b>으로 나눠 둬요. 나중에 [다시 수집]을 눌러도 메모나 목록은 그대로 남아요.
                </>,
                <>목록에 없는 가게는 구글 지도 앱에서 [공유 → 링크 복사]한 주소를 붙여 넣고 [추가]해요. 아래에서 추천 목록을 열어 둔 채 추가하면 그 목록에 바로 들어가요.</>,
                <>[+ 그룹]을 눌러 추천 목록에 넣어요. 컴퓨터에서는 가게를 끌어다 놓아도 돼요.</>,
              ]}
            />
            <Tip>위의 상황 탭(맛집·카페…)과 검색으로 찾기 쉬워요. 가게 사진을 누르면 다른 사진으로 바꿀 수 있어요. 사진은 이 화면에서만 보여요.</Tip>

            <Sub>② 추천 목록(그룹) 만들기</Sub>
            <Shot
              src="/guide/13-group-empty.webp"
              alt="그룹이 없는 장소 화면"
              items={[
                <>목록 이름을 쓰고 [그룹 추가]. 예) 비 오는 날, 아이랑, 늦은 밤</>,
                <>
                  <b>자동 분류대로 그룹 만들기</b>를 누르면 맛집·한식·아침·야식·카페·술집 목록을 가게 5곳씩 넣어 한 번에 만들어 줘요. 처음엔 이걸 누르고, 빼거나 더하면서 다듬는 게 제일 편해요.
                </>,
              ]}
            />
            <Shot
              src="/guide/07-group.webp"
              alt="추천 목록(그룹) 화면"
              items={[
                <>새 목록 만들기.</>,
                <>게스트가 이 단어를 쓰면 이 목록이 나가요. 영어 단어(rain, kids…)도 넣어 두세요.</>,
                <>목록 앞에 붙일 한마디예요.</>,
                <>추천할 가게들이에요. 컴퓨터에서는 끌어서 순서를 바꿀 수 있어요.</>,
              ]}
            />

            <Sub>③ 한 줄 메모 달고, 게스트가 받을 글 확인하기</Sub>
            <Shot
              src="/guide/14-group-preview.webp"
              alt="게스트에게 나갈 문장 미리 보기"
              items={[
                <>
                  가게마다 <b>한 줄 메모</b>를 달 수 있어요. “저녁엔 예약하고 가세요”, “포장 추천” 같은 한마디가 있으면 훨씬 친절해 보여요. 가게를 빼려면 오른쪽 <b>×</b>.
                </>,
                <>
                  <b>게스트에게 나갈 문장</b>을 누르면 실제로 보내질 글이 보여요. 도보 시간, 별점, 영업시간, 지도 링크는 저절로 붙어요.
                </>,
              ]}
            />
            <Note title="맛집 목록 잘 관리하는 요령">
              <ul className="mt-1 list-disc space-y-1.5 pl-5">
                <li>
                  <b>목록마다 3~5곳</b>이 좋아요. 너무 많으면 게스트가 다 읽지 못해요.
                </li>
                <li>직접 가 본 곳, 게스트 반응이 좋았던 곳을 위에 두세요.</li>
                <li>문을 닫았거나 평이 나빠진 가게는 목록에서 빼 주세요.</li>
                <li>몇 달에 한 번 [다시 수집]을 누르면 새로 생긴 가게도 들어와요.</li>
                <li>외국 게스트에겐 문구와 메모가 그 나라 말로 번역돼 나가요. 가게 이름은 영어로, 중국어·일본어 게스트에겐 한글 간판 이름도 같이 나가요.</li>
                <li>예약하기 전 게스트에게는 에어비앤비가 링크를 막아서 지도 링크 없이 나가요.</li>
                <li>적고 다른 곳을 누르면 바로 저장돼요. 따로 저장 버튼이 없어요.</li>
              </ul>
            </Note>
          </Step>

          <Step id="s6" n={6} title="수신함에서 답장 보내기">
            <p>
              숙소 메뉴의 <b>[수신함]</b>을 눌러요. ‘확인 후 발송’일 때는 여기서 답장을 보내요.{" "}
              <a href="#s7" className="underline">
                자동 발송
              </a>
              을 켜 두면 맞는 답은 알아서 나가고, 여기엔 직접 봐야 할 메시지만 남아요.
            </p>
            <Shot
              src="/guide/08-inbox.webp"
              height={400}
              alt="수신함 화면"
              items={[
                <>답해야 할 메시지만 모아 보여요.</>,
                <>
                  <b>답변 준비됨</b>: {PRODUCT_NAME}이 답장을 만들어 뒀어요. 확인하고 보내기만 하면 돼요.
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
                <>만들어 둔 답장이에요. 마음대로 고쳐도 돼요.</>,
                <>
                  <b>답장 보내기</b>를 누르면 한 번 더 물어본 뒤, 에어비앤비 대화에 답장이 올라가요.
                </>,
                <>
                  자주 오는 질문이면 여기서 바로 규칙을 만들어요. 메시지 속 단어가 키워드로 미리 채워져요. 답할 필요가 없으면 왼쪽 <b>무시</b>를 눌러요.
                </>,
              ]}
            />
            <Sub>표시가 뜻하는 것</Sub>
            <Shot
              src="/guide/16-inbox-all.webp"
              height={660}
              alt="수신함 전체 탭"
              items={[
                <>
                  <b>전체</b>에서는 지난 메시지까지 모두 볼 수 있어요.
                </>,
                <>예약 확정·취소·후기 같은 에어비앤비 알림이에요. 회색이라 답할 필요 없어요.</>,
                <>
                  <b>무시</b>: 답하지 않기로 한 메시지예요. 열어서 [되돌리기]를 누르면 다시 답변 필요로 돌아와요.
                </>,
                <>
                  <b>답장 완료</b>: {PRODUCT_NAME}에서 보낸 답장이에요.
                </>,
                <>
                  <b>앱에서 처리</b>: 에어비앤비 앱에서 직접 답했거나, 하루가 지나 자동으로 정리된 메시지예요.
                </>,
              ]}
            />
            <p>
              자동 발송을 켜 두면 <b>자동 발송됨</b>(초록색)도 보여요. {PRODUCT_NAME}이 알아서 보낸 답장이에요. 눌러 보면 무엇을 보냈는지 볼 수 있어요.
            </p>
            <Tip>[답장 보내기]가 회색이면 에어비앤비가 아직 답장 주소를 보내지 않은 거예요. [에어비앤비에서 열기]를 눌러 앱에서 답해 주세요.</Tip>
          </Step>

          <Step id="s7" n={7} title="보내는 방식 고르기 (직접 / 자동)">
            <p>
              자동응답 화면 맨 위 <b>보내는 방식</b>에서 골라요(
              <a href="#s3" className="underline">
                3단계
              </a>{" "}
              사진의 ①). 언제든 바꿀 수 있어요.
            </p>
            <ul className="space-y-2">
              <Mode name="👆 확인 후 발송 — 직접 누르기 (처음엔 이걸로)">
                <Steps
                  items={[
                    <>게스트 메시지가 오면 {PRODUCT_NAME}이 답장을 만들어 수신함에 ‘답변 준비됨’으로 올려 둬요.</>,
                    <>
                      호스트님이 읽어 보고 <b>[답장 보내기]</b>를 누르면 나가요. 고쳐서 보내도 돼요.
                    </>,
                  ]}
                />
                <p className="mt-2 text-gray-500">이럴 때 좋아요: 처음 쓸 때, 보내기 전에 한 번 보고 싶을 때, 다른 공동 호스트도 같이 답하는 숙소일 때.</p>
              </Mode>
              <Mode name="⚡ 자동 발송 — 알아서 보내기">
                <Steps
                  items={[
                    <>맞는 규칙이 있으면 누르지 않아도 바로 보내요. 메시지가 오고 보통 5분 안에 나가요. 밤에도요.</>,
                    <>
                      규칙이 없는 질문이 하나라도 섞여 있으면 보내지 않아요. 아는 부분까지만 답장을 만들어 ‘답변 준비됨’으로 남겨 두니, 빠진 답을 채워서 보내 주세요.
                    </>,
                    <>맞는 규칙이 하나도 없으면 ‘답변 필요’로 남아요. 이건 직접 답해 주세요.</>,
                    <>보낸 답장은 수신함에 ‘자동 발송됨’으로 남아요.</>,
                  ]}
                />
                <p className="mt-2 text-gray-500">이럴 때 좋아요: 규칙이 충분히 쌓였고, 미리보기와 며칠 직접 보내 본 결과 거의 고칠 게 없을 때.</p>
              </Mode>
              <Mode name="끔">메시지만 모으고 답장은 만들지 않아요.</Mode>
            </ul>
            <Tip>
              처음 일주일은 <b>확인 후 발송</b>으로 답장이 잘 맞는지 보세요. 거의 고칠 게 없으면 그때 자동 발송을 켜면 돼요. 다른 공동 호스트가 같이 답하는 숙소는 답이 겹칠 수 있으니 자동 발송을 켜지 마세요.
            </Tip>
          </Step>

          <Step id="s8" n={8} title="자주 묻는 질문">
            <div className="space-y-2">
              <Faq q="게스트가 한 메시지에 여러 가지를 물어보면요?">질문마다 맞는 규칙을 골라 답을 이어서 한 번에 보내요.</Faq>
              <Faq q="“감사합니다”에도 답하나요?">
                인사만 있는 메시지면 감사 인사 규칙으로 답해요. 질문 끝에 붙은 “감사합니다”에는 감사 답만 보내지 않고, 질문에 답해요.
              </Faq>
              <Faq q="외국인 게스트는요?">게스트가 쓴 말(영어·중국어·일본어)로 답해요. 규칙을 만들 때 [번역해서 채우기]로 미리 만들어 두세요.</Faq>
              <Faq q="에어비앤비 앱에서 제가 직접 답했는데 수신함에 남아 있어요.">
                같은 게스트의 다음 메시지가 오거나 하루가 지나면 ‘앱에서 처리’로 옮겨져요. 바로 치우고 싶으면 [무시]를 누르세요.
              </Faq>
              <Faq q="다른 공동 호스트가 앱에서 답하면요?">{PRODUCT_NAME}이 알아보고 그 대화를 ‘앱에서 처리’로 옮겨요. 같은 질문에 또 답하지 않아요.</Faq>
              <Faq q="자동 발송으로 잘못된 답이 나갔어요.">
                한 번 나간 답장은 되돌릴 수 없어요. 에어비앤비 앱에서 바로 바른 내용을 보내 주시고, 그 규칙의 키워드나 답을 고쳐 주세요. 걱정되면 보내는 방식을 ‘확인 후 발송’으로 돌려 두세요.
              </Faq>
              <Faq q="맞는 규칙이 없는 질문이 왔어요.">수신함에서 직접 답해 주세요. 자주 오는 질문이면 [이 메시지로 규칙 만들기]로 바로 규칙을 만들어 두세요.</Faq>
              <Faq q="메시지가 수신함에 안 들어와요.">
                ① 2단계 초대가 끝났는지 ② 숙소 정보의 리스팅 제목이 에어비앤비 제목과 같은지 ③ 에어비앤비 앱에서 메시지를 먼저 읽지 않았는지 확인해 주세요. 보통 5분 안에 들어와요.
              </Faq>
              <Faq q="숙소가 여러 개예요.">숙소마다 등록하고, 숙소마다 에어비앤비에서 초대해요. 첫 화면에서 숙소별로 답할 메시지 수를 볼 수 있어요.</Faq>
            </div>
          </Step>

          <Step id="s9" n={9} title="꼭 알아 두세요">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>예약하기 전 게스트에게는 에어비앤비가 링크와 사진을 막아요. 그래서 글만 나가요.</li>
              <li>현관 비밀번호 숫자와 개인 전화번호는 규칙에 넣지 마세요.</li>
              <li>에어비앤비 앱에서 메시지를 먼저 읽어 버리면 알림 메일이 안 와서 {PRODUCT_NAME}이 못 볼 수 있어요.</li>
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

const TOC: [string, string][] = [
  ["s1", "숙소 등록하기"],
  ["s2", "에어비앤비에서 포포톡 초대하기"],
  ["s3", "자동응답 규칙 만들기"],
  ["s4", "잘 되는지 미리 보기"],
  ["s5", "맛집·장소 추천 관리하기"],
  ["s6", "수신함에서 답장 보내기"],
  ["s7", "보내는 방식 고르기 (직접 / 자동)"],
  ["s8", "자주 묻는 질문"],
  ["s9", "꼭 알아 두세요"],
];

function Step({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <li id={id} className="scroll-mt-20">
      <h2 className="flex items-center gap-3 text-xl font-bold text-gray-900">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-bold text-white">{n}</span>
        {title}
      </h2>
      <div className="mt-4 space-y-5 text-[15px] leading-relaxed text-gray-700">{children}</div>
    </li>
  );
}

function Sub({ children }: { children: React.ReactNode }) {
  return <h3 className="pt-3 text-base font-semibold text-gray-900">{children}</h3>;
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

function Check({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 h-5 w-5 shrink-0 rounded-md border-2 border-rose-300" aria-hidden />
      <a href={href} className="hover:text-rose-600 hover:underline">
        {children}
      </a>
    </li>
  );
}

/** 첫 소개의 보내는 방법 카드. 누르면 그 단계로 간다. */
function Way({ icon, name, href, children }: { icon: string; name: string; href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="block rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 hover:border-rose-200 hover:bg-rose-50/50">
      <div className="font-semibold text-gray-900">
        <span className="mr-1">{icon}</span>
        {name}
      </div>
      <div className="mt-0.5 text-sm text-gray-600">{children}</div>
    </a>
  );
}

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="mt-1 space-y-1">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="shrink-0 text-rose-500">{i + 1}.</span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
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

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border border-gray-200 bg-white px-4 py-3">
      <summary className="cursor-pointer list-none font-medium text-gray-900">
        <span className="mr-1 text-rose-500 group-open:hidden">+</span>
        <span className="mr-1 hidden text-rose-500 group-open:inline">−</span>
        {q}
      </summary>
      <p className="mt-2 text-sm text-gray-600">{children}</p>
    </details>
  );
}

function Note({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700">
      <div className="font-semibold text-gray-900">{title}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">💡 {children}</p>;
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-gray-100 px-1 text-[13px]">{children}</code>;
}
