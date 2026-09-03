import { NextRequest, NextResponse } from "next/server";
import { getClientIp, findMatchingRule } from "@/lib/rate-limiter";

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request);
  const rule = findMatchingRule(request.nextUrl.pathname, request.method);

  return NextResponse.json({
    status: "ok",
    message: "API Test Ping Başarılı! İstek proxy ve rate limiter üzerinden geçti.",
    timestamp: new Date().toISOString(),
    clientIp,
    matchedRule: rule.id,
  });
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request);
  const rule = findMatchingRule(request.nextUrl.pathname, request.method);

  return NextResponse.json({
    status: "ok",
    message: "API Test POST Başarılı! İstek proxy ve rate limiter üzerinden geçti.",
    timestamp: new Date().toISOString(),
    clientIp,
    matchedRule: rule.id,
  });
}
