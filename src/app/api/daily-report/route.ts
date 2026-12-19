import { timingSafeEqual } from "node:crypto";
import { buildDailyReport } from "@/lib/daily-report";
import { escapeHtml, sendTelegramMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

function isAuthorized(request: Request, secret: string): boolean {
  const provided = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  if (providedBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(providedBuffer, expectedBuffer);
}

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json(
      { error: "Thiếu CRON_SECRET trong biến môi trường" },
      { status: 500 },
    );
  }

  if (!isAuthorized(request, secret)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const report = await buildDailyReport();
    await sendTelegramMessage(report.message);

    return Response.json({
      ok: true,
      date: report.dateLabel,
      totalValue: report.totalValue,
      dailyDelta: report.dailyDelta,
      savingsValue: report.savingsValue,
      savingsDelta: report.savingsDelta,
      failures: report.failures,
      message: report.message,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi không xác định";

    try {
      await sendTelegramMessage(
        `<b>FundTrack: không tạo được báo cáo</b>\n${escapeHtml(message)}`,
      );
    } catch {
      // Không gửi được cả tin lỗi (thiếu token/chat id) — bỏ qua.
    }

    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return handle(request);
}

export async function GET(request: Request) {
  return handle(request);
}
