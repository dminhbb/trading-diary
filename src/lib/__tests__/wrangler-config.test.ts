import { afterEach, describe, expect, it, vi } from "vitest";
import { getPlatformProxy } from "wrangler";

describe("wrangler.jsonc", () => {
  afterEach(() => vi.unstubAllEnvs());

  // `opennextjs-cloudflare deploy` gọi getPlatformProxy trên máy build của Cloudflare, nơi không có database local,
  // không có .env và không có biến CLOUDFLARE_HYPERDRIVE_*.
  it("nạp được binding mà không cần biến môi trường của máy lập trình", async () => {
    vi.stubEnv("CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE", undefined);

    const proxy = await getPlatformProxy<{ HYPERDRIVE?: { connectionString: string } }>({ envFiles: [], persist: false });

    expect(proxy.env.HYPERDRIVE?.connectionString).toBeTruthy();
    await proxy.dispose();
  });
});
