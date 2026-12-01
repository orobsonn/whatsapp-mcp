import { confirmationPage } from "../src/pages";
import { beforeAll, afterEach, describe, expect, it, vi } from "vitest";
import { env, createExecutionContext } from "cloudflare:test";
import worker from "../src/index";
import type { Env } from "../src/env";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import {
  requireOwner,
  requireMcpOwner,
  humanConfirmation,
  createOAuthProvider,
  type AuthEnv,
} from "../src/auth";

const settings = () =>
  ({
    ...env,
    PUBLIC_ORIGIN: "https://personal.example",
    DEVELOPMENT: "false",
    ACCESS_ISSUER: "https://owner.cloudflareaccess.com",
    ACCESS_AUD: "app-audience",
    OWNER_SUB: "owner-subject",
    INSTALLATION_EPOCH: "epoch-1",
    MAINTENANCE: "false",
  }) as AuthEnv;
let privateKey: CryptoKey;
let publicJwk: Record<string, unknown>;
beforeAll(async () => {
  const pair = await generateKeyPair("RS256", { extractable: true });
  privateKey = pair.privateKey;
  publicJwk = {
    ...(await exportJWK(pair.publicKey)),
    kid: "synthetic-key",
    alg: "RS256",
  };
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
async function jwt(overrides: Record<string, unknown> = {}) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    iss: settings().ACCESS_ISSUER,
    aud: settings().ACCESS_AUD,
    sub: settings().OWNER_SUB,
    iat: now,
    exp: now + 300,
    ...overrides,
  })
    .setProtectedHeader({ alg: "RS256", kid: "synthetic-key" })
    .sign(privateKey);
}
function jwks() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request) => {
      expect(String(input)).toBe(
        "https://owner.cloudflareaccess.com/cdn-cgi/access/certs",
      );
      return Response.json({ keys: [publicJwk] });
    }),
  );
}
async function ownerRequest(
  path = "/confirm/send/action-1",
  init: RequestInit = {},
) {
  return new Request(`https://personal.example${path}`, {
    ...init,
    headers: { "Cf-Access-Jwt-Assertion": await jwt(), ...init.headers },
  });
}
const proposal = {
  purpose: "send" as const,
  resourceId: "action-1",
  envelope: { text: "<script>steal()</script>", target: "group-1" },
  summary: "Grupo <img onerror=steal()>",
};

describe("owner identity and revocation", () => {
  it("verifies the synthetic Access signature, audience, issuer and fixed subject", async () => {
    jwks();
    await expect(
      requireOwner(await ownerRequest(), settings()),
    ).resolves.toEqual({ sub: "owner-subject", epoch: "epoch-1" });
  });
  it.each([
    { iss: "https://attacker.example" },
    { aud: "other-app" },
    { sub: "other-owner" },
    { exp: 1 },
    { exp: undefined },
  ])("rejects invalid Access claims %o", async (claims) => {
    jwks();
    const req = new Request("https://personal.example/confirm", {
      headers: { "Cf-Access-Jwt-Assertion": await jwt(claims) },
    });
    await expect(requireOwner(req, settings())).rejects.toThrow();
  });
  it("accepts an Access cookie but never substitutes a bearer MCP token", async () => {
    jwks();
    await expect(
      requireOwner(
        new Request("https://personal.example/", {
          headers: { cookie: `CF_Authorization=${await jwt()}` },
        }),
        settings(),
      ),
    ).resolves.toMatchObject({ sub: "owner-subject" });
    await expect(
      requireOwner(
        new Request("https://personal.example/", {
          headers: { Authorization: `Bearer ${await jwt()}` },
        }),
        settings(),
      ),
    ).rejects.toThrow();
  });
  it("blocks stale epochs, another subject, maintenance and missing configuration", () => {
    expect(() =>
      requireMcpOwner({ sub: "owner-subject", epoch: "epoch-0" }, settings()),
    ).toThrow();
    expect(() =>
      requireMcpOwner({ sub: "other", epoch: "epoch-1" }, settings()),
    ).toThrow();
    expect(() =>
      requireMcpOwner(
        { sub: "owner-subject", epoch: "epoch-1" },
        { ...settings(), MAINTENANCE: "true" },
      ),
    ).toThrow();
    expect(() =>
      requireMcpOwner(
        { sub: "owner-subject", epoch: "" },
        { ...settings(), INSTALLATION_EPOCH: "" },
      ),
    ).toThrow();
  });
});

describe("separate human confirmation", () => {
  it("GET escapes untrusted content, disallows frames and never invokes effects", async () => {
    jwks();
    const effect = vi.fn();
    const response = await humanConfirmation(
      await ownerRequest(),
      settings(),
      proposal,
      effect,
    );
    const body = await response.text();
    expect(body).toContain("&lt;script&gt;");
    expect(body).not.toContain("<img");
    expect(body).toContain('type="hidden" name="nonce"');
    expect(response.headers.get("content-security-policy")).toContain(
      "frame-ancestors 'none'",
    );
    expect(response.headers.get("referrer-policy")).toBe("same-origin");
    expect(effect).not.toHaveBeenCalled();
  });
  it("requires exact Origin then consumes a nonce only once and binds its envelope", async () => {
    jwks();
    const effect = vi.fn(async (proof) => Response.json(proof));
    const get = await humanConfirmation(
      await ownerRequest(),
      settings(),
      proposal,
      effect,
    );
    const nonce = (await get.text()).match(/name="nonce" value="([^"]+)"/)![1];
    const submit = async (origin: string, data = proposal) =>
      humanConfirmation(
        await ownerRequest(undefined, {
          method: "POST",
          headers: {
            Origin: origin,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ nonce }),
        }),
        settings(),
        data,
        effect,
      );
    expect((await submit("null")).status).toBe(403);
    expect((await submit("https://attacker.example")).status).toBe(403);
    expect(
      (
        await submit("https://personal.example", {
          ...proposal,
          envelope: { text: "changed", target: "group-1" },
        })
      ).status,
    ).toBe(403);
    expect((await submit("https://personal.example")).status).toBe(200);
    expect(effect).toHaveBeenCalledTimes(1);
    expect(effect.mock.calls[0][0]).toMatchObject({
      sub: "owner-subject",
      epoch: "epoch-1",
      purpose: "send",
      resourceId: "action-1",
    });
    expect((await submit("https://personal.example")).status).toBe(403);
  });
  it("rejects old epoch and expired confirmations", async () => {
    jwks();
    const effect = vi.fn();
    const get = await humanConfirmation(
      await ownerRequest(),
      settings(),
      proposal,
      effect,
    );
    const nonce = (await get.text()).match(/name="nonce" value="([^"]+)"/)![1];
    const post = await ownerRequest(undefined, {
      method: "POST",
      headers: {
        Origin: "https://personal.example",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ nonce }),
    });
    expect(
      (
        await humanConfirmation(
          post,
          { ...settings(), INSTALLATION_EPOCH: "epoch-2" },
          proposal,
          effect,
        )
      ).status,
    ).toBe(403);
    await env.DB.prepare("UPDATE auth_nonces SET expires_at = 0").run();
    const retry = await ownerRequest(undefined, {
      method: "POST",
      headers: {
        Origin: "https://personal.example",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ nonce }),
    });
    expect(
      (await humanConfirmation(retry, settings(), proposal, effect)).status,
    ).toBe(403);
    expect(effect).not.toHaveBeenCalled();
  });
});

async function codeChallenge(verifier: string) {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
  );
  return btoa(String.fromCharCode(...digest))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Exercise the installed provider and real Worker KV, not a mocked token issuer.
async function oauthSession() {
  jwks();
  let current = settings();
  const api = createOAuthProvider({
    fetch: async (_request, _env, ctx) => Response.json(ctx.props),
  });
  const call = (path: string, init: RequestInit = {}) =>
    api.fetch(new Request(`https://personal.example${path}`, init), current, createExecutionContext());
  const registered = await call("/oauth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      redirect_uris: ["https://client.example/callback"],
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
    }),
  });
  expect(registered.status).toBe(201);
  const { client_id } = await registered.json() as { client_id: string };
  async function authorizeAgain() {
    const verifier = "b".repeat(43);
    const query = new URLSearchParams({
      client_id, redirect_uri: "https://client.example/callback",
      response_type: "code", scope: "mcp offline_access",
      code_challenge: await codeChallenge(verifier), code_challenge_method: "S256",
      resource: "https://personal.example/mcp",
    });
    const consent = await api.fetch(await ownerRequest(`/authorize?${query}`), current, createExecutionContext());
    expect(consent.status).toBe(200);
    const nonce = (await consent.text()).match(/name="nonce" value="([^"]+)"/)![1];
    const approved = await api.fetch(await ownerRequest("/authorize", {
      method: "POST", headers: { Origin: "https://personal.example", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ nonce }),
    }), current, createExecutionContext());
    expect(approved.status).toBe(302);
    const response = await exchange({
      grant_type: "authorization_code", code: new URL(approved.headers.get("location")!).searchParams.get("code")!,
      redirect_uri: "https://client.example/callback", code_verifier: verifier,
      resource: "https://personal.example/mcp",
    });
    expect(response.status).toBe(200);
    return await response.json() as { access_token: string; refresh_token: string; expires_in: number };
  }
  function exchange(params: Record<string, string>) {
    return call("/oauth/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id, ...params }),
    });
  }
  const token = await authorizeAgain();
  return { call, exchange, authorizeAgain, token, clientKey: `client:${client_id}`,
    workerExchange: (params: Record<string, string>, overrides: Partial<Env>) => worker.fetch(
      new Request("https://personal.example/oauth/token", {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id, ...params }),
      }), { ...current, RUNTIME_CONFIG: "database", ...overrides } as Env, createExecutionContext()),
    grantKey: `grant:${token.refresh_token.split(":").slice(0, 2).join(":")}`,
    configure: (overrides: Partial<AuthEnv>) => { current = { ...current, ...overrides }; },
  };
}

function oauthClock() {
  const start = Date.now();
  let now = start;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  return {
    start: Math.floor(start / 1000),
    async advance(seconds: number) {
      now = start + seconds * 1000;
      // The KV emulator has a separate clock. Enforce its recorded expirations
      // when advancing the application clock, including expired DCR records.
      let cursor: string | undefined;
      do {
        const page = await env.OAUTH_KV.list({ cursor });
        for (const key of page.keys) {
          if (key.expiration !== undefined && key.expiration <= now / 1000)
            await env.OAUTH_KV.delete(key.name);
        }
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor);
    },
  };
}

describe("OAuth connection lifetime and temporary failures", () => {
  it("does not revoke consent when runtime database resolution temporarily fails", async () => {
    const session = await oauthSession();
    const response = await session.workerExchange({ grant_type: "refresh_token", refresh_token: session.token.refresh_token }, {
      DB: { prepare() { throw new Error("synthetic transient database outage: do-not-disclose"); } } as unknown as D1Database,
    });
    // Exercise the real entry point: runtime resolution happens before OAuth.
    expect(response.status).toBe(503);
    expect(response.headers.get("retry-after")).toBe("5");
    expect(response.headers.has("www-authenticate")).toBe(false);
    expect(await response.text()).not.toContain("do-not-disclose");
    expect(await env.OAUTH_KV.get(session.grantKey)).not.toBeNull();
    expect((await session.exchange({ grant_type: "refresh_token", refresh_token: session.token.refresh_token })).status).toBe(200);
  });

  it("keeps a human recovery page during a runtime database outage", async () => {
    const response = await worker.fetch(new Request("https://personal.example/authorize"), {
      ...settings(), RUNTIME_CONFIG: "database",
      DB: { prepare() { throw new Error("private database error"); } } as unknown as D1Database,
    } as Env, createExecutionContext());
    expect(response.status).toBe(503);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(response.headers.get("retry-after")).toBe("5");
    expect(await response.text()).not.toContain("private database error");
  });

  it("reproduces refresh lineage loss when a previous token is retried", async () => {
    const session = await oauthSession();
    const refresh = (token: string) => session.exchange({ grant_type: "refresh_token", refresh_token: token });
    const first = await refresh(session.token.refresh_token);
    expect(first.status).toBe(200);
    const branchA = await first.json() as typeof session.token;
    // A second request/retry presents the same R0 after R1 was returned.
    const second = await refresh(session.token.refresh_token);
    expect(second.status).toBe(200);
    const branchB = await second.json() as typeof session.token;
    const lost = await refresh(branchA.refresh_token);
    expect(lost.status).toBe(400);
    expect(await lost.json()).toMatchObject({ error: "invalid_grant", error_description: "Invalid refresh token" });
    expect((await refresh(branchB.refresh_token)).status).toBe(200);
  });

  it("reproduces a lost refresh branch when two requests read the same KV grant", async () => {
    const session = await oauthSession();
    const snapshot = await env.OAUTH_KV.get(session.grantKey);
    let grantReads = 0;
    const staleKv = new Proxy(env.OAUTH_KV, {
      get(target, property) {
        if (property === "get") return async (key: string, options: unknown) => {
          if (key === session.grantKey && grantReads++ < 2) return JSON.parse(snapshot!);
          return target.get(key, options as never);
        };
        const value = Reflect.get(target, property);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    session.configure({ OAUTH_KV: staleKv });
    const refresh = (token: string) => session.exchange({ grant_type: "refresh_token", refresh_token: token });
    const responses = await Promise.all([refresh(session.token.refresh_token), refresh(session.token.refresh_token)]);
    expect(responses.map(response => response.status)).toEqual([200, 200]);
    const branches = await Promise.all(responses.map(response => response.json() as Promise<typeof session.token>));
    session.configure({ OAUTH_KV: env.OAUTH_KV });
    const attempts = await Promise.all(branches.map(branch => refresh(branch.refresh_token)));
    expect(attempts.map(response => response.status).sort()).toEqual([200, 400]);
  });

  it("refreshes after a day of inactivity and near day 30 without moving the absolute deadline", async () => {
    const clock = oauthClock();
    const session = await oauthSession();
    const original = await env.OAUTH_KV.get<{ expiresAt: number }>(session.grantKey, "json");
    expect(session.token.expires_in).toBe(300);
    await clock.advance(25 * 3600);
    expect((await session.call("/mcp", { headers: { Authorization: `Bearer ${session.token.access_token}` } })).status).toBe(401);
    let response = await session.exchange({ grant_type: "refresh_token", refresh_token: session.token.refresh_token });
    expect(response.status).toBe(200);
    let token = await response.json() as typeof session.token;
    expect((await session.call("/mcp", { headers: { Authorization: `Bearer ${token.access_token}` } })).status).toBe(200);
    await clock.advance(29 * 86400);
    response = await session.exchange({ grant_type: "refresh_token", refresh_token: token.refresh_token });
    expect(response.status).toBe(200);
    token = await response.json() as typeof session.token;
    const renewed = await env.OAUTH_KV.get<{ expiresAt: number }>(session.grantKey, "json");
    expect(renewed!.expiresAt).toBe(original!.expiresAt);
    await clock.advance(30 * 86400 - 120);
    response = await session.exchange({ grant_type: "refresh_token", refresh_token: token.refresh_token });
    expect(response.status).toBe(200);
    token = await response.json() as typeof session.token;
    expect(token.expires_in).toBe(120);
    await clock.advance(30 * 86400);
    expect((await session.call("/mcp", { headers: { Authorization: `Bearer ${token.access_token}` } })).status).toBe(401);
    response = await session.exchange({ grant_type: "refresh_token", refresh_token: token.refresh_token });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "invalid_grant" });
  });

  it("keeps the registered client for a new consent after the prior grant expires", async () => {
    const clock = oauthClock();
    const session = await oauthSession();
    await clock.advance(31 * 86400);
    const token = await session.authorizeAgain();
    expect((await session.call("/mcp", { headers: { Authorization: `Bearer ${token.access_token}` } })).status).toBe(200);
  });

  it("renews an old 24-hour client but never extends its old 24-hour grant", async () => {
    const clock = oauthClock();
    const session = await oauthSession();
    const client = await env.OAUTH_KV.get<Record<string, unknown>>(session.clientKey, "json");
    const grant = await env.OAUTH_KV.get<Record<string, unknown>>(session.grantKey, "json");
    await env.OAUTH_KV.put(session.clientKey, JSON.stringify({ ...client, registrationExpiresAt: clock.start + 86400 }), { expiration: clock.start + 86400 });
    await env.OAUTH_KV.put(session.grantKey, JSON.stringify({ ...grant, expiresAt: clock.start + 86400 }), { expiration: clock.start + 86400 });
    await clock.advance(13 * 3600);
    const response = await session.exchange({ grant_type: "refresh_token", refresh_token: session.token.refresh_token });
    expect(response.status).toBe(200);
    const token = await response.json() as typeof session.token;
    const renewedClient = await env.OAUTH_KV.get<{ registrationExpiresAt: number }>(session.clientKey, "json");
    expect(renewedClient!.registrationExpiresAt).toBeGreaterThan(clock.start + 30 * 86400);
    const sameGrant = await env.OAUTH_KV.get<{ expiresAt: number }>(session.grantKey, "json");
    expect(sameGrant!.expiresAt).toBe(clock.start + 86400);
    await clock.advance(25 * 3600);
    expect((await session.exchange({ grant_type: "refresh_token", refresh_token: token.refresh_token })).status).toBe(400);
  });

  it.each([{ MAINTENANCE: "true" }, { INSTALLATION_EPOCH: "revoked" }])("blocks access and refresh after %o", async (overrides) => {
    const session = await oauthSession();
    session.configure(overrides);
    expect((await session.call("/mcp", { headers: { Authorization: `Bearer ${session.token.access_token}` } })).status).toBe(403);
    const response = await session.exchange({ grant_type: "refresh_token", refresh_token: session.token.refresh_token });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "invalid_grant" });
  });

  it("reports a temporary token-store failure as service unavailable and allows the same grant to recover", async () => {
    const session = await oauthSession();
    const brokenKv = new Proxy(env.OAUTH_KV, {
      get(target, property) {
        if (property === "get") return async () => { throw new Error("synthetic storage outage: secret-do-not-disclose"); };
        const value = Reflect.get(target, property);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    session.configure({ OAUTH_KV: brokenKv });
    expect((await session.call("/mcp", { headers: { Authorization: `Bearer ${session.token.access_token}` } })).status).toBe(503);
    const response = await session.exchange({ grant_type: "refresh_token", refresh_token: session.token.refresh_token });
    expect(response.status).toBe(503);
    expect(response.headers.get("retry-after")).toBe("5");
    expect(response.headers.has("www-authenticate")).toBe(false);
    expect(await response.json()).toEqual({ error: "temporarily_unavailable" });
    session.configure({ OAUTH_KV: env.OAUTH_KV });
    expect((await session.exchange({ grant_type: "refresh_token", refresh_token: session.token.refresh_token })).status).toBe(200);
  });
});

describe("actual OAuth provider protocol", () => {
  it("uses PKCE, human Access consent and bounded tokens; stale epoch blocks access and refresh", async () => {
    jwks();
    let current = settings();
    const api = createOAuthProvider({
      fetch: async (_request, _env, ctx) => Response.json(ctx.props),
    });
    const call = (path: string, init: RequestInit = {}) =>
      api.fetch(
        new Request(`https://personal.example${path}`, init),
        current,
        createExecutionContext(),
      );
    const registered = await call("/oauth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: "<img src=x>",
        redirect_uris: ["https://client.example/callback"],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
      }),
    });
    expect(registered.status).toBe(201);
    const { client_id } = (await registered.json()) as { client_id: string };
    const verifier = "a".repeat(43);
    const query = new URLSearchParams({
      client_id,
      redirect_uri: "https://client.example/callback",
      response_type: "code",
      scope: "mcp offline_access",
      state: "test-state",
      code_challenge: await codeChallenge(verifier),
      code_challenge_method: "S256",
      resource: "https://personal.example/mcp",
    });
    const consent = await api.fetch(
      await ownerRequest(`/authorize?${query}`),
      current,
      createExecutionContext(),
    );
    expect(consent.status).toBe(200);
    expect(consent.headers.get("Content-Security-Policy")).toContain(
      "form-action 'self' https://client.example;",
    );
    const html = await consent.text();
    expect(html).toContain("&lt;img");
    const nonce = html.match(/name="nonce" value="([^"]+)"/)![1];
    const approved = await api.fetch(
      await ownerRequest("/authorize", {
        method: "POST",
        headers: {
          Origin: "https://personal.example",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ nonce }),
      }),
      current,
      createExecutionContext(),
    );
    expect(approved.status).toBe(302);
    const redirect = new URL(approved.headers.get("location")!);
    expect(redirect.searchParams.get("state")).toBe("test-state");
    const params = new URLSearchParams({
      grant_type: "authorization_code",
      code: redirect.searchParams.get("code")!,
      client_id,
      redirect_uri: "https://client.example/callback",
      code_verifier: verifier,
      resource: "https://personal.example/mcp",
    });
    const tokenResponse = await call("/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
    });
    expect(tokenResponse.status).toBe(200);
    let token = (await tokenResponse.json()) as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };
    expect(token.expires_in).toBe(300);
    expect(token.refresh_token).toBeTruthy();
    const mcp = await call("/mcp", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    expect(mcp.status).toBe(200);
    expect(await mcp.json()).toEqual({
      sub: "owner-subject",
      epoch: "epoch-1",
    });
    const narrowedResponse = await call("/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: token.refresh_token,
        client_id,
        scope: "offline_access",
      }),
    });
    expect(narrowedResponse.status).toBe(200);
    const narrowed = (await narrowedResponse.json()) as typeof token;
    expect(
      (
        await call("/mcp", {
          headers: { Authorization: `Bearer ${narrowed.access_token}` },
        })
      ).status,
    ).toBe(403);
    token = { ...token, refresh_token: narrowed.refresh_token };
    current = { ...current, INSTALLATION_EPOCH: "epoch-rotated" };
    expect(
      (
        await call("/mcp", {
          headers: { Authorization: `Bearer ${token.access_token}` },
        })
      ).status,
    ).toBe(403);
    const refresh = await call("/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: token.refresh_token,
        client_id,
      }),
    });
    expect(refresh.status).toBe(400);
    expect(((await refresh.json()) as { error: string }).error).toBe(
      "invalid_grant",
    );
  });
  it("registers native clients with an HTTP loopback callback in production (RFC 8252)", async () => {
    const api = createOAuthProvider({
      fetch: async () => new Response("protected"),
    });
    for (const callback of [
      "http://localhost:4567/callback",
      "http://127.0.0.1:4567/callback",
      "http://[::1]:4567/callback",
    ]) {
      const response = await api.fetch(
        new Request("https://personal.example/oauth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ redirect_uris: [callback] }),
        }),
        settings(),
        createExecutionContext(),
      );
      expect(response.status).toBe(201);
    }
  });
  it("refuses metadata URL clients, unsafe redirect registration and unconfigured origin", async () => {
    const api = createOAuthProvider({
      fetch: async () => new Response("protected"),
    });
    const call = (body: unknown, current = settings()) =>
      api.fetch(
        new Request("https://personal.example/oauth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
        current,
        createExecutionContext(),
      );
    expect(
      (await call({ redirect_uris: ["http://evil.example/callback"] })).status,
    ).toBe(400);
    for (const unsafe of [
      "http://localhost.evil.example/callback",
      "http://user:pass@localhost:4567/callback",
      "http://127.0.0.1:4567/callback#fragment",
      "http://10.0.0.1:4567/callback",
    ])
      expect((await call({ redirect_uris: [unsafe] })).status).toBe(400);
    expect(
      (
        await call({
          redirect_uris: ["https://client.example/callback"],
          jwks_uri: "https://attacker.example/keys",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(
          { redirect_uris: ["https://client.example/callback"] },
          { ...settings(), PUBLIC_ORIGIN: "" },
        )
      ).status,
    ).toBe(403);
    const metadata = await api.fetch(
      new Request(
        "https://personal.example/authorize?client_id=https%3A%2F%2Fattacker.example%2Fmetadata",
      ),
      settings(),
      createExecutionContext(),
    );
    expect(metadata.status).toBe(403);
  });
});

describe("bounded authentication requests", () => {
  it("rejects oversized registration before its JSON reaches the OAuth library", async () => {
    const api = createOAuthProvider({
      fetch: async () => new Response("protected"),
    });
    const response = await api.fetch(
      new Request("https://personal.example/oauth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: "x".repeat(17000),
          redirect_uris: ["https://client.example/callback"],
          token_endpoint_auth_method: "none",
        }),
      }),
      settings(),
      createExecutionContext(),
    );
    expect(response.status).toBe(413);
  });
});

it("confines OAuth form redirects to the current client's exact origin", () => {
  const input = {
    title: "Consent",
    summary: "",
    envelope: "{}",
    hash: "hash",
    nonce: "nonce",
    action: "/authorize",
  };
  const one = confirmationPage({
    ...input,
    oauth: {
      clientName: "Client",
      redirectUri: "https://chatgpt.com/callback?private=value",
      scopes: ["mcp"],
    },
  });
  const two = confirmationPage({
    ...input,
    oauth: {
      clientName: "Other",
      redirectUri: "https://other.example/callback",
      scopes: ["mcp"],
    },
  });
  const action = confirmationPage(input);
  expect(one.headers.get("Content-Security-Policy")).toContain(
    "form-action 'self' https://chatgpt.com;",
  );
  expect(one.headers.get("Content-Security-Policy")).not.toMatch(
    /other.example|callback|private|\*/,
  );
  expect(two.headers.get("Content-Security-Policy")).not.toContain(
    "chatgpt.com",
  );
  expect(action.headers.get("Content-Security-Policy")).toContain(
    "form-action 'self';",
  );
});

it('downloads one export page only behind Access and gives Telegram a link without export bodies',async()=>{
  jwks();
  const {assistantExportDownload}=await import('../src/assistant-export');
  const {ownerToolExecute}=await import('../src/owner-tools');
  const secret='s'.repeat(48),scope={installationId:'export-own',generation:'export-own-g1',sourceEpoch:'epoch-1',sourceGeneration:'export-source-g1'};
  let exports=0;
  const configuration={...settings(),DEVELOPMENT:'true',RUNTIME_CONFIG:'static',CONNECTION_GENERATION:scope.sourceGeneration,ASSISTANT_INSTALLATION_ID:scope.installationId,ASSISTANT_GENERATION:scope.generation,ASSISTANT_APPROVED_SEND_SECRET:secret,
   ASSISTANT_OWNER:{ownerToolAuthorization:async()=>({authorized:true,expiresAt:Date.now()+5000}),query:async(expected:unknown,query:unknown)=>{expect(expected).toEqual(scope);expect(query).toEqual({kind:'assistant.export',limit:7,cursor:'page-cursor'});exports++;return {items:[{text:'private export body'}],nextCursor:'next-page'};}}} as unknown as Env;
  const result=await ownerToolExecute(configuration,{secret,scope,sessionId:'owner-session',taskRef:'owner-command',tool:'assistente_consultar',input:{query:{kind:'assistant.export',limit:7,cursor:'page-cursor'}}}) as {result:{content:{text:string}[]}};
  const link=JSON.parse(result.result.content[0].text);expect(link.state).toBe('private_download');expect(JSON.stringify(result)).not.toContain('private export body');expect(exports).toBe(0);
  await expect(assistantExportDownload(new Request(link.browserUrl),configuration)).rejects.toThrow();expect(exports).toBe(0);
  const response=await assistantExportDownload(await ownerRequest(new URL(link.browserUrl).pathname+new URL(link.browserUrl).search),configuration);
  expect(response.headers.get('cache-control')).toContain('no-store');expect(response.headers.get('content-disposition')).toContain('attachment');expect(await response.json()).toEqual({items:[{text:'private export body'}],nextCursor:'next-page'});expect(exports).toBe(1);
  await expect(assistantExportDownload(await ownerRequest('/assistant/export?limit=999'),configuration)).rejects.toThrow();expect(exports).toBe(1);
});
