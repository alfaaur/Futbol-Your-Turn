import type { NextRequest } from 'next/server';
import { handler } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const GET = (req: NextRequest) => handler(req, 'register');
export const POST = (req: NextRequest) => handler(req, 'register');
