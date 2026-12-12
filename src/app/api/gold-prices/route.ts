import { getGoldPrices } from "@/lib/gold";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code") ?? "DOHCML";

  try {
    const data = await getGoldPrices(code);
    return Response.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không lấy được giá vàng";
    return Response.json({ error: message }, { status: 502 });
  }
}
