import { describe, expect, it } from "vitest";
import { SIZE_BUCKETS, sizeBucketFromAmount } from "../../src/lib/sizeBucket";

describe("sizeBucketFromAmount", () => {
  it("buckets amounts", () => {
    expect(sizeBucketFromAmount(999)).toBe("<1k");
    expect(sizeBucketFromAmount(1000)).toBe("1k-5k");
    expect(sizeBucketFromAmount(20000)).toBe("5k-20k");
    expect(sizeBucketFromAmount(20001)).toBe(">20k");
  });

  it("lists every bucket including unknown", () => {
    expect(SIZE_BUCKETS).toEqual(["<1k", "1k-5k", "5k-20k", ">20k", "unknown"]);
  });
});
