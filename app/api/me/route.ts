import { NextRequest, NextResponse } from "next/server";
import { requireUser, authErrorResponse } from "@/lib/auth/guard";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        status: user.status,
        creditBalance: user.creditBalance,
        features: user.features,
      },
    });
  } catch (err) {
    return authErrorResponse(err);
  }
}
