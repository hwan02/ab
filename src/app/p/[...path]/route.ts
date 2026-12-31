import { NextRequest, NextResponse } from "next/server";
import { IMMUTABLE_CACHE, isSafeStoragePath, serveStorageImage } from "@/lib/airbnb/photoLink";

/**
 * 손님에게 보낸 사진을 포포톡 주소로 보여 준다(/p/<property-photos 버킷 안 경로>).
 * 우리 버킷의 공개 이미지만 대신 보여 주고, 다른 주소는 열지 않는다.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const joined = (path ?? []).map((p) => decodeURIComponent(p)).join("/");
  if (!isSafeStoragePath(joined)) return new NextResponse("Not found", { status: 404 });
  return serveStorageImage(joined, IMMUTABLE_CACHE);
}
