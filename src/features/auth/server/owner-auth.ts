export type OwnerVerificationResult =
  | { ok: true; uid: string }
  | { ok: false; status: 401 | 403 | 503; code: "unauthorized" | "forbidden" | "server_not_configured" };

export type VerifyFirebaseIdToken = (token: string) => Promise<{ uid: string }>;

export async function verifyOwnerAuthorization(
  authorizationHeader: string | null,
  expectedOwnerUid: string | undefined,
  verifyIdToken: VerifyFirebaseIdToken,
): Promise<OwnerVerificationResult> {
  const ownerUid = expectedOwnerUid?.trim();
  if (!ownerUid) return { ok: false, status: 503, code: "server_not_configured" };

  const match = /^Bearer\s+([^\s]+)$/i.exec(authorizationHeader ?? "");
  const token = match?.[1];
  if (!token || token.length > 8192) {
    return { ok: false, status: 401, code: "unauthorized" };
  }

  let decoded: { uid: string };
  try {
    decoded = await verifyIdToken(token);
  } catch {
    return { ok: false, status: 401, code: "unauthorized" };
  }

  if (!decoded.uid || decoded.uid !== ownerUid) {
    return { ok: false, status: 403, code: "forbidden" };
  }

  return { ok: true, uid: decoded.uid };
}
