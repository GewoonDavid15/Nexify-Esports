import { NextResponse } from 'next/server';
import { checkLive } from '@/lib/live/check';

export const revalidate = 60;

/** Whether Nexify is streaming right now (cached 60 s). */
export async function GET() {
  const state = await checkLive();
  return NextResponse.json(state, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } });
}
