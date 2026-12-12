#!/usr/bin/env node
/**
 * Import giao dịch mua vàng vào Supabase.
 *
 * Cách dùng:
 *   node scripts/import-gold-transactions.mjs <file.json> [--code=DOHCML] [--unit=chi] [--apply]
 *
 * Mặc định: gold_code = DOHCML, đơn vị trong file là "chỉ".
 * File cần có mảng transactions với các field:
 *   date, purchase_amount_vnd, quantity, unit_price_vnd
 *
 * DB lưu theo đơn vị chuẩn là LƯỢNG:
 *   quantity_luong = quantity / 10  (nếu file tính theo chỉ)
 *   price_luong    = unit_price_vnd * 10
 *
 * Chạy lại cùng file sẽ bỏ qua các lần mua đã có (khớp theo
 * gold_code + ngày + giá + số lượng).
 */

import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const SUPPORTED_CODES = {
  DOHCML: "DOJI HCM",
  SJ9999: "Nhẫn SJC 9999",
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
    "Cách dùng: node scripts/import-gold-transactions.mjs <file.json> [--code=DOHCML] [--unit=chi] [--apply]",
  );
  process.exit(1);
}

function fingerprint(row) {
  return [
    row.gold_code,
    row.trade_date,
    Number(row.price).toFixed(2),
    Number(row.quantity).toFixed(6),
  ].join("|");
}

function formatNumber(value, digits = 2) {
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

async function main() {
  const args = process.argv.slice(2);
  const options = { apply: false, code: "DOHCML", unit: "chi", file: null };

  for (const arg of args) {
    if (arg === "--apply") options.apply = true;
    else if (arg.startsWith("--code=")) options.code = arg.slice(7).toUpperCase();
    else if (arg.startsWith("--unit=")) options.unit = arg.slice(7).toLowerCase();
    else if (!arg.startsWith("--")) options.file = arg;
  }

  if (!options.file) usage("thiếu đường dẫn file JSON");
  if (!fs.existsSync(options.file)) usage(`không tìm thấy file "${options.file}"`);
  if (!SUPPORTED_CODES[options.code]) {
    usage(`mã vàng "${options.code}" không hỗ trợ (dùng DOHCML hoặc SJ9999)`);
  }
  if (options.unit !== "chi" && options.unit !== "luong") {
    usage("--unit phải là chi hoặc luong");
  }

  const report = JSON.parse(fs.readFileSync(options.file, "utf8"));
  if (!Array.isArray(report.transactions)) {
    usage("file không có mảng transactions");
  }

  const divisor = options.unit === "chi" ? 10 : 1;
  const note = `Import ${options.code}`;
  const rows = [];
  const invalid = [];
  const seen = new Set();
  let duplicates = 0;

  for (const tx of report.transactions) {
    const quantityUnit = Number(tx.quantity);
    const unitPrice = Number(tx.unit_price_vnd);
    const amount = Number(tx.purchase_amount_vnd);

    if (
      !tx.date ||
      !Number.isFinite(quantityUnit) ||
      !Number.isFinite(unitPrice) ||
      !Number.isFinite(amount) ||
      quantityUnit <= 0 ||
      unitPrice <= 0 ||
      amount <= 0
    ) {
      invalid.push(tx);
      continue;
    }

    const row = {
      gold_code: options.code,
      trade_date: tx.date,
      amount: Math.round(amount * 100) / 100,
      price: Math.round(unitPrice * divisor * 100) / 100,
      quantity: quantityUnit / divisor,
      note,
    };

    const key = fingerprint(row);
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }
    seen.add(key);
    rows.push(row);
  }

  console.log(`File: ${options.file}`);
  console.log(
    `Đơn vị file: ${options.unit === "chi" ? "chỉ" : "lượng"} → lưu DB theo lượng (1 lượng = 10 chỉ)`,
  );
  console.log(
    `Giao dịch: ${report.transactions.length} | hợp lệ ${rows.length} | bỏ qua ${invalid.length} | trùng trong file ${duplicates}`,
  );

  const totalAmount = rows.reduce((sum, row) => sum + row.amount, 0);
  const totalLuong = rows.reduce((sum, row) => sum + row.quantity, 0);
  console.log(
    `Tổng: ${formatNumber(totalLuong, 4)} lượng (${formatNumber(totalLuong * 10, 2)} chỉ) | vốn ${formatNumber(totalAmount, 0)} ₫`,
  );
  if (report.summary?.total_purchase_amount_vnd) {
    console.log(
      `File summary: ${formatNumber(Number(report.summary.total_purchase_amount_vnd), 0)} ₫ | ${formatNumber(Number(report.summary.total_quantity ?? 0), 2)} đơn vị file`,
    );
  }

  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.log("\nChưa có Supabase env (.env.local) — chỉ chạy dry-run.");
    process.exitCode = options.apply ? 1 : 0;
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
    .from("gold_transactions")
    .select("gold_code, trade_date, price, quantity")
    .eq("gold_code", options.code);

  if (readError) {
    console.error(`\nKhông đọc được bảng gold_transactions: ${readError.message}`);
    console.error("Đã chạy supabase/gold.sql chưa?");
    process.exit(1);
  }

  const existingKeys = new Set((existing ?? []).map(fingerprint));
  const toInsert = rows.filter((row) => !existingKeys.has(fingerprint(row)));

  console.log(
    `\nĐã có trong DB: ${rows.length - toInsert.length} giao dịch trùng | sẽ thêm: ${toInsert.length}`,
  );

  if (!options.apply) {
    console.log("Dry-run: chưa ghi gì. Chạy lại với --apply để import thật.");
    return;
  }

  if (toInsert.length === 0) {
    console.log("Không có gì để import.");
    return;
  }

  let inserted = 0;
  for (let index = 0; index < toInsert.length; index += 100) {
    const batch = toInsert.slice(index, index + 100);
    const { error } = await db.from("gold_transactions").insert(batch);
    if (error) {
      console.error(`Lỗi khi insert batch ${index}: ${error.message}`);
      console.error(`Đã ghi ${inserted}/${toInsert.length} giao dịch trước khi dừng.`);
      process.exit(1);
    }
    inserted += batch.length;
  }

  console.log(`\nĐã import ${inserted} giao dịch vàng ${options.code} vào Supabase.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
