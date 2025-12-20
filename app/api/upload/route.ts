import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import {
  addDays,
  differenceInMinutes,
  format,
  getDaysInMonth,
  isSaturday,
  isSunday,
  parse,
  startOfMonth,
} from "date-fns";

export const runtime = 'nodejs';

// Test GET handler to verify route is accessible
export async function GET() {
  console.log('[UPLOAD_DEBUG] GET request received - route is working!');
  return NextResponse.json({ message: 'Upload route is working', timestamp: new Date().toISOString() });
}

const WORKING_HOURS: Record<'MON_FRI' | 'SAT' | 'SUN', number> = {
  MON_FRI: 8.5,
  SAT: 4,
  SUN: 0,
};

type RawRow = Record<string, string | number | Date | undefined>;

type GroupedRow = {
  name: string;
  email: string;
  records: Array<{ date: Date; inTime?: string | number; outTime?: string | number }>;
};

export async function POST(req: NextRequest) {
  // Immediate logging to verify route is called - use multiple methods
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] === UPLOAD ROUTE CALLED ===`);
  console.error(`[${timestamp}] === UPLOAD ROUTE CALLED (stderr) ===`);
  try {
    process.stdout.write(`[${timestamp}] === UPLOAD ROUTE CALLED (stdout) ===\n`);
  } catch (e) {
    // Ignore if stdout.write fails
  }
  
  try {
    console.log('[UPLOAD_DEBUG] Starting file upload processing...');
    
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    console.log('[UPLOAD_DEBUG] FormData received, file:', file ? `${file.name} (${file.size} bytes)` : 'null');

    if (!file) {
      console.log('[UPLOAD_DEBUG] No file found in formData');
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    console.log('[UPLOAD_DEBUG] File received:', file.name, 'Size:', file.size, 'Type:', file.type);
    
    const buffer = Buffer.from(await file.arrayBuffer());
    console.log('[UPLOAD_DEBUG] Buffer size:', buffer.length);
    
    let workbook;
    try {
      workbook = XLSX.read(buffer, { 
        type: 'buffer',
        cellDates: true
      });
      console.log('[UPLOAD_DEBUG] Workbook read successfully, sheets:', workbook.SheetNames);
    } catch (xlsxError) {
      console.error('[UPLOAD_ERROR] Failed to read Excel file:', xlsxError);
      return NextResponse.json({ 
        error: 'Failed to read Excel file. Please ensure it is a valid .xlsx file.',
        details: process.env.NODE_ENV === 'development' ? String(xlsxError) : undefined
      }, { status: 400 });
    }
    
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return NextResponse.json({ error: 'No sheets found in Excel file' }, { status: 400 });
    }
    
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) {
      return NextResponse.json({ error: 'First sheet is empty or invalid' }, { status: 400 });
    }
    
    let jsonData;
    try {
      jsonData = XLSX.utils.sheet_to_json<RawRow>(sheet, {
        defval: null,
        raw: false
      });
      console.log('[UPLOAD_DEBUG] JSON data extracted, rows:', jsonData?.length || 0);
    } catch (jsonError) {
      console.error('[UPLOAD_ERROR] Failed to convert sheet to JSON:', jsonError);
      return NextResponse.json({ 
        error: 'Failed to parse Excel data',
        details: process.env.NODE_ENV === 'development' ? String(jsonError) : undefined
      }, { status: 400 });
    }

    if (!jsonData || jsonData.length === 0) {
      return NextResponse.json({ error: 'No data found in Excel file' }, { status: 400 });
    }

    // Debug: Log first row to see structure
    if (jsonData.length > 0) {
      console.log('[UPLOAD_DEBUG] First row:', JSON.stringify(jsonData[0], null, 2));
      console.log('[UPLOAD_DEBUG] First row keys:', Object.keys(jsonData[0]));
    } else {
      console.log('[UPLOAD_DEBUG] No rows found in JSON data!');
    }
    console.log('[UPLOAD_DEBUG] Total rows:', jsonData.length);

    // Helper function to get value from row trying multiple key variations (with/without quotes, case variations)
    const getRowValue = (row: RawRow, possibleKeys: string[]): any => {
      for (const key of possibleKeys) {
        // Try exact key
        if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
          return row[key];
        }
        // Try with quotes around key (XLSX sometimes includes quotes in keys)
        const quotedKey = `"${key}"`;
        if (row[quotedKey] !== undefined && row[quotedKey] !== null && row[quotedKey] !== '') {
          return row[quotedKey];
        }
        // Try with single quotes
        const singleQuotedKey = `'${key}'`;
        if (row[singleQuotedKey] !== undefined && row[singleQuotedKey] !== null && row[singleQuotedKey] !== '') {
          return row[singleQuotedKey];
        }
        // Try case variations
        const lowerKey = key.toLowerCase();
        if (row[lowerKey] !== undefined && row[lowerKey] !== null && row[lowerKey] !== '') {
          return row[lowerKey];
        }
        const upperKey = key.toUpperCase();
        if (row[upperKey] !== undefined && row[upperKey] !== null && row[upperKey] !== '') {
          return row[upperKey];
        }
      }
      return null;
    };

    const groupedData: Record<string, GroupedRow> = {};
    let processedRows = 0;
    let skippedRows = 0;
    
    jsonData.forEach((row, index) => {
      try {
        if (index === 0) {
          console.log('[UPLOAD_DEBUG] Processing first row, available keys:', Object.keys(row));
        }
        
        // Try multiple column name variations (with helper function to handle quotes)
        const name = (
          getRowValue(row, ['Employee Name', 'EmployeeName', 'Name', 'Employee']) ||
          'Unknown'
        ) as string;
        
        const email = (
          getRowValue(row, ['Email', 'ID', 'Email ID']) ||
          name
        ) as string;
        
        if (index === 0) {
          console.log(`[UPLOAD_DEBUG] First row - Name: "${name}", Email: "${email}"`);
        }
        
        // Try multiple date column variations
        const rawDate = getRowValue(row, ['Date', 'date', 'DATE', 'Attendance Date']);
        if (!rawDate) {
          if (index < 3) {
            console.log(`[UPLOAD_DEBUG] Row ${index + 1}: No date found. Available keys:`, Object.keys(row));
          }
          skippedRows++;
          return;
        }
        
        if (index === 0) {
          console.log(`[UPLOAD_DEBUG] First row - Raw date:`, rawDate, 'Type:', typeof rawDate);
        }
        
        // Handle Excel date serial numbers and various date formats
        let parsedDate: Date;
        if (rawDate instanceof Date) {
          parsedDate = rawDate;
        } else if (typeof rawDate === 'number') {
          // Excel serial date number (days since 1900-01-01)
          // Excel epoch starts on 1900-01-01, but Excel incorrectly treats 1900 as a leap year
          const excelEpoch = new Date(1899, 11, 30); // Dec 30, 1899
          parsedDate = new Date(excelEpoch.getTime() + rawDate * 24 * 60 * 60 * 1000);
        } else {
          // Try parsing as string - handle multiple formats
          const dateStr = String(rawDate).trim();
          
          // Try MM/DD/YY or MM/DD/YYYY format (US format like "1/1/24" or "1/1/2024")
          const mmddyy = dateStr.match(/^(\d{1,2})[\/](\d{1,2})[\/](\d{2,4})$/);
          if (mmddyy) {
            const month = parseInt(mmddyy[1], 10) - 1; // JS months are 0-indexed
            const day = parseInt(mmddyy[2], 10);
            let year = parseInt(mmddyy[3], 10);
            // Handle 2-digit years: assume 2000-2099
            if (year < 100) {
              year += 2000;
            }
            parsedDate = new Date(year, month, day);
          } else {
            // Try DD-MM-YYYY format (common in many regions)
            const ddmmyyyy = dateStr.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
            if (ddmmyyyy) {
              const day = parseInt(ddmmyyyy[1], 10);
              const month = parseInt(ddmmyyyy[2], 10) - 1; // JS months are 0-indexed
              const year = parseInt(ddmmyyyy[3], 10);
              parsedDate = new Date(year, month, day);
            } else {
              // Try YYYY-MM-DD format
              const yyyymmdd = dateStr.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
              if (yyyymmdd) {
                const year = parseInt(yyyymmdd[1], 10);
                const month = parseInt(yyyymmdd[2], 10) - 1;
                const day = parseInt(yyyymmdd[3], 10);
                parsedDate = new Date(year, month, day);
              } else {
                // Fallback to standard Date parsing
                parsedDate = new Date(dateStr);
              }
            }
          }
        }
        
        if (Number.isNaN(parsedDate.getTime())) {
          console.log(`[UPLOAD_DEBUG] Row ${index + 1}: Invalid date:`, rawDate);
          skippedRows++;
          return;
        }
        
        processedRows++;

        if (!groupedData[email]) groupedData[email] = { name, email, records: [] };
        
        // Try multiple time column variations (using helper function)
        const inTime = getRowValue(row, ['In-Time', 'In Time', 'InTime', 'IN-TIME', 'Check In', 'Check-In']);
        const outTime = getRowValue(row, ['Out-Time', 'Out Time', 'OutTime', 'OUT-TIME', 'Check Out', 'Check-Out']);
        
        groupedData[email].records.push({
          date: parsedDate,
          inTime,
          outTime,
        });
      } catch (rowError) {
        console.error(`[UPLOAD_DEBUG] Error processing row ${index + 1}:`, rowError);
        skippedRows++;
      }
    });
    
    console.log(`[UPLOAD_DEBUG] Processed: ${processedRows}, Skipped: ${skippedRows}, Employees: ${Object.keys(groupedData).length}`);
    
    if (Object.keys(groupedData).length === 0) {
      console.log('[UPLOAD_DEBUG] No grouped data found - returning error');
      return NextResponse.json({ error: 'No valid employee data found in Excel file' }, { status: 400 });
    }

    console.log(`[UPLOAD_DEBUG] Starting to process ${Object.keys(groupedData).length} employees...`);

    for (const email of Object.keys(groupedData)) {
      try {
        const empData = groupedData[email];
        console.log(`[UPLOAD_DEBUG] Processing employee: ${email}, Records: ${empData.records.length}`);
        
        if (!empData.records.length) {
          console.log(`[UPLOAD_DEBUG] Skipping ${email} - no records`);
          continue;
        }

        console.log(`[UPLOAD_DEBUG] Creating/updating employee: ${empData.name} (${email})`);
        const employee = await prisma.employee.upsert({
          where: { email },
          update: {},
          create: { name: empData.name, email: empData.email },
        });
        console.log(`[UPLOAD_DEBUG] Employee saved with ID: ${employee.id}`);

      const sampleDate = empData.records[0].date;
      const monthStart = startOfMonth(sampleDate);
      const daysInMonth = getDaysInMonth(sampleDate);
      const monthKey = format(monthStart, 'yyyy-MM');

      let totalExpected = 0;
      let totalActual = 0;
      let leavesTaken = 0;

      for (let i = 0; i < daysInMonth; i++) {
        const currentDay = addDays(monthStart, i);
        const dayStr = format(currentDay, 'yyyy-MM-dd');
        const record = empData.records.find(
          (r) => format(r.date, 'yyyy-MM-dd') === dayStr,
        );

        let dailyExpected: number = WORKING_HOURS.MON_FRI;
        let dailyActual = 0;
        let status = 'Present';

        if (isSunday(currentDay)) {
          dailyExpected = WORKING_HOURS.SUN;
          status = 'Weekend';
        } else if (isSaturday(currentDay)) {
          dailyExpected = WORKING_HOURS.SAT;
        }

        if (record?.inTime && record?.outTime) {
          // Normalize time strings - handle various formats
          const normalizeTime = (time: string | number | undefined): string | null => {
            if (time === undefined || time === null || time === '') return null;
            
            // Handle Excel time serial numbers (0-1 range)
            if (typeof time === 'number') {
              if (time >= 0 && time < 1) {
                // Excel time serial number - convert to HH:mm
                const totalMinutes = Math.floor(time * 24 * 60);
                const hours = Math.floor(totalMinutes / 60);
                const minutes = totalMinutes % 60;
                return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
              } else if (time >= 1 && time < 24) {
                // Might be hours as number
                return `${Math.floor(time).toString().padStart(2, '0')}:00`;
              }
              return null;
            }
            
            // Handle time strings
            const timeStr = String(time).trim();
            if (!timeStr) return null;
            
            // Handle time strings - remove seconds if present, ensure HH:mm format
            const timeMatch = timeStr.match(/^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*(AM|PM))?$/i);
            if (timeMatch) {
              let hours = parseInt(timeMatch[1], 10);
              const minutes = parseInt(timeMatch[2], 10);
              const ampm = timeMatch[3]?.toUpperCase();
              
              // Handle 12-hour format
              if (ampm === 'PM' && hours !== 12) hours += 12;
              if (ampm === 'AM' && hours === 12) hours = 0;
              
              if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
                return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
              }
            }
            return null;
          };

          const inTimeNorm = normalizeTime(record.inTime);
          const outTimeNorm = normalizeTime(record.outTime);

          if (inTimeNorm && outTimeNorm) {
            const inDate = parse(`${dayStr} ${inTimeNorm}`, 'yyyy-MM-dd HH:mm', new Date());
            const outDate = parse(`${dayStr} ${outTimeNorm}`, 'yyyy-MM-dd HH:mm', new Date());
            if (!Number.isNaN(inDate.getTime()) && !Number.isNaN(outDate.getTime())) {
              const minutes = Math.max(0, differenceInMinutes(outDate, inDate));
              dailyActual = parseFloat((minutes / 60).toFixed(2));
            } else {
              // Parsed times but date creation failed - mark as absent
              if (dailyExpected > 0) {
                status = 'Absent';
                leavesTaken++;
              } else {
                status = 'Weekend';
              }
            }
          } else {
            // inTime/outTime exist but failed to normalize - mark as absent
            if (dailyExpected > 0) {
              status = 'Absent';
              leavesTaken++;
            } else {
              status = 'Weekend';
            }
          }
        } else if (dailyExpected > 0) {
          status = 'Absent';
          leavesTaken++;
        } else {
          status = 'Weekend';
        }

        totalExpected += dailyExpected;
        totalActual += dailyActual;

        await prisma.attendanceRecord.upsert({
          where: { employeeId_date: { employeeId: employee.id, date: currentDay } },
          update: { workedHours: dailyActual, status },
          create: {
            employeeId: employee.id,
            date: currentDay,
            workedHours: dailyActual,
            status,
          },
        });
      }

      const productivity = totalExpected > 0 ? (totalActual / totalExpected) * 100 : 0;

      console.log(`[UPLOAD_DEBUG] Creating/updating MonthlySummary for ${email}:`, {
        employeeId: employee.id,
        month: monthKey,
        totalExpected,
        totalActual,
        leavesTaken,
        productivity
      });

      const summary = await prisma.monthlySummary.upsert({
        where: { employeeId_month: { employeeId: employee.id, month: monthKey } },
        update: { totalExpected, totalActual, leavesTaken, productivity },
        create: {
          employeeId: employee.id,
          month: monthKey,
          totalExpected,
          totalActual,
          leavesTaken,
          productivity,
        },
      });
      
      console.log(`[UPLOAD_DEBUG] MonthlySummary saved successfully:`, summary.id);
      } catch (empError) {
        console.error(`[UPLOAD_DEBUG] Error processing employee ${email}:`, empError);
        throw empError; // Re-throw to be caught by outer try-catch
      }
    }

    // Verify summaries were created
    const summaryCount = await prisma.monthlySummary.count();
    console.log(`[UPLOAD_DEBUG] Total MonthlySummary records in database: ${summaryCount}`);
    
    if (summaryCount === 0) {
      console.error('[UPLOAD_ERROR] No summaries were created! This indicates data processing failed.');
      return NextResponse.json({ 
        error: 'Data processing completed but no summaries were created. Please check the Excel file format.',
        details: process.env.NODE_ENV === 'development' ? 'Check server logs for [UPLOAD_DEBUG] messages' : undefined
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      success: true,
      summariesCreated: summaryCount 
    }, {
      headers: {
        'X-Upload-Processed': 'true',
        'X-Summaries-Count': summaryCount.toString()
      }
    });
  } catch (error) {
    console.error('[UPLOAD_ERROR] Full error:', error);
    if (error instanceof Error) {
      console.error('[UPLOAD_ERROR] Error message:', error.message);
      console.error('[UPLOAD_ERROR] Error stack:', error.stack);
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    return NextResponse.json({ 
      error: 'Processing failed', 
      details: process.env.NODE_ENV === 'development' ? errorMessage : undefined,
      stack: process.env.NODE_ENV === 'development' ? errorStack : undefined
    }, { status: 500 });
  }
}
