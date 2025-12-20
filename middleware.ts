import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Add CSP header only in development to allow unsafe-eval for XLSX/Prisma
  const response = NextResponse.next();
  
  if (process.env.NODE_ENV === 'development') {
    response.headers.set(
      'Content-Security-Policy',
      "script-src 'self' 'unsafe-eval' 'unsafe-inline'; object-src 'none';"
    );
  }
  
  return response;
}

export const config = {
  matcher: '/:path*',
};

