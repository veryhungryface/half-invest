import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ackAlert } from '@/lib/db';

export const dynamic = 'force-dynamic';

const Body = z.object({ symbol: z.string().min(1) });

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }
  ackAlert(parsed.data.symbol);
  return NextResponse.json({ ok: true });
}
