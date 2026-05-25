import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads/receipts');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'receipt-' + uniqueSuffix + path.extname(file.originalname));
  }
});

export const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images (JPEG, PNG) and PDF files are allowed'));
    }
  }
});

export const submitReimbursement = async (req: Request, res: Response) => {
  try {
    const { category, description, amount } = req.body;
    const user = (req as any).user;
    
    const reimbursement = await prisma.reimbursement.create({
      data: {
        employeeId: user.id,
        category: category,
        description,
        amount: parseFloat(amount),
        receiptUrl: req.file ? `/uploads/receipts/${req.file.filename}` : null,
        status: 'PENDING'
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.status(201).json({
      message: 'Reimbursement claim submitted successfully',
      reimbursement
    });
  } catch (error) {
    console.error('Error submitting reimbursement:', error);
    res.status(500).json({ message: 'Failed to submit reimbursement claim' });
  }
};

export const getReimbursements = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { status, category, page = 1, limit = 20 } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    
    let whereClause: any = {};
    
    if (user.role === 'Employee') {
      whereClause.employeeId = user.id;
    }
    if (status) whereClause.status = status;
    if (category) whereClause.category = category;

    const [reimbursements, total] = await Promise.all([
      prisma.reimbursement.findMany({
        where: whereClause,
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          reviewer: {
            select: {
              id: true,
              name: true
            }
          }
        },
        orderBy: {
          submittedAt: 'desc'
        },
        skip,
        take: parseInt(limit as string)
      }),
      prisma.reimbursement.count({ where: whereClause })
    ]);

    res.json({
      reimbursements,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string),
        hasNext: skip + reimbursements.length < total,
        hasPrev: parseInt(page as string) > 1
      }
    });
  } catch (error) {
    console.error('Error fetching reimbursements:', error);
    res.status(500).json({ message: 'Failed to fetch reimbursements' });
  }
};

export const reviewReimbursement = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, comments, paymentMethod } = req.body;
    const user = (req as any).user;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const updatedReimbursement = await prisma.reimbursement.update({
      where: { id },
      data: {
        status,
        reviewComments: comments,
        reviewedBy: user.id,
        reviewedAt: new Date(),
        paymentMethod: status === 'APPROVED' ? paymentMethod : null
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.json({
      message: `Reimbursement ${status.toLowerCase()} successfully`,
      reimbursement: updatedReimbursement
    });
  } catch (error) {
    console.error('Error reviewing reimbursement:', error);
    res.status(500).json({ message: 'Failed to review reimbursement' });
  }
};

export const bulkReviewReimbursements = async (req: Request, res: Response) => {
  try {
    const { reimbursementIds, status, comments, paymentMethod } = req.body;
    const user = (req as any).user;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const updatedReimbursements = await prisma.reimbursement.updateMany({
      where: {
        id: { in: reimbursementIds },
        status: 'PENDING'
      },
      data: {
        status,
        reviewComments: comments,
        reviewedBy: user.id,
        reviewedAt: new Date(),
        paymentMethod: status === 'APPROVED' ? paymentMethod : null
      }
    });

    res.json({
      message: `${updatedReimbursements.count} reimbursements ${status.toLowerCase()} successfully`,
      count: updatedReimbursements.count
    });
  } catch (error) {
    console.error('Error bulk reviewing reimbursements:', error);
    res.status(500).json({ message: 'Failed to bulk review reimbursements' });
  }
};

export const addToNextPayroll = async (req: Request, res: Response) => {
  try {
    const { month, year } = req.body;
    
    const reimbursements = await prisma.reimbursement.findMany({
      where: {
        status: 'APPROVED',
        paymentMethod: 'PAYROLL',
        addedToPayrollId: null
      },
      include: {
        employee: true
      }
    });

    if (reimbursements.length === 0) {
      return res.json({ message: 'No pending reimbursements to add to payroll' });
    }

    const employeeReimbursements = reimbursements.reduce((acc, reimb) => {
      if (!acc[reimb.employeeId]) {
        acc[reimb.employeeId] = {
          employee: reimb.employee,
          reimbursements: [],
          totalAmount: 0
        };
      }
      acc[reimb.employeeId].reimbursements.push(reimb);
      acc[reimb.employeeId].totalAmount += reimb.amount;
      return acc;
    }, {} as any);

    res.json({
      message: `Found ${reimbursements.length} reimbursements ready for payroll integration`,
      summary: Object.values(employeeReimbursements).map((emp: any) => ({
        employeeName: emp.employee.name,
        reimbursementCount: emp.reimbursements.length,
        totalAmount: emp.totalAmount
      }))
    });
  } catch (error) {
    console.error('Error processing reimbursements for payroll:', error);
    res.status(500).json({ message: 'Failed to process reimbursements for payroll' });
  }
};

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    
    let whereClause = {};
    if (user.role === 'Employee') {
      whereClause = { employeeId: user.id };
    }

    const [
      totalPending,
      totalApproved,
      totalRejected,
      totalAmount,
      recentReimbursements
    ] = await Promise.all([
      prisma.reimbursement.count({
        where: { ...whereClause, status: 'PENDING' }
      }),
      prisma.reimbursement.count({
        where: { ...whereClause, status: 'APPROVED' }
      }),
      prisma.reimbursement.count({
        where: { ...whereClause, status: 'REJECTED' }
      }),
      prisma.reimbursement.aggregate({
        where: { ...whereClause, status: 'APPROVED' },
        _sum: { amount: true }
      }),
      prisma.reimbursement.findMany({
        where: whereClause,
        include: {
          employee: user.role !== 'Employee' ? {
            select: { id: true, name: true, email: true }
          } : undefined
        },
        orderBy: { submittedAt: 'desc' },
        take: 5
      })
    ]);

    res.json({
      stats: {
        pending: totalPending,
        approved: totalApproved,
        rejected: totalRejected,
        totalApprovedAmount: totalAmount._sum.amount || 0
      },
      recentReimbursements
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard statistics' });
  }
};

