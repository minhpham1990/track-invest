import { getFundNav } from "@/lib/fmarket";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code") ?? "MBVF";

  try {
    const data = await getFundNav(code);
    return Response.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không lấy được dữ liệu NAV";
    return Response.json({ error: message }, { status: 502 });
  }
}
