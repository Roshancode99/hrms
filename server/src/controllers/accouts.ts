import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

    res.json(salaryStructure);
  } catch (error) {
    console.error('Error fetching salary structure:', error);
    res.status(500).json({ message: 'Failed to fetch salary structure' });
  }
};

export const createSalaryStructure = async (req: Request, res: Response) => {
  try {
    const { employeeId, basicPay, hra, allowances, deductions } = req.body;

    // Check if employee exists
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId }
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Check if salary structure already exists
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
        deductions: parseFloat(deductions) || 0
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
    const { basicPay, hra, allowances, deductions } = req.body;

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
