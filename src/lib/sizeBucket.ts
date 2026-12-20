export const SIZE_BUCKETS = ["<1k", "1k-5k", "5k-20k", ">20k", "unknown"] as const;
export type SizeBucket = (typeof SIZE_BUCKETS)[number];

export function sizeBucketFromAmount(amount: number): Exclude<SizeBucket, "unknown"> {
  if (amount < 1000) return "<1k";
  if (amount <= 5000) return "1k-5k";
  if (amount <= 20000) return "5k-20k";
  return ">20k";
}
