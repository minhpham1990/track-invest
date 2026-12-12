export type GoldOption = {
  code: string;
  name: string;
};

export const GOLD_OPTIONS: GoldOption[] = [
  { code: "DOHCML", name: "DOJI HCM" },
  { code: "SJ9999", name: "Nhẫn SJC 9999" },
];

export const DEFAULT_GOLD_CODE = "DOHCML";

export function isGoldCode(value: string): boolean {
  return GOLD_OPTIONS.some((option) => option.code === value);
}

export function getGoldName(code: string): string {
  return GOLD_OPTIONS.find((option) => option.code === code)?.name ?? code;
}
