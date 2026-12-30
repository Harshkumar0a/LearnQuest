export function jsonResponse(
  data: unknown,
  status = 200,
  corsHeaders: HeadersInit = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

export function errorResponse(
  message: string,
  status = 400,
  code = 'REQUEST_ERROR',
  corsHeaders: HeadersInit = {},
): Response {
  return jsonResponse(
    {
      error: {
        code,
        message,
      },
    },
    status,
    corsHeaders,
  );
}
