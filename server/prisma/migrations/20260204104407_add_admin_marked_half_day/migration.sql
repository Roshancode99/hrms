-- CreateEnum
CREATE TYPE "public"."AttendanceStatus" AS ENUM ('UNMARKED', 'PRESENT', 'ABSENT', 'HALF_DAY');

-- CreateEnum
CREATE TYPE "public"."ReimbursementStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'PAID', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."PaymentMethod" AS ENUM ('PAYROLL', 'DIRECT');

-- CreateEnum
CREATE TYPE "public"."ExpenseStatus" AS ENUM ('DRAFT', 'RECORDED', 'SUBMITTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "public"."BrokerChangeType" AS ENUM ('ADD', 'EDIT', 'DELETE');

-- CreateEnum
CREATE TYPE "public"."SettingType" AS ENUM ('SERVER_NUMBER', 'USER_ID', 'STRATEGY', 'STRATEGY_TYPE', 'INSTRUMENT', 'BROKER', 'TAG');

-- AlterTable
ALTER TABLE "public"."Attendance" ADD COLUMN     "isAdminMarkedHalfDay" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "status" "public"."AttendanceStatus" NOT NULL DEFAULT 'UNMARKED';

-- CreateTable
CREATE TABLE "public"."SalaryStructure" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "basicPay" DOUBLE PRECISION NOT NULL,
    "hra" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "allowances" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "deductions" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "payrollType" TEXT NOT NULL DEFAULT 'Monthly',
    "workingDaysPerMonth" INTEGER NOT NULL DEFAULT 22,
    "workingHoursPerDay" DOUBLE PRECISION NOT NULL DEFAULT 8.0,
    "overtimeRate" DOUBLE PRECISION NOT NULL DEFAULT 1.5,
    "lateDeductionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "leaveDeductionType" TEXT NOT NULL DEFAULT 'LOP',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalaryStructure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SalaryRecord" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "salaryStructureId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "totalWorkingDays" INTEGER NOT NULL,
    "actualWorkingDays" INTEGER NOT NULL,
    "presentDays" INTEGER NOT NULL,
    "absentDays" INTEGER NOT NULL,
    "lateArrivals" INTEGER NOT NULL,
    "totalWorkingHours" DOUBLE PRECISION NOT NULL,
    "overtimeHours" DOUBLE PRECISION NOT NULL,
    "basicSalaryEarned" DOUBLE PRECISION NOT NULL,
    "hraEarned" DOUBLE PRECISION NOT NULL,
    "allowancesEarned" DOUBLE PRECISION NOT NULL,
    "overtimePay" DOUBLE PRECISION NOT NULL,
    "lateDeductions" DOUBLE PRECISION NOT NULL,
    "leaveDeductions" DOUBLE PRECISION NOT NULL,
    "grossSalary" DOUBLE PRECISION NOT NULL,
    "totalDeductions" DOUBLE PRECISION NOT NULL,
    "netSalary" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalaryRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PayrollSheet" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "generatedBy" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "totalEmployees" INTEGER NOT NULL,
    "totalGrossSalary" DOUBLE PRECISION NOT NULL,
    "totalNetSalary" DOUBLE PRECISION NOT NULL,
    "totalDeductions" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "finalizedAt" TIMESTAMP(3),
    "finalizedBy" TEXT,

    CONSTRAINT "PayrollSheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PayrollEntry" (
    "id" TEXT NOT NULL,
    "payrollSheetId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "salaryRecordId" TEXT,
    "employeeName" TEXT NOT NULL,
    "employeeEmail" TEXT NOT NULL,
    "position" TEXT,
    "basicPay" DOUBLE PRECISION NOT NULL,
    "hra" DOUBLE PRECISION NOT NULL,
    "allowances" DOUBLE PRECISION NOT NULL,
    "deductions" DOUBLE PRECISION NOT NULL,
    "presentDays" INTEGER NOT NULL,
    "totalWorkingDays" INTEGER NOT NULL,
    "grossSalary" DOUBLE PRECISION NOT NULL,
    "netSalary" DOUBLE PRECISION NOT NULL,
    "reimbursementAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentStatus" TEXT NOT NULL DEFAULT 'Pending',
    "paymentDate" TIMESTAMP(3),
    "paymentReference" TEXT,
    "bankDetails" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SalarySlip" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "payrollEntryId" TEXT,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "slipNumber" TEXT NOT NULL,
    "slipData" JSONB NOT NULL,
    "pdfPath" TEXT,
    "emailSent" BOOLEAN NOT NULL DEFAULT false,
    "emailSentAt" TIMESTAMP(3),
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "generatedBy" TEXT NOT NULL,

    CONSTRAINT "SalarySlip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Reimbursement" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "receiptUrl" TEXT,
    "claimDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "public"."ReimbursementStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewComments" TEXT,
    "paymentMethod" "public"."PaymentMethod",
    "paidAt" TIMESTAMP(3),
    "addedToPayrollId" TEXT,
    "payrollMonth" INTEGER,
    "payrollYear" INTEGER,
    "paymentReference" TEXT,
    "paymentNotes" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reimbursement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Expense" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "expenseDate" TIMESTAMP(3) NOT NULL,
    "receiptUrl" TEXT,
    "location" TEXT,
    "status" "public"."ExpenseStatus" NOT NULL DEFAULT 'DRAFT',
    "reimbursementSubmitted" BOOLEAN NOT NULL DEFAULT false,
    "reimbursementId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TradingSettings" (
    "id" TEXT NOT NULL,
    "type" "public"."SettingType" NOT NULL,
    "value" TEXT NOT NULL,
    "margin" DOUBLE PRECISION,
    "color" TEXT,
    "interest" DOUBLE PRECISION,
    "costPerCr" DOUBLE PRECISION,
    "rackCharge" DOUBLE PRECISION,
    "lineCharge" DOUBLE PRECISION,
    "serverCost" DOUBLE PRECISION,
    "cardCost" DOUBLE PRECISION,
    "otherCost" DOUBLE PRECISION,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TradingSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."BrokerChangeHistory" (
    "id" TEXT NOT NULL,
    "brokerId" TEXT,
    "brokerName" TEXT NOT NULL,
    "changeType" "public"."BrokerChangeType" NOT NULL,
    "oldData" JSONB,
    "newData" JSONB,
    "changedFields" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "changedBy" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "settingId" TEXT,

    CONSTRAINT "BrokerChangeHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DataEntry" (
    "id" TEXT NOT NULL,
    "serverNoId" TEXT,
    "userIdId" TEXT,
    "strategyId" TEXT,
    "strategyTypeId" TEXT,
    "instrumentId" TEXT,
    "brokerId" TEXT,
    "tagId" TEXT,
    "serverNo" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "strategy" TEXT NOT NULL,
    "strategyType" TEXT NOT NULL,
    "instrument" TEXT NOT NULL,
    "broker" TEXT,
    "market" TEXT,
    "tag" TEXT,
    "marginAllocated" DOUBLE PRECISION NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "high" DOUBLE PRECISION,
    "low" DOUBLE PRECISION,
    "dte" INTEGER,
    "turnover" DOUBLE PRECISION,
    "grossPnl" DOUBLE PRECISION NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL,
    "netPnl" DOUBLE PRECISION NOT NULL,
    "backtestPnl" DOUBLE PRECISION,
    "comments" TEXT,
    "screenshot" TEXT,
    "csvFile" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MarginAllocationHistory" (
    "id" TEXT NOT NULL,
    "serverName" TEXT NOT NULL,
    "oldMargin" DOUBLE PRECISION NOT NULL,
    "newMargin" DOUBLE PRECISION NOT NULL,
    "changedBy" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "settingId" TEXT,

    CONSTRAINT "MarginAllocationHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SalaryStructure_employeeId_key" ON "public"."SalaryStructure"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "SalaryRecord_employeeId_month_year_key" ON "public"."SalaryRecord"("employeeId", "month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "PayrollSheet_month_year_key" ON "public"."PayrollSheet"("month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "SalarySlip_slipNumber_key" ON "public"."SalarySlip"("slipNumber");

-- CreateIndex
CREATE UNIQUE INDEX "SalarySlip_employeeId_month_year_key" ON "public"."SalarySlip"("employeeId", "month", "year");

-- CreateIndex
CREATE INDEX "Reimbursement_employeeId_status_idx" ON "public"."Reimbursement"("employeeId", "status");

-- CreateIndex
CREATE INDEX "Reimbursement_status_paymentMethod_idx" ON "public"."Reimbursement"("status", "paymentMethod");

-- CreateIndex
CREATE INDEX "Reimbursement_addedToPayrollId_idx" ON "public"."Reimbursement"("addedToPayrollId");

-- CreateIndex
CREATE INDEX "Expense_employeeId_status_idx" ON "public"."Expense"("employeeId", "status");

-- CreateIndex
CREATE INDEX "Expense_expenseDate_idx" ON "public"."Expense"("expenseDate");

-- CreateIndex
CREATE UNIQUE INDEX "TradingSettings_type_value_key" ON "public"."TradingSettings"("type", "value");

-- CreateIndex
CREATE INDEX "BrokerChangeHistory_brokerId_idx" ON "public"."BrokerChangeHistory"("brokerId");

-- CreateIndex
CREATE INDEX "BrokerChangeHistory_changedAt_idx" ON "public"."BrokerChangeHistory"("changedAt");

-- CreateIndex
CREATE INDEX "BrokerChangeHistory_changeType_idx" ON "public"."BrokerChangeHistory"("changeType");

-- CreateIndex
CREATE INDEX "MarginAllocationHistory_serverName_idx" ON "public"."MarginAllocationHistory"("serverName");

-- CreateIndex
CREATE INDEX "MarginAllocationHistory_changedAt_idx" ON "public"."MarginAllocationHistory"("changedAt");

-- AddForeignKey
ALTER TABLE "public"."SalaryStructure" ADD CONSTRAINT "SalaryStructure_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "public"."Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SalaryRecord" ADD CONSTRAINT "SalaryRecord_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "public"."Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SalaryRecord" ADD CONSTRAINT "SalaryRecord_salaryStructureId_fkey" FOREIGN KEY ("salaryStructureId") REFERENCES "public"."SalaryStructure"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PayrollEntry" ADD CONSTRAINT "PayrollEntry_payrollSheetId_fkey" FOREIGN KEY ("payrollSheetId") REFERENCES "public"."PayrollSheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PayrollEntry" ADD CONSTRAINT "PayrollEntry_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "public"."Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PayrollEntry" ADD CONSTRAINT "PayrollEntry_salaryRecordId_fkey" FOREIGN KEY ("salaryRecordId") REFERENCES "public"."SalaryRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SalarySlip" ADD CONSTRAINT "SalarySlip_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "public"."Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SalarySlip" ADD CONSTRAINT "SalarySlip_payrollEntryId_fkey" FOREIGN KEY ("payrollEntryId") REFERENCES "public"."PayrollEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Reimbursement" ADD CONSTRAINT "Reimbursement_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "public"."Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Reimbursement" ADD CONSTRAINT "Reimbursement_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "public"."Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Reimbursement" ADD CONSTRAINT "Reimbursement_addedToPayrollId_fkey" FOREIGN KEY ("addedToPayrollId") REFERENCES "public"."PayrollSheet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Expense" ADD CONSTRAINT "Expense_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "public"."Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BrokerChangeHistory" ADD CONSTRAINT "BrokerChangeHistory_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "public"."TradingSettings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MarginAllocationHistory" ADD CONSTRAINT "MarginAllocationHistory_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "public"."TradingSettings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
