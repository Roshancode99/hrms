import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { startOfMonth, endOfMonth, format, parseISO, differenceInMinutes, getDay, eachDayOfInterval, isSameDay, isWeekend } from 'date-fns';

const prisma = new PrismaClient();

function safeDateParse(dateValue: any): Date {
  if (typeof dateValue === 'number') {
    return new Date(dateValue);
  } else if (typeof dateValue === 'string') {
    return parseISO(dateValue);
  } else if (dateValue instanceof Date) {
    return dateValue;
  } else {
    return new Date(dateValue);
  }
}

export const getSalaryStructures = async (req: Request, res: Response) => {
  try {
    const salaryStructures = await prisma.salaryStructure.findMany({
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true,
            role: true
          }
        }
      },
      where: {
        isActive: true
      }
    });

    res.json(salaryStructures);
  } catch (error) {
    console.error('Error fetching salary structures:', error);
    res.status(500).json({ message: 'Failed to fetch salary structures' });
  }
};

export const getSalaryStructure = async (req: Request, res: Response) => {
  try {
    const { employeeId } = req.params;

    const salaryStructure = await prisma.salaryStructure.findUnique({
      where: { employeeId },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true,
            role: true
          }
        }
      }
    });

    if (!salaryStructure) {
      return res.status(404).json({ message: 'Salary structure not found' });
    }

    res.status(200).json(salaryStructure);
  } catch (error) {
    console.error('Error fetching salary structure:', error);
    res.status(500).json({ message: 'Failed to fetch salary structure' });
  }
};

export const createSalaryStructure = async (req: Request, res: Response) => {
  try {
    const { 
      employeeId, 
      basicPay, 
      hra, 
      allowances, 
      deductions,
      payrollType = 'Monthly',
      workingDaysPerMonth = 22,
      workingHoursPerDay = 8.0,
      overtimeRate = 1.5,
      lateDeductionRate = 0,
      leaveDeductionType = 'LOP'
    } = req.body;

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const existingStructure = await prisma.salaryStructure.findUnique({
      where: { employeeId }
    });

    if (existingStructure) {
      return res.status(400).json({ message: 'Salary structure already exists for this employee' });
    }

    const salaryStructure = await prisma.salaryStructure.create({
      data: {
        employeeId,
        basicPay: parseFloat(basicPay),
        hra: parseFloat(hra) || 0,
        allowances: parseFloat(allowances) || 0,
        deductions: parseFloat(deductions) || 0,
        payrollType,
        workingDaysPerMonth: parseInt(workingDaysPerMonth),
        workingHoursPerDay: parseFloat(workingHoursPerDay),
        overtimeRate: parseFloat(overtimeRate),
        lateDeductionRate: parseFloat(lateDeductionRate),
        leaveDeductionType
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true,
            role: true
          }
        }
      }
    });

    res.status(201).json(salaryStructure);
  } catch (error) {
    console.error('Error creating salary structure:', error);
    res.status(500).json({ message: 'Failed to create salary structure' });
  }
};

export const updateSalaryStructure = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { 
      basicPay, 
      hra, 
      allowances, 
      deductions,
      payrollType = 'Monthly',
      workingDaysPerMonth = 22,
      workingHoursPerDay = 8.0,
      overtimeRate = 1.5,
      lateDeductionRate = 0,
      leaveDeductionType = 'LOP'
    } = req.body;

    const salaryStructure = await prisma.salaryStructure.findUnique({
      where: { id }
    });

    if (!salaryStructure) {
      return res.status(404).json({ message: 'Salary structure not found' });
    }

    const updatedStructure = await prisma.salaryStructure.update({
      where: { id },
      data: {
        basicPay: parseFloat(basicPay),
        hra: parseFloat(hra) || 0,
        allowances: parseFloat(allowances) || 0,
        deductions: parseFloat(deductions) || 0,
        payrollType,
        workingDaysPerMonth: parseInt(workingDaysPerMonth),
        workingHoursPerDay: parseFloat(workingHoursPerDay),
        overtimeRate: parseFloat(overtimeRate),
        lateDeductionRate: parseFloat(lateDeductionRate),
        leaveDeductionType,
        updatedAt: new Date()
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true,
            role: true
          }
        }
      }
    });

    res.json(updatedStructure);
  } catch (error) {
    console.error('Error updating salary structure:', error);
    res.status(500).json({ message: 'Failed to update salary structure' });
  }
};

export const calculateMonthlySalary = async (req: Request, res: Response) => {
  try {
    const { employeeId, month, year } = req.body;

    const salaryStructure = await prisma.salaryStructure.findUnique({
      where: { employeeId },
      include: { employee: true }
    });

    if (!salaryStructure) {
      return res.status(404).json({ message: 'Salary structure not found for employee' });
    }

    const salaryRecord = await calculateSalaryForEmployee(employeeId, month, year);

    res.json(salaryRecord);
  } catch (error) {
    console.error('Error calculating monthly salary:', error);
    res.status(500).json({ message: 'Failed to calculate monthly salary' });
  }
};

export const bulkCalculateSalaries = async (req: Request, res: Response) => {
  try {
    const { month, year, employeeIds } = req.body;
    console.log('Bulk salary calculation for month:', month, 'year:', year, 'for employees:', employeeIds);

    const results = [];
    const errors = [];

    for (const employeeId of employeeIds) {
      try {
        const result = await calculateSalaryForEmployee(employeeId, month, year);
        console.log(`Calculated salary for employee ${employeeId}:`, result);
        results.push(result);
      } catch (error: any) {
        console.error(`Error calculating salary for employee ${employeeId}:`, error);
        errors.push({ employeeId, error: error.message });
      }
    }

    res.json({
      success: results.length,
      results,
      errors
    });
  } catch (error) {
    console.error('Error in bulk salary calculation:', error);
    res.status(500).json({ message: 'Failed to calculate salaries' });
  }
};

export const getSalaryRecords = async (req: Request, res: Response) => {
  try {
    const { month, year, employeeId } = req.query;

    const whereClause: any = {};
    if (month) whereClause.month = parseInt(month as string);
    if (year) whereClause.year = parseInt(year as string);
    if (employeeId) whereClause.employeeId = employeeId;

    const salaryRecords = await prisma.salaryRecord.findMany({
      where: whereClause,
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true
          }
        },
        salaryStructure: true
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
        { employee: { name: 'asc' } }
      ]
    });

    res.json(salaryRecords);
  } catch (error) {
    console.error('Error fetching salary records:', error);
    res.status(500).json({ message: 'Failed to fetch salary records' });
  }
};

export const approveSalary = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;

    const salaryRecord = await prisma.salaryRecord.findUnique({
      where: { id },
      include: { employee: true }
    });

    if (!salaryRecord) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    const updatedRecord = await prisma.salaryRecord.update({
      where: { id },
      data: {
        status: 'Approved',
        approvedBy: user.id,
        approvedAt: new Date()
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true
          }
        }
      }
    });

    res.json(updatedRecord);
  } catch (error) {
    console.error('Error approving salary:', error);
    res.status(500).json({ message: 'Failed to approve salary' });
  }
};

export const markSalaryAsPaid = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const salaryRecord = await prisma.salaryRecord.findUnique({
      where: { id }
    });

    if (!salaryRecord) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    if (salaryRecord.status !== 'Approved') {
      return res.status(400).json({ message: 'Salary must be approved before marking as paid' });
    }

    const updatedRecord = await prisma.salaryRecord.update({
      where: { id },
      data: {
        status: 'Paid',
        paidAt: new Date()
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true
          }
        }
      }
    });

    res.json(updatedRecord);
  } catch (error) {
    console.error('Error marking salary as paid:', error);
    res.status(500).json({ message: 'Failed to mark salary as paid' });
  }
};

async function calculateSalaryForEmployee(employeeId: string, month: number, year: number) {
  const salaryStructure = await prisma.salaryStructure.findUnique({
    where: { employeeId },
    include: { employee: true }
  });

  if (!salaryStructure) {
    throw new Error('Salary structure not found for employee');
  }

  const startDate = startOfMonth(new Date(year, month - 1));
  const endDate = endOfMonth(new Date(year, month - 1));

  const attendanceRecords = await prisma.attendance.findMany({
    where: {
      employeeId,
      punchIn: {
        gte: startDate,
        lte: endDate
      }
    },
    orderBy: { punchIn: 'asc' }
  });

  const attendanceMetrics = calculateAttendanceMetrics(
    attendanceRecords, 
    salaryStructure.workingDaysPerMonth,
    salaryStructure.workingHoursPerDay,
    startDate,
    endDate
  );

  const salaryCalculation = calculateSalaryComponents(
    salaryStructure,
    attendanceMetrics
  );

  const existingRecord = await prisma.salaryRecord.findUnique({
    where: {
      employeeId_month_year: {
        employeeId,
        month,
        year
      }
    }
  });

  let salaryRecord;
  if (existingRecord) {
    salaryRecord = await prisma.salaryRecord.update({
      where: { id: existingRecord.id },
      data: {
        ...attendanceMetrics,
        ...salaryCalculation,
        updatedAt: new Date()
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true
          }
        },
        salaryStructure: true
      }
    });
  } else {
    salaryRecord = await prisma.salaryRecord.create({
      data: {
        employeeId,
        salaryStructureId: salaryStructure.id,
        month,
        year,
        ...attendanceMetrics,
        ...salaryCalculation
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
            position: true
          }
        },
        salaryStructure: true
      }
    });
  }

  return salaryRecord;
}

function calculateAttendanceMetrics(
  attendanceRecords: any[], 
  workingDaysPerMonth: number, 
  workingHoursPerDay: number,
  startDate: Date,
  endDate: Date
) {
  const allDaysInMonth = eachDayOfInterval({ start: startDate, end: endDate });
  const workingDaysInMonth = allDaysInMonth.filter(day => !isWeekend(day));
  const totalWorkingDays = workingDaysInMonth.length;

  let presentDays = 0;
  let totalWorkingHours = 0;
  let lateArrivals = 0;

  const attendanceByDate = new Map();
  
  attendanceRecords.forEach(record => {
    const punchInDate = safeDateParse(record.punchIn);
    const date = format(punchInDate, 'yyyy-MM-dd');
    
    if (!attendanceByDate.has(date)) {
      attendanceByDate.set(date, []);
    }
    attendanceByDate.get(date).push(record);
  });

  attendanceByDate.forEach((dayRecords, date) => {
    const completeRecord = dayRecords.find((record: any) => record.punchOut);
    
    if (completeRecord) {
      presentDays++;
      
      const punchIn = safeDateParse(completeRecord.punchIn);
      const punchOut = safeDateParse(completeRecord.punchOut);
      const hoursWorked = differenceInMinutes(punchOut, punchIn) / 60;
      
      totalWorkingHours += hoursWorked;
      
      const WORK_START_HOUR = 9;
      const WORK_START_MINUTE = 15;
      if (
        punchIn.getHours() > WORK_START_HOUR ||
        (punchIn.getHours() === WORK_START_HOUR && punchIn.getMinutes() > WORK_START_MINUTE)
      ) {
        lateArrivals++;
      }
    }
  });

  const absentDays = totalWorkingDays - presentDays;

  return {
    totalWorkingDays, // This is now the ACTUAL working days in the month
    actualWorkingDays: totalWorkingDays,
    presentDays,
    absentDays,
    lateArrivals,
    totalWorkingHours,
    overtimeHours: 0 // Always 0 - no overtime calculations
  };
}



function calculateSalaryComponents(salaryStructure: any, attendanceMetrics: any) {
  const {
    basicPay,
    hra,
    allowances,
    deductions
  } = salaryStructure;

  const {
    presentDays,
    absentDays,
    totalWorkingDays
  } = attendanceMetrics;

  // CHANGED: Calculate daily rates based on 30 days
  const dailyBasicRate = basicPay / 30;
  const dailyHraRate = hra / 30;
  const dailyAllowanceRate = allowances / 30;

  // CHANGED: Only pay for days actually worked
  const basicSalaryEarned = presentDays * dailyBasicRate;
  const hraEarned = presentDays * dailyHraRate;
  const allowancesEarned = presentDays * dailyAllowanceRate;

  // CHANGED: No leave deductions - you just don't get paid for absent days
  const leaveDeductions = 0;

  const grossSalary = basicSalaryEarned + hraEarned + allowancesEarned;
  const totalDeductions = deductions; // Only fixed deductions, no leave deductions
  const netSalary = grossSalary - totalDeductions;

  return {
    basicSalaryEarned: Math.round(basicSalaryEarned * 100) / 100,
    hraEarned: Math.round(hraEarned * 100) / 100,
    allowancesEarned: Math.round(allowancesEarned * 100) / 100,
    overtimePay: 0, // Always 0 - no overtime
    lateDeductions: 0, // Always 0 - no late deductions
    leaveDeductions: 0, // Always 0 - no deductions for absence
    grossSalary: Math.round(grossSalary * 100) / 100,
    totalDeductions: Math.round(totalDeductions * 100) / 100,
    netSalary: Math.round(netSalary * 100) / 100
  };
}
