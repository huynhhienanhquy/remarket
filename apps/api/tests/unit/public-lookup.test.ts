import { describe, expect, it, vi } from "vitest";
import { publicLookup } from "../../src/shared/public-lookup.js";

describe("public lookup", () => {
  it("deduplicates concurrent reads and expires successful values", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(100);
    try {
      const load = vi.fn().mockResolvedValueOnce("first").mockResolvedValueOnce("second");
      const lookup = publicLookup(load, 50);
      expect(await Promise.all([lookup.read(), lookup.read()])).toEqual(["first", "first"]);
      clock.mockReturnValue(149);
      expect(await lookup.read()).toBe("first");
      clock.mockReturnValue(150);
      expect(await lookup.read()).toBe("second");
      expect(load).toHaveBeenCalledTimes(2);
    } finally {
      clock.mockRestore();
    }
  });

  it("discards an invalidated future result and retries rejected reads", async () => {
    let finishOld!: (value: string) => void;
    const load = vi.fn().mockImplementationOnce(() => new Promise<string>((resolve) => { finishOld = resolve; }))
      .mockRejectedValueOnce(new Error("database unavailable")).mockResolvedValueOnce("fresh");
    const lookup = publicLookup(load, 1000);
    const first = lookup.read();
    lookup.invalidate();
    await expect(lookup.read()).rejects.toThrow("database unavailable");
    expect(await lookup.read()).toBe("fresh");
    finishOld("old");
    expect(await first).toBe("old");
    expect(await lookup.read()).toBe("fresh");
    expect(load).toHaveBeenCalledTimes(3);
  });
});
