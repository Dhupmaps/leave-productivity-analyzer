# Leave & Productivity Analyzer:

A **full-stack web application** designed to analyze employee attendance, track leave usage, and calculate productivity metrics based on daily working hours. This project was developed as a technical assignment for the **NMIMS Internship program**.

## Live Demo

**Link:**https://leave-productivity-analyzer-nj0t7kokd-dhupmehtas-projects.vercel.app/

---

## Project Overview

This tool **streamlines the process** of evaluating employee performance by parsing raw Excel attendance sheets. It automatically applies business logic to distinguish between standard working days, half-days, and holidays, providing a **clear summary** of productivity without manual calculation.

---

## Key Features

### **Excel Integration**
- Supports uploading and parsing **.xlsx** attendance files directly
- Handles multiple date formats and column name variations
- Robust error handling for malformed data

### **Smart Attendance Tracking**
Automatically applies working hour logic:
- **Monday to Friday:** *8.5 hours* expected per day
- **Saturday:** *4.0 hours* expected (half-day)
- **Sunday:** Treated as a *non-working day* (0 hours)

### **Leave Detection**
- Automatically identifies **missing attendance records** on working days
- Marks absent days as **leaves taken**
- Distinguishes between working days and weekends

### **Performance Dashboard**
- Provides a **clear visual summary** of expected versus actual working hours
- Calculates a **final productivity percentage**
- Displays employee-wise monthly summaries

### **Data Persistence**
- Uses **PostgreSQL** (production) or **SQLite** (local development) to store employee records and monthly summaries securely
- Efficient data retrieval and aggregation
- Supports multiple employees and months

---

## Technology Stack

| Category | Technology |
|----------|-----------|
| **Framework** | Next.js 16 (App Router) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Database** | PostgreSQL (Production) / SQLite (Local) |
| **ORM** | Prisma |
| **File Parsing** | XLSX |
| **Date Utilities** | date-fns |

---

## Project Structure

```
leave-analyzer/
├── app/
│   ├── api/
│   │   ├── upload/          # Serverless API route for file uploads
│   │   └── summaries/       # API route for fetching monthly summaries
│   ├── actions.ts           # Server-side actions for data fetching
│   ├── page.tsx            # Main dashboard component
│   └── layout.tsx          # Root layout
├── lib/
│   └── prisma.ts           # Prisma client singleton
├── prisma/
│   └── schema.prisma       # Database schema definitions
└── middleware.ts          # Next.js middleware for CSP headers
```

### **Key Files:**
- **`app/api/upload/route.ts`**: Handles file uploads, Excel parsing, and database updates
- **`app/api/summaries/route.ts`**: Fetches and returns monthly summary data
- **`app/actions.ts`**: Server-side actions for data aggregation
- **`prisma/schema.prisma`**: Defines data models for employees, attendance records, and monthly summaries

---

## How to Test

1. Download the **Sample Excel File** (if available in the `public` folder).
2. Launch the application and navigate to the upload section.
3. Upload your Excel file via the dashboard.
4. Review the generated analysis and **productivity scores**.
5. Verify the data matches your expectations.

### **Excel File Format:**
Your Excel file should contain the following columns:
- **Employee Name** (or variations: `Name`, `Employee`, `EmployeeName`)
- **Date** (formats supported: `MM/DD/YY`, `DD-MM-YYYY`, `YYYY-MM-DD`)
- **In-Time** (or variations: `In Time`, `Check In`)
- **Out-Time** (or variations: `Out Time`, `Check Out`)

---

## Local Setup Instructions

### **Prerequisites:**
- Node.js 18+ installed
- npm or yarn package manager

### **Installation Steps:**

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd leave-analyzer
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up the database:**
   
   **For Local Development (SQLite):**
   ```bash
   # Update prisma/schema.prisma to use SQLite:
   # datasource db {
   #   provider = "sqlite"
   #   url      = "file:./dev.db"
   # }
   npx prisma generate
   npx prisma db push
   ```
   
   **For Production/Vercel (PostgreSQL):**
   - Set up a PostgreSQL database (see Vercel Deployment section below)
   - Create a `.env` file with your `DATABASE_URL`
   - Run:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Open your browser:**
   Navigate to `http://localhost:3000`

### **Build for Production:**
```bash
npm run build
npm start
```

---

## Notes

- The application processes **entire months** based on the first date found in the Excel file
- Days without attendance records are automatically marked as **absent/leave**
- Productivity is calculated as: `(Actual Hours / Expected Hours) × 100`
- Data is stored in **PostgreSQL** (production) or **SQLite** (local development)

---

**Made with Next.js and TypeScript**
