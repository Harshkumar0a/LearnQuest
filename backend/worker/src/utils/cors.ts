export function getCorsHeaders(request: Request, allowedOriginsEnv?: string): HeadersInit {
  const origin = request.headers.get('Origin') ?? '';
  const allowedList = (allowedOriginsEnv ?? 'http://localhost:5173')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const allowOrigin = allowedList.includes(origin) ? origin : allowedList[0] ?? 'http://localhost:5173';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
