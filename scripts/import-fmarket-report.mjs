#!/usr/bin/env node
/**
 * Import file asset report của Fmarket vào Supabase.
 *
 * Cách dùng:
 *   node scripts/import-fmarket-report.mjs <file.json>            # chỉ xem trước
 *   node scripts/import-fmarket-report.mjs <file.json> --apply    # ghi vào DB
 *
 * Mỗi dòng trong report là một lô mua, được map thành một giao dịch:
 *   trade_date = purchase_date
 *   nav        = purchase_nav_vnd
 *   units      = quantity
 *   amount     = market_value_vnd - profit_loss_vnd (giá vốn)
 *
 * Import lại cùng một file sẽ bỏ qua các lô đã có (so khớp theo
 * fund_code + ngày + NAV + số CCQ), nên chạy nhiều lần không bị nhân đôi.
 */

import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const SUPPORTED_FUNDS = {
  MBVF: { name: "QUỸ ĐẦU TƯ GIÁ TRỊ MB CAPITAL", productId: 47 },
  VNDBF: { name: "QUỸ ĐẦU TƯ TRÁI PHIẾU VND", productId: 37 },
  VESAF: {
    name: "QUỸ ĐẦU TƯ CỔ PHIẾU TĂNG TRƯỞNG CHIẾN LƯỢC VINACAPITAL",
    productId: 23,
  },
  VMEEF: {
    name: "QUỸ ĐẦU TƯ CỔ PHIẾU KINH TẾ HIỆN ĐẠI VINACAPITAL",
    productId: 68,
  },
};

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      let value = match[2].trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(match[1] in process.env)) process.env[match[1]] = value;
    }
  }
}

function usage(message) {
  if (message) console.error(`Lỗi: ${message}\n`);
  console.error(
    "Cách dùng: node scripts/import-fmarket-report.mjs <file.json> [--apply]",
  );
  process.exit(1);
}

function fingerprint(row) {
  return [
    row.fund_code,
    row.trade_date,
    Number(row.nav).toFixed(4),
    Number(row.units).toFixed(4),
  ].join("|");
}

function parseAmountVnd(value) {
  return Math.round(Number(value) * 100) / 100;
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const file = args.find((arg) => !arg.startsWith("--"));

  if (!file) usage("thiếu đường dẫn file JSON");
  if (!fs.existsSync(file)) usage(`không tìm thấy file "${file}"`);

  const report = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(report.transactions)) {
    usage("file không có mảng transactions");
  }

  const note = `Fmarket import ${report.report_date ?? "unknown"}`;
  const rows = [];
  const invalid = [];
  const inFileKeys = new Set();
  let inFileDuplicates = 0;

  for (const tx of report.transactions) {
    const code = String(tx.fund_code ?? "").toUpperCase();
    const nav = Number(tx.purchase_nav_vnd);
    const units = Number(tx.quantity);
    const cost =
      tx.market_value_vnd !== undefined && tx.profit_loss_vnd !== undefined
        ? Number(tx.market_value_vnd) - Number(tx.profit_loss_vnd)
        : units * nav;

    if (
      !SUPPORTED_FUNDS[code] ||
      !tx.purchase_date ||
      !Number.isFinite(nav) ||
      !Number.isFinite(units) ||
      !Number.isFinite(cost) ||
      nav <= 0 ||
      units <= 0 ||
      cost <= 0
    ) {
      invalid.push(tx);
      continue;
    }

    const row = {
      fund_code: code,
      trade_date: tx.purchase_date,
      amount: parseAmountVnd(cost),
      nav,
      units,
      note,
    };

    const key = fingerprint(row);
    if (inFileKeys.has(key)) {
      inFileDuplicates += 1;
      continue;
    }
    inFileKeys.add(key);
    rows.push(row);
  }

  console.log(`File: ${file}`);
  console.log(
    `Report: ${report.report_date ?? "?"} | ${report.transactions.length} lô mua | ${rows.length} hợp lệ | ${invalid.length} bỏ qua | ${inFileDuplicates} trùng trong file`,
  );

  const perFund = new Map();
  for (const row of rows) {
    const entry = perFund.get(row.fund_code) ?? { count: 0, cost: 0 };
    entry.count += 1;
    entry.cost += row.amount;
    perFund.set(row.fund_code, entry);
  }
  for (const [code, entry] of [...perFund].sort()) {
    console.log(`  ${code}: ${entry.count} lô | giá vốn ${entry.cost.toLocaleString("vi-VN")} ₫`);
  }

  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.log("\nChưa có Supabase env (.env.local) — chỉ chạy dry-run.");
    process.exitCode = apply ? 1 : 0;
    return;
  }

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const authEmail = process.env.SUPABASE_AUTH_EMAIL;
  const authPassword = process.env.SUPABASE_AUTH_PASSWORD;
  if (authEmail && authPassword) {
    const { error: authError } = await db.auth.signInWithPassword({
      email: authEmail,
      password: authPassword,
    });
    if (authError) {
      console.error(`Đăng nhập Supabase thất bại: ${authError.message}`);
      process.exit(1);
    }
  } else {
    console.warn(
      "Không có SUPABASE_AUTH_EMAIL/SUPABASE_AUTH_PASSWORD — nếu RLS đã bật, thao tác đọc/ghi có thể bị từ chối.",
    );
  }

  const { data: existing, error: readError } = await db
    .from("transactions")
    .select("fund_code, trade_date, nav, units");

  if (readError) {
    console.error(`\nKhông đọc được bảng transactions: ${readError.message}`);
    process.exit(1);
  }

  const existingKeys = new Set((existing ?? []).map(fingerprint));
  const toInsert = rows.filter((row) => !existingKeys.has(fingerprint(row)));

  console.log(
    `\nĐã có trong DB: ${rows.length - toInsert.length} lô trùng | sẽ thêm: ${toInsert.length} lô`,
  );

  if (!apply) {
    console.log(
      "Dry-run: chưa ghi gì. Chạy lại với --apply để import thật.",
    );
    return;
  }

  if (toInsert.length === 0) {
    console.log("Không có gì để import.");
    return;
  }

  const fundRows = Object.entries(SUPPORTED_FUNDS).map(([code, fund]) => ({
    code,
    name: fund.name,
    product_id: fund.productId,
  }));
  const { error: fundError } = await db
    .from("funds")
    .upsert(fundRows, { onConflict: "code" });
  if (fundError) {
    console.error(`Không upsert được bảng funds: ${fundError.message}`);
    process.exit(1);
  }

  let inserted = 0;
  for (let index = 0; index < toInsert.length; index += 100) {
    const batch = toInsert.slice(index, index + 100);
    const { error } = await db.from("transactions").insert(batch);
    if (error) {
      console.error(`Lỗi khi insert batch ${index}: ${error.message}`);
      console.error(`Đã ghi ${inserted}/${toInsert.length} lô trước khi dừng.`);
      process.exit(1);
    }
    inserted += batch.length;
  }

  console.log(`\nĐã import ${inserted} lô mua vào Supabase.`);
  console.log(`Mở lại app và chọn từng quỹ để xem tổng hợp.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
