import NextAuth from "next-auth";
import { NextRequest } from "next/server";
import { authOptions } from "../../../../lib/auth-with-credentials";
import { rateLimiters } from "@/lib/rate-limit";
import { logAuthEvent } from "@/lib/auth-log";

async function handler(req: NextRequest, context: any) {
  // Apply rate limiting to authentication requests
  if (req.method === 'POST') {
    const rateLimitResult = await rateLimiters.auth(req);
    if (!rateLimitResult.success) {
      logAuthEvent("auth_rate_limited", { headers: req.headers, level: "warn" });
      return rateLimitResult.response;
    }
  }
  
  return NextAuth(authOptions as any)(req, context);
}

export { handler as GET, handler as POST };
