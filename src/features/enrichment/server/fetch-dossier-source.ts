import { lookup } from "node:dns/promises";
import { request as httpsRequest, type RequestOptions } from "node:https";
import { isIP } from "node:net";

export type DossierSourceFailure =
  | "fetch_limit"
  | "not_allowlisted"
  | "invalid_url"
  | "blocked_address"
  | "dns_unavailable"
  | "redirect_not_allowlisted"
  | "redirect_limit"
  | "unsupported_content_type"
  | "response_too_large"
  | "timeout"
  | "unavailable";

export interface DossierSourceResult {
  ok: boolean;
  url: string;
  title: string;
  text: string;
  failure?: DossierSourceFailure;
}

export interface ResolvedSourceAddress {
  address: string;
  family: 4 | 6;
}

export interface PinnedSourceResponse {
  statusCode: number;
  contentType: string;
  location: string | null;
  body: Uint8Array;
}

export interface PinnedSourceRequest {
  url: URL;
  address: ResolvedSourceAddress;
  timeoutMs: number;
  maxBytes: number;
}

type ResolveSourceAddresses = (hostname: string) => Promise<ResolvedSourceAddress[]>;
type RequestPinnedSource = (input: PinnedSourceRequest) => Promise<PinnedSourceResponse>;

const MAX_SOURCE_BYTES = 128 * 1024;
const MAX_SOURCE_TEXT_CHARS = 8_000;
const SOURCE_TIMEOUT_MS = 7_000;
const MAX_REDIRECTS = 2;
const ALLOWED_CONTENT_TYPES = new Set([
  "text/html",
  "application/xhtml+xml",
  "text/plain",
  "application/json",
  "application/xml",
  "text/xml",
]);

const blockedIpv4Ranges: readonly [number, number][] = [
  [0x00000000, 8],
  [0x0a000000, 8],
  [0x64400000, 10],
  [0x7f000000, 8],
  [0xa9fe0000, 16],
  [0xac100000, 12],
  [0xc0000000, 24],
  [0xc0000200, 24],
  [0xc0586300, 24],
  [0xc0a80000, 16],
  [0xc6120000, 15],
  [0xc6336400, 24],
  [0xcb007100, 24],
  [0xe0000000, 4],
  [0xf0000000, 4],
];

function ipv4ToNumber(address: string): number | null {
  const octets = address.split(".");
  if (octets.length !== 4) return null;
  let result = 0;
  for (const octet of octets) {
    if (!/^\d{1,3}$/.test(octet)) return null;
    const value = Number(octet);
    if (value > 255) return null;
    result = (result * 256 + value) >>> 0;
  }
  return result;
}

function inIpv4Range(address: number, network: number, prefix: number): boolean {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (address & mask) === (network & mask);
}

function expandIpv6(address: string): number[] | null {
  if (address.includes("%")) return null;
  let value = address.toLowerCase();
  const ipv4Tail = /(?:^|:)(\d{1,3}(?:\.\d{1,3}){3})$/.exec(value);
  if (ipv4Tail) {
    const ipv4 = ipv4ToNumber(ipv4Tail[1]);
    if (ipv4 === null) return null;
    const high = ((ipv4 >>> 16) & 0xffff).toString(16);
    const low = (ipv4 & 0xffff).toString(16);
    value = value.slice(0, -ipv4Tail[1].length) + high + ":" + low;
  }
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) {
    return null;
  }
  const groups = [...left, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...right];
  if (groups.length !== 8 || groups.some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
  return groups.map((part) => Number.parseInt(part, 16));
}

function isPublicIpv4(address: string): boolean {
  const numeric = ipv4ToNumber(address);
  if (numeric === null) return false;
  return !blockedIpv4Ranges.some(([network, prefix]) => inIpv4Range(numeric, network, prefix));
}

function isPublicIpv6(address: string): boolean {
  const groups = expandIpv6(address);
  if (!groups) return false;

  const isIpv4Mapped =
    groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff;
  if (isIpv4Mapped) {
    const mapped = ((groups[6] << 16) | groups[7]) >>> 0;
    const ipv4 = [
      (mapped >>> 24) & 255,
      (mapped >>> 16) & 255,
      (mapped >>> 8) & 255,
      mapped & 255,
    ].join(".");
    return isPublicIpv4(ipv4);
  }

  // Only global-unicast 2000::/3 is eligible. Special-purpose, transition,
  // documentation and non-global ranges are rejected conservatively.
  if (groups[0] < 0x2000 || groups[0] > 0x3fff) return false;
  if (groups[0] === 0x2001 && groups[1] <= 0x01ff) return false;
  if (groups[0] === 0x2001 && groups[1] === 0x0db8) return false;
  if (groups[0] === 0x2002) return false;
  if (groups[0] === 0x3fff) return false;
  return true;
}

export function isPublicInternetAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return isPublicIpv4(address);
  if (family === 6) return isPublicIpv6(address);
  return false;
}

function isLocalHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, "");
  return normalized === "localhost" ||
    [".localhost", ".local", ".internal", ".test", ".invalid", ".example"]
      .some((suffix) => normalized.endsWith(suffix));
}

function parseSourceUrl(value: string): URL | null {
  if (
    value.length > 2048 ||
    value !== value.trim() ||
    /[\\\u0000-\u0020\u007f]/.test(value)
  ) return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !url.hostname ||
      url.username ||
      url.password ||
      url.port && url.port !== "443" ||
      url.hash ||
      isLocalHostname(url.hostname.replace(/^\[|\]$/g, ""))
    ) return null;
    return url;
  } catch {
    return null;
  }
}

async function withTimeout<T>(operation: Promise<T>, timeoutMs: number, code: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(code)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function resolvePublicAddresses(hostname: string): Promise<ResolvedSourceAddress[]> {
  const rawHostname = hostname.replace(/^\[|\]$/g, "");
  const literalFamily = isIP(rawHostname);
  const resolved = literalFamily
    ? [{ address: rawHostname, family: literalFamily }]
    : await withTimeout(
      lookup(rawHostname, { all: true, verbatim: true }),
      SOURCE_TIMEOUT_MS,
      "dns_timeout",
    );
  const addresses = resolved.map((entry) => ({
    address: entry.address,
    family: entry.family as 4 | 6,
  }));
  if (
    addresses.length === 0 ||
    addresses.some((entry) => !isPublicInternetAddress(entry.address) || isIP(entry.address) !== entry.family)
  ) {
    throw new Error("blocked_address");
  }
  return addresses;
}

async function requestWithPinnedAddress(input: PinnedSourceRequest): Promise<PinnedSourceResponse> {
  const hostname = input.url.hostname.replace(/^\[|\]$/g, "");
  const lookupPinned = (( _hostname: string, options: unknown, callback: (...args: unknown[]) => void) => {
    const selected = input.address;
    if (
      typeof options === "object" && options !== null &&
      "all" in options && (options as { all?: unknown }).all === true
    ) {
      callback(null, [{ address: selected.address, family: selected.family }]);
      return;
    }
    callback(null, selected.address, selected.family);
  }) as unknown as NonNullable<RequestOptions["lookup"]>;

  return new Promise((resolve, reject) => {
    const request = httpsRequest({
      protocol: "https:",
      hostname,
      port: 443,
      path: input.url.pathname + input.url.search,
      method: "GET",
      agent: false,
      servername: isIP(hostname) ? undefined : hostname,
      headers: {
        Accept: "text/html,application/xhtml+xml,text/plain,application/json,application/xml,text/xml;q=0.9",
        "User-Agent": "WorkoutPlan-SourceValidator/1.0",
      },
      lookup: lookupPinned,
      signal: AbortSignal.timeout(input.timeoutMs),
    }, (response) => {
      const statusCode = response.statusCode ?? 0;
      const contentType = String(response.headers["content-type"] ?? "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const location = typeof response.headers.location === "string"
        ? response.headers.location
        : null;
      response.on("error", reject);

      if ([301, 302, 303, 307, 308].includes(statusCode)) {
        resolve({ statusCode, contentType, location, body: new Uint8Array() });
        response.destroy();
        return;
      }

      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += buffer.byteLength;
        if (size > input.maxBytes) {
          request.destroy(new Error("response_too_large"));
          return;
        }
        chunks.push(buffer);
      });
      response.on("end", () => resolve({
        statusCode,
        contentType,
        location,
        body: Buffer.concat(chunks),
      }));
    });

    request.setTimeout(input.timeoutMs, () => request.destroy(new Error("timeout")));
    request.on("error", reject);
    request.end();
  });
}

function decodeHtmlEntities(text: string): string {
  const named: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
    rsquo: "’",
    lsquo: "‘",
    rdquo: "”",
    ldquo: "“",
    mdash: "—",
    ndash: "–",
    hellip: "…",
  };
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const hex = entity[1]?.toLowerCase() === "x";
      const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) {
        return " ";
      }
      return String.fromCodePoint(code);
    }
    return named[entity.toLowerCase()] ?? match;
  });
}

export function extractReadableSourceText(body: string, contentType: string): string {
  const mediaType = contentType.split(";")[0].trim().toLowerCase();
  let text = body;
  if (mediaType === "text/html" || mediaType === "application/xhtml+xml") {
    text = text
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|noscript|template|svg|canvas|iframe|form|nav|footer|header)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/<(br|hr)\b[^>]*>/gi, "\n")
      .replace(/<\/(p|div|section|article|h[1-6]|li|tr|blockquote)\s*>/gi, "\n")
      .replace(/<[^>]+>/g, " ");
  }
  return decodeHtmlEntities(text)
    .replace(/[\t\r ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_SOURCE_TEXT_CHARS);
}

function failure(url: string, reason: DossierSourceFailure): DossierSourceResult {
  return { ok: false, url, title: "", text: "", failure: reason };
}

export async function fetchDossierSource(args: {
  url: string;
  allowedUrls: readonly string[];
  resolveImpl?: ResolveSourceAddresses;
  requestImpl?: RequestPinnedSource;
}): Promise<DossierSourceResult> {
  if (!args.allowedUrls.includes(args.url)) return failure(args.url, "not_allowlisted");
  let initialUrl = parseSourceUrl(args.url);
  if (!initialUrl) return failure(args.url, "invalid_url");

  const resolveImpl = args.resolveImpl ?? resolvePublicAddresses;
  const requestImpl = args.requestImpl ?? requestWithPinnedAddress;
  let currentUrl = initialUrl;

  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    let addresses: ResolvedSourceAddress[];
    try {
      addresses = await resolveImpl(currentUrl.hostname.replace(/^\[|\]$/g, ""));
    } catch (error) {
      return failure(currentUrl.href, error instanceof Error && error.message === "blocked_address"
        ? "blocked_address"
        : error instanceof Error && error.message === "dns_timeout"
          ? "timeout"
          : "dns_unavailable");
    }
    if (
      addresses.length === 0 ||
      addresses.some((entry) => !isPublicInternetAddress(entry.address))
    ) return failure(currentUrl.href, "blocked_address");

    let response: PinnedSourceResponse;
    try {
      response = await requestImpl({
        url: currentUrl,
        address: addresses[0],
        timeoutMs: SOURCE_TIMEOUT_MS,
        maxBytes: MAX_SOURCE_BYTES,
      });
    } catch (error) {
      return failure(currentUrl.href, error instanceof Error && error.message.includes("response_too_large")
        ? "response_too_large"
        : error instanceof Error && (error.name === "TimeoutError" || error.message.includes("timeout"))
          ? "timeout"
          : "unavailable");
    }

    if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
      if (!response.location) return failure(currentUrl.href, "unavailable");
      if (redirects === MAX_REDIRECTS) return failure(currentUrl.href, "redirect_limit");
      let nextUrl: URL;
      try {
        nextUrl = new URL(response.location, currentUrl);
      } catch {
        return failure(currentUrl.href, "invalid_url");
      }
      if (!args.allowedUrls.includes(nextUrl.href)) {
        return failure(nextUrl.href, "redirect_not_allowlisted");
      }
      initialUrl = parseSourceUrl(nextUrl.href);
      if (!initialUrl) return failure(nextUrl.href, "invalid_url");
      currentUrl = initialUrl;
      continue;
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      return failure(currentUrl.href, "unavailable");
    }
    if (!ALLOWED_CONTENT_TYPES.has(response.contentType)) {
      return failure(currentUrl.href, "unsupported_content_type");
    }
    if (response.body.byteLength > MAX_SOURCE_BYTES) {
      return failure(currentUrl.href, "response_too_large");
    }

    const text = extractReadableSourceText(
      new TextDecoder("utf-8", { fatal: false }).decode(response.body),
      response.contentType,
    );
    if (!text) return failure(currentUrl.href, "unavailable");
    return {
      ok: true,
      url: currentUrl.href,
      title: currentUrl.hostname,
      text,
    };
  }

  return failure(args.url, "redirect_limit");
}
