import { getFirebaseAdminAuth } from "@/lib/firebase/admin";
import { verifyOwnerAuthorization, type OwnerVerificationResult } from "./owner-auth.ts";

export async function authenticateOwnerRequest(request: Request): Promise<OwnerVerificationResult> {
  const ownerUid = process.env.FIREBASE_OWNER_UID?.trim();
  if (!ownerUid) return { ok: false, status: 503, code: "server_not_configured" };

  try {
    const auth = getFirebaseAdminAuth();
    return verifyOwnerAuthorization(
      request.headers.get("authorization"),
      ownerUid,
      (token) => auth.verifyIdToken(token),
    );
  } catch {
    return { ok: false, status: 503, code: "server_not_configured" };
  }
}
