import { notFound } from "next/navigation";
import { isSafeStoragePath, isVideoPath, storageUrl } from "@/lib/airbnb/photoLink";

export const metadata = {
  title: "포포톡 · Video",
  robots: { index: false, follow: false },
};

/**
 * 손님에게 보낸 안내 영상(/v/<property-photos 버킷 안 경로>).
 * 주소창은 포포톡 주소로 두고, 영상은 저장소에서 바로 재생한다(Vercel 전송량을 쓰지 않음).
 * 우리 버킷의 영상 파일만 연다.
 */
export default async function VideoPage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const joined = (path ?? []).map((p) => decodeURIComponent(p)).join("/");
  if (!isSafeStoragePath(joined) || !isVideoPath(joined)) notFound();
  const src = storageUrl(joined);
  if (!src) notFound();
  return (
    <main className="flex min-h-dvh items-center justify-center bg-black">
      <video src={`${src}#t=0.1`} controls playsInline preload="metadata" className="max-h-dvh w-full max-w-[720px]" />
    </main>
  );
}
