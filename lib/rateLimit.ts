import { prisma } from "@/lib/prisma";

export async function rateLimitOrThrow(params: {
  identifier: string;
  endpoint: string;
  maxPerHour: number;
}) {
  const { identifier, endpoint, maxPerHour } = params;
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  const existing = await prisma.rateLimit.findUnique({
    where: { identifier_endpoint: { identifier, endpoint } },
  });

  if (!existing) {
    await prisma.rateLimit.create({
      data: { identifier, endpoint, count: 1, windowStart: now },
    });
    return;
  }

  if (existing.windowStart > oneHourAgo) {
    if (existing.count >= maxPerHour) {
      throw new Error("rate_limited");
    }
    await prisma.rateLimit.update({
      where: { identifier_endpoint: { identifier, endpoint } },
      data: { count: { increment: 1 } },
    });
    return;
  }

  await prisma.rateLimit.update({
    where: { identifier_endpoint: { identifier, endpoint } },
    data: { count: 1, windowStart: now },
  });
}

export function getClientIpIdentifier(headers: Headers): string {
  const xff = headers.get("x-forwarded-for") || "";
  const ip = xff.split(",")[0]?.trim();
  if (ip) return `ip:${ip}`;
  const realIp = headers.get("x-real-ip");
  if (realIp) return `ip:${realIp}`;
  return "ip:unknown";
}
