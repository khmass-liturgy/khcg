Deno.serve((_req: Request) => new Response('악보 공개 공유가 비활성화되었습니다.', {
  status: 404,
  headers: {
    'Cache-Control': 'no-store',
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  }
}));
