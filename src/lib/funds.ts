export type FundOption = {
  code: string;
  name: string;
};

export const FUND_OPTIONS: FundOption[] = [
  { code: "MBVF", name: "QUỸ ĐẦU TƯ GIÁ TRỊ MB CAPITAL" },
  { code: "VNDBF", name: "QUỸ ĐẦU TƯ TRÁI PHIẾU VND" },
  {
    code: "VESAF",
    name: "QUỸ ĐẦU TƯ CỔ PHIẾU TĂNG TRƯỞNG CHIẾN LƯỢC VINACAPITAL",
  },
  {
    code: "VMEEF",
    name: "QUỸ ĐẦU TƯ CỔ PHIẾU KINH TẾ HIỆN ĐẠI VINACAPITAL",
  },
];

export const DEFAULT_FUND_CODE = "MBVF";

export function isFundCode(value: string): boolean {
  return FUND_OPTIONS.some((fund) => fund.code === value);
}

export function getFundName(code: string): string {
  return FUND_OPTIONS.find((fund) => fund.code === code)?.name ?? code;
}
