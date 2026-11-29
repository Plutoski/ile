import { afterEach, describe, expect, it, vi } from "vitest";

// Running Ilé for another family: a fork sets its own wallet and tag as repository variables.
const load = async (env: Record<string, string>) => {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("../src/config.js");
};
afterEach(() => vi.unstubAllEnvs());

describe("running Ilé from a fork", () => {
  it("uses Ilé's own wallet and tag when the variables are unset or empty, as GitHub passes them", async () => {
    const c = await load({ AGENT_ADDRESS: "", ATTRIBUTION_CODE: "" });
    expect(c.AGENT_ADDRESS).toBe("0x2E5b3E46Db5d842EF5be17867900C428E635eB51");
    expect(c.ATTRIBUTION_CODE).toBe("celo_10e86a43fdc3");
  });

  it("uses the fork's wallet and tag when they are set", async () => {
    const c = await load({ AGENT_ADDRESS: "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266", ATTRIBUTION_CODE: "celo_abc123" });
    expect(c.AGENT_ADDRESS).toBe("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266");
    expect(c.ATTRIBUTION_CODE).toBe("celo_abc123");
  });

  it("refuses a mistyped wallet or tag instead of running with it", async () => {
    await expect(load({ AGENT_ADDRESS: "0x123" })).rejects.toThrow(/invalid/);
    vi.unstubAllEnvs();
    await expect(load({ ATTRIBUTION_CODE: "Celo Tag!" })).rejects.toThrow(/lowercase/);
  });
});
