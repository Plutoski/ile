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

  it("keeps Ilé's tag even if the variable is set to Ilé's own wallet", async () => {
    const c = await load({ AGENT_ADDRESS: "0x2e5b3e46db5d842ef5be17867900c428e635eb51", ATTRIBUTION_CODE: "", GITHUB_REPOSITORY: "Plutoski/ile" });
    expect(c.ATTRIBUTION_CODE).toBe("celo_10e86a43fdc3");
  });

  it("gives a fork without its own tag one made from its repository, never Ilé's", async () => {
    const c = await load({ AGENT_ADDRESS: "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266", ATTRIBUTION_CODE: "", GITHUB_REPOSITORY: "someone/ile" });
    expect(c.ATTRIBUTION_CODE).toMatch(/^celo_[0-9a-f]{12}$/);
    expect(c.ATTRIBUTION_CODE).not.toBe("celo_10e86a43fdc3");
    vi.unstubAllEnvs();
    await expect(load({ AGENT_ADDRESS: "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266", ATTRIBUTION_CODE: "", GITHUB_REPOSITORY: "" })).rejects.toThrow(/set ATTRIBUTION_CODE/);
  });

  it("refuses a mistyped wallet or tag instead of running with it", async () => {
    await expect(load({ AGENT_ADDRESS: "0x123" })).rejects.toThrow(/invalid/);
    vi.unstubAllEnvs();
    await expect(load({ ATTRIBUTION_CODE: "Celo Tag!" })).rejects.toThrow(/letters, digits and underscores/);
  });

  it("accepts a tag or wallet typed in capitals", async () => {
    const c = await load({ AGENT_ADDRESS: "0XF39FD6E51AAD88F6F4CE6AB8827279CFFFB92266".replace("0X", "0x"), ATTRIBUTION_CODE: " CELO_ABC123 " });
    expect(c.AGENT_ADDRESS).toBe("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266");
    expect(c.ATTRIBUTION_CODE).toBe("celo_abc123");
  });
});
