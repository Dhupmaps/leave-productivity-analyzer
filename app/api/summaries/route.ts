import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  try {
    console.log('[SUMMARIES_DEBUG] Fetching summaries...');
    const summaries = await prisma.monthlySummary.findMany({
      include: { employee: true },
      orderBy: [{ month: 'desc' }, { employeeId: 'asc' }],
    });

    // Add debug logs for database counts
    const summaryCount = await prisma.monthlySummary.count();
    const employeeCount = await prisma.employee.count();
    const attendanceCount = await prisma.attendanceRecord.count();

    console.log(`[SUMMARIES_DEBUG] Total MonthlySummary count: ${summaryCount}`);
    console.log(`[SUMMARIES_DEBUG] Total Employee count: ${employeeCount}`);
    console.log(`[SUMMARIES_DEBUG] Total AttendanceRecord count: ${attendanceCount}`);
    console.log(`[SUMMARIES_DEBUG] Found ${summaries.length} summaries`);

    return NextResponse.json(summaries);
  } catch (error) {
    console.error('[SUMMARIES_ERROR] Full error:', error);
    let errorMessage = 'Failed to load summaries';
    let errorDetails: string | undefined;

    if (error instanceof Error) {
      errorMessage = error.message;
      errorDetails = process.env.NODE_ENV === 'development' ? error.stack : undefined;
      console.error('[SUMMARIES_ERROR] Error message:', error.message);
      console.error('[SUMMARIES_ERROR] Error stack:', error.stack);
    } else if (typeof error === 'object' && error !== null && 'error' in error) {
      errorMessage = (error as any).error;
      errorDetails = process.env.NODE_ENV === 'development' ? (error as any).details : undefined;
    } else {
      errorDetails = process.env.NODE_ENV === 'development' ? String(error) : undefined;
    }

    return NextResponse.json({
      error: errorMessage,
      details: errorDetails
    }, { status: 500 });
  }
}
