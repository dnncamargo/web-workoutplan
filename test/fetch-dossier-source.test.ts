import assert from "node:assert/strict";
import test from "node:test";
import {
  extractReadableSourceText,
  fetchDossierSource,
  isPublicInternetAddress,
  type PinnedSourceRequest,
  type PinnedSourceResponse,
  type ResolvedSourceAddress,
} from "../src/features/enrichment/server/fetch-dossier-source.ts";

function response(
  statusCode: number,
  body = "",
  overrides: Partial<PinnedSourceResponse> = {},
): PinnedSourceResponse {
  return {
    statusCode,
    contentType: "text/html",
    location: null,
    body: new TextEncoder().encode(body),
    ...overrides,
  };
}

function resolver(addresses: ResolvedSourceAddress[]) {
  const calls: string[] = [];
  return {
    calls,
    resolveImpl: async (hostname: string) => {
      calls.push(hostname);
      return addresses;
    },
  };
}

test("source fetch accepts only an exact URL already present in the dossier allowlist", async () => {
  let requests = 0;
  const result = await fetchDossierSource({
    url: "https://other.example.org/article",
    allowedUrls: ["https://source.example.org/article"],
    resolveImpl: async () => [{ address: "93.184.216.34", family: 4 }],
    requestImpl: async () => {
      requests += 1;
      return response(200, "content");
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.failure, "not_allowlisted");
  assert.equal(requests, 0);
});

test("source URLs must use HTTPS without user info, fragment, local host or nonstandard port", async () => {
  const values = [
    "http://source.example.org/article",
    "https://user:pass@source.example.org/article",
    "https://source.example.org/article#fragment",
    "https://source.example.org:8443/article",
    "https://localhost/article",
    "https://printer.local/article",
    "https://source.example.org\\@evil.example/article",
  ];
  for (const url of values) {
    const result = await fetchDossierSource({
      url,
      allowedUrls: [url],
      resolveImpl: async () => [{ address: "93.184.216.34", family: 4 }],
      requestImpl: async () => response(200, "content"),
    });
    assert.equal(result.ok, false, url);
    assert.equal(result.failure, "invalid_url", url);
  }
});

test("all DNS answers must be public before a pinned connection is attempted", async () => {
  const dns = resolver([
    { address: "93.184.216.34", family: 4 },
    { address: "10.0.0.12", family: 4 },
  ]);
  let requests = 0;
  const result = await fetchDossierSource({
    url: "https://source.example.org/article",
    allowedUrls: ["https://source.example.org/article"],
    resolveImpl: dns.resolveImpl,
    requestImpl: async () => {
      requests += 1;
      return response(200, "content");
    },
  });
  assert.equal(result.failure, "blocked_address");
  assert.deepEqual(dns.calls, ["source.example.org"]);
  assert.equal(requests, 0);
});

test("connection receives one of the validated public IP addresses for DNS pinning", async () => {
  const dns = resolver([
    { address: "93.184.216.34", family: 4 },
    { address: "2606:4700:4700::1111", family: 6 },
  ]);
  let request: PinnedSourceRequest | undefined;
  const result = await fetchDossierSource({
    url: "https://source.example.org/article",
    allowedUrls: ["https://source.example.org/article"],
    resolveImpl: dns.resolveImpl,
    requestImpl: async (input) => {
      request = input;
      return response(200, "<html><body><main>Evidence text</main></body></html>");
    },
  });
  assert.equal(result.ok, true);
  assert.equal(result.text, "Evidence text");
  assert.equal(request?.address.address, "93.184.216.34");
  assert.equal(request?.url.hostname, "source.example.org");
});

test("redirects are followed only when the exact destination is in the dossier allowlist", async () => {
  const requested: string[] = [];
  const result = await fetchDossierSource({
    url: "https://source.example.org/old",
    allowedUrls: [
      "https://source.example.org/old",
      "https://source.example.org/current",
    ],
    resolveImpl: async () => [{ address: "93.184.216.34", family: 4 }],
    requestImpl: async ({ url }) => {
      requested.push(url.href);
      if (url.pathname === "/old") {
        return response(302, "", { location: "/current" });
      }
      return response(200, "current evidence", { contentType: "text/plain" });
    },
  });
  assert.equal(result.ok, true);
  assert.deepEqual(requested, [
    "https://source.example.org/old",
    "https://source.example.org/current",
  ]);
});

test("redirect to a URL absent from the exact allowlist is refused", async () => {
  let requests = 0;
  const result = await fetchDossierSource({
    url: "https://source.example.org/old",
    allowedUrls: ["https://source.example.org/old"],
    resolveImpl: async () => [{ address: "93.184.216.34", family: 4 }],
    requestImpl: async () => {
      requests += 1;
      return response(302, "", { location: "https://other.example.org/private" });
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.failure, "redirect_not_allowlisted");
  assert.equal(requests, 1);
});

test("source text accepts only supported text content types", async () => {
  const result = await fetchDossierSource({
    url: "https://source.example.org/article",
    allowedUrls: ["https://source.example.org/article"],
    resolveImpl: async () => [{ address: "93.184.216.34", family: 4 }],
    requestImpl: async () => response(200, "binary", { contentType: "application/octet-stream" }),
  });
  assert.equal(result.ok, false);
  assert.equal(result.failure, "unsupported_content_type");
});

test("source response byte budget is enforced by the fetch implementation contract", async () => {
  const result = await fetchDossierSource({
    url: "https://source.example.org/article",
    allowedUrls: ["https://source.example.org/article"],
    resolveImpl: async () => [{ address: "93.184.216.34", family: 4 }],
    requestImpl: async () => {
      throw new Error("response_too_large");
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.failure, "response_too_large");
});

test("HTML extraction removes active content, tags and decodes common entities", () => {
  const text = extractReadableSourceText(
    "<html><script>ignore()</script><style>.x{}</style><main><h1>Biomechanics</h1><p>Push &amp; pull&nbsp;with control.</p></main></html>",
    "text/html",
  );
  assert.equal(text, "Biomechanics\nPush & pull with control.");
});

test("non-public IPv4 and IPv6 ranges are rejected", () => {
  for (const address of [
    "0.0.0.0",
    "10.1.2.3",
    "100.64.0.1",
    "127.0.0.1",
    "169.254.1.2",
    "172.16.0.1",
    "192.168.1.1",
    "198.18.0.1",
    "224.0.0.1",
    "240.0.0.1",
    "::",
    "::1",
    "::ffff:127.0.0.1",
    "fc00::1",
    "fe80::1",
    "ff02::1",
    "2001:db8::1",
    "2002::1",
    "3fff::1",
  ]) {
    assert.equal(isPublicInternetAddress(address), false, address);
  }
  for (const address of [
    "8.8.8.8",
    "93.184.216.34",
    "2606:4700:4700::1111",
  ]) {
    assert.equal(isPublicInternetAddress(address), true, address);
  }
});


test("DNS resolution timeout is reported without making an HTTP request", async () => {
  let requests = 0;
  const result = await fetchDossierSource({
    url: "https://source.example.org/article",
    allowedUrls: ["https://source.example.org/article"],
    resolveImpl: async () => {
      throw new Error("dns_timeout");
    },
    requestImpl: async () => {
      requests += 1;
      return response(200, "must not be reached");
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.failure, "timeout");
  assert.equal(requests, 0);
});

test("private DNS answers are blocked even when a public answer is also present", async () => {
  let requests = 0;
  const result = await fetchDossierSource({
    url: "https://source.example.org/article",
    allowedUrls: ["https://source.example.org/article"],
    resolveImpl: async () => [
      { address: "93.184.216.34", family: 4 },
      { address: "100.64.0.1", family: 4 },
    ],
    requestImpl: async () => {
      requests += 1;
      return response(200, "must not be reached");
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.failure, "blocked_address");
  assert.equal(requests, 0);
});
