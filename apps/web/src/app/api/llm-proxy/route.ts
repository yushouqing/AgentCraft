import { handleProxyRequest } from '@/lib/proxy/handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  return handleProxyRequest(req);
}
