import { Request, Response } from 'express';
import { prisma } from '../models/prisma';
import type { Employee } from '../models/employee';

export const punchIn = async (req: Request, res: Response) => {
  const user = (req as any).user as Employee;

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        employeeId: user.id,
        punchIn: { gte: today },
      },
    });

    if (existingAttendance) {
      return res.status(400).json({ message: 'You have already punched in today' });
    }

    const attendance = await prisma.attendance.create({
      data: {
        employeeId: user.id,
        punchIn: new Date(),
      },
    });
    res.status(201).json(attendance);
  } catch (error: any) {
    res.status(500).json({ message: 'Error punching in', error: error.message });
  }
};

export const punchOut = async (req: Request, res: Response) => {
  const user = (req as any).user as Employee;

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await prisma.attendance.findFirst({
      where: {
        employeeId: user.id,
        punchIn: { gte: today },
        punchOut: null,
      },
    });

    if (!attendance) {
      return res.status(400).json({ message: 'No punch-in record found for today' });
    }

    const updatedAttendance = await prisma.attendance.update({
      where: { id: attendance.id },
      data: { punchOut: new Date() },
    });
    res.json(updatedAttendance);
  } catch (error: any) {
    res.status(500).json({ message: 'Error punching out', error: error.message });
  }
};

export const getAttendance = async (req: Request, res: Response) => {
  const user = (req as any).user as Employee;

  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 25;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    const whereClause: any = { employeeId: user.id };

    if (startDate || endDate) {
      whereClause.punchIn = {};
      if (startDate) {
        whereClause.punchIn.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // Include the entire end date
        whereClause.punchIn.lte = end;
      }
    }

    const attendances = await prisma.attendance.findMany({
      where: whereClause,
      orderBy: { punchIn: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });
    res.json({ data: attendances, page, limit });
  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching attendance', error: error.message });
  }
};

export const getAttendanceReport = async (req: Request, res: Response) => {
  try {
    const attendances = await prisma.attendance.findMany({
      include: { employee: true },
      orderBy: { punchIn: 'desc' },
    });

    const attendanceReport = attendances.map((attendance) => ({
      id: attendance.id,
      employeeId: attendance.employeeId,
      employeeName: attendance.employee.name,
      employeeEmail: attendance.employee.email,
      punchIn: attendance.punchIn,
      punchOut: attendance.punchOut,
      status: attendance.status,
      isAdminMarkedHalfDay: attendance.isAdminMarkedHalfDay,
      isAdminMarkedOvertime: attendance.isAdminMarkedOvertime,
    }));

    res.status(200).json({ attendances: attendanceReport });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching attendance report', error });
  }
};

// Admin / TeamLead: mark attendance for a specific employee and date
export const adminMarkAttendance = async (req: Request, res: Response) => {
  try {
    const { employeeId, date, status } = req.body as {
      employeeId?: string;
      date?: string;
      status?: 'present' | 'absent' | 'half_day' | 'overtime';
    };

    if (!employeeId || !date || !status) {
      return res.status(400).json({ message: 'employeeId, date and status are required' });
    }

    const dayStart = new Date(date);
    if (Number.isNaN(dayStart.getTime())) {
      return res.status(400).json({ message: 'Invalid date format. Use yyyy-MM-dd.' });
    }
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);

    // Find an existing attendance record for that employee on that date (if any)
    const existing = await prisma.attendance.findFirst({
      where: {
        employeeId,
        punchIn: {
          gte: dayStart,
          lte: dayEnd,
        },
      },
    });

    let attendance: any;
    const statusMap: { [key: string]: string } = {
      'present': 'PRESENT',
      'absent': 'ABSENT',
      'half_day': 'HALF_DAY',
    };

    if (status === 'present') {
      // For present, ensure there is a record with both punchIn and punchOut
      const punchInTime = new Date(dayStart);
      punchInTime.setHours(9, 15, 0, 0);
      const punchOutTime = new Date(dayStart);
      punchOutTime.setHours(17, 0, 0, 0);

      if (existing) {
        attendance = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            punchIn: existing.punchIn < dayStart ? punchInTime : existing.punchIn,
            punchOut: punchOutTime,
            status: 'PRESENT',
          },
          include: { employee: true },
        });
      } else {
        attendance = await prisma.attendance.create({
          data: {
            employeeId,
            punchIn: punchInTime,
            punchOut: punchOutTime,
            status: 'PRESENT',
          },
          include: { employee: true },
        });
      }
    } else if (status === 'absent') {
      // status === 'absent'
      const punchInTime = new Date(dayStart);
      punchInTime.setHours(9, 15, 0, 0);

      if (existing) {
        attendance = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            punchIn: existing.punchIn < dayStart ? punchInTime : existing.punchIn,
            punchOut: null,
            status: 'ABSENT',
          },
          include: { employee: true },
        });
      } else {
        attendance = await prisma.attendance.create({
          data: {
            employeeId,
            punchIn: punchInTime,
            punchOut: null,
            status: 'ABSENT',
          },
          include: { employee: true },
        });
      }
    } else if (status === 'half_day') {
      // Half day - mark with morning half (9:15 AM - 1:00 PM)
      const punchInTime = new Date(dayStart);
      punchInTime.setHours(9, 15, 0, 0);
      const punchOutTime = new Date(dayStart);
      punchOutTime.setHours(13, 0, 0, 0); // 1 PM

      if (existing) {
        attendance = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            punchIn: existing.punchIn < dayStart ? punchInTime : existing.punchIn,
            punchOut: punchOutTime,
            status: 'HALF_DAY',
            isAdminMarkedHalfDay: true,
          },
          include: { employee: true },
        });
      } else {
        attendance = await prisma.attendance.create({
          data: {
            employeeId,
            punchIn: punchInTime,
            punchOut: punchOutTime,
            status: 'HALF_DAY',
            isAdminMarkedHalfDay: true,
          },
          include: { employee: true },
        });
      }
    } else if (status === 'overtime') {
      // Overtime - mark with extended hours (9:15 AM - 10:00 PM)
      const punchInTime = new Date(dayStart);
      punchInTime.setHours(9, 15, 0, 0);
      const punchOutTime = new Date(dayStart);
      punchOutTime.setHours(22, 0, 0, 0); // 10 PM

      if (existing) {
        attendance = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            punchIn: existing.punchIn < dayStart ? punchInTime : existing.punchIn,
            punchOut: punchOutTime,
            status: 'OVERTIME',
            isAdminMarkedOvertime: true,
          },
          include: { employee: true },
        });
      } else {
        attendance = await prisma.attendance.create({
          data: {
            employeeId,
            punchIn: punchInTime,
            punchOut: punchOutTime,
            status: 'OVERTIME',
            isAdminMarkedOvertime: true,
          },
          include: { employee: true },
        });
      }
    }

    if (!attendance) {
      return res.status(400).json({ message: 'Invalid status provided' });
    }

    return res.status(200).json({
      id: attendance.id,
      employeeId: attendance.employeeId,
      employeeName: attendance.employee.name,
      employeeEmail: attendance.employee.email,
      punchIn: attendance.punchIn,
      punchOut: attendance.punchOut,
      status: attendance.status,
      isAdminMarkedHalfDay: attendance.isAdminMarkedHalfDay,
      isAdminMarkedOvertime: attendance.isAdminMarkedOvertime,
    });
  } catch (error: any) {
    return res
      .status(500)
      .json({ message: 'Error marking attendance', error: error.message });
  }
};