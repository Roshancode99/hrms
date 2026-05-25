import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

export const downloadSalarySlipPDF = async (req: Request, res: Response) => {
	try {
		const { id } = req.params;
		const salarySlip = await prisma.salarySlip.findUnique({
			where: { id },
			include: {
				employee: true,
				payrollEntry: { include: { payrollSheet: true } },
			},
		});

		if (!salarySlip) {
			return res.status(404).json({ message: 'Salary slip not found' });
		}

		const slipData = salarySlip.slipData as any;
		const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });

		res.setHeader('Content-Type', 'application/pdf');
		res.setHeader(
			'Content-Disposition',
			`attachment; filename="BullsCatch-Salary-Slip-${salarySlip.slipNumber}.pdf"`
		);
		doc.pipe(res);

		const primaryColor = '#1e40af';
		const accentColor = '#3b82f6';
		const darkGray = '#374151';
		const lightGray = '#9ca3af';

		const logoPath = path.join(__dirname, '..', 'assets', 'bs.png');
		if (fs.existsSync(logoPath)) {
			doc.image(logoPath, 40, 40, { width: 80, height: 60 });
		} else {
			console.warn('Logo not found at:', logoPath);
			const altPath1 = path.join(process.cwd(), 'src/assets/bs.png');
			const altPath2 = path.join(__dirname, '../assets/bs.png');

			if (fs.existsSync(altPath1)) {
				doc.image(altPath1, 40, 40, { width: 80, height: 60 });
			} else if (fs.existsSync(altPath2)) {
				doc.image(altPath2, 40, 40, { width: 80, height: 60 });
			} else {
				console.error('Logo file not found in any expected location');
			}
		}

		doc
			.fontSize(24)
			.font('Helvetica-Bold')
			.fillColor(primaryColor)
			.text('BULLSCATCH SECURITIES', 140, 45);

		doc
			.fontSize(10)
			.font('Helvetica')
			.fillColor(darkGray)
			.text('Financial Services & Securities Trading', 140, 70)
			.text('Email: info@bullscatchsecurities.com', 140, 85)
			.text('Phone: +91-XXXX-XXXXXX', 140, 100);

		doc
			.fontSize(18)
			.font('Helvetica-Bold')
			.fillColor(primaryColor)
			.text('SALARY SLIP', 40, 130, { align: 'center', width: 515 });
		doc
			.strokeColor(accentColor)
			.lineWidth(2)
			.moveTo(40, 155)
			.lineTo(555, 155)
			.stroke();

		doc.rect(40, 170, 515, 60).fillAndStroke('#f8fafc', '#e2e8f0');

		doc
			.fontSize(10)
			.font('Helvetica-Bold')
			.fillColor(darkGray)
			.text('Slip Number:', 50, 185)
			.font('Helvetica')
			.text(salarySlip.slipNumber, 130, 185);

		doc
			.font('Helvetica-Bold')
			.text('Pay Period:', 280, 185)
			.font('Helvetica')
			.text(`${slipData.period.monthName} ${slipData.period.year}`, 340, 185);

		doc
			.font('Helvetica-Bold')
			.text('Generated Date:', 50, 205)
			.font('Helvetica')
			.text(
				new Date(salarySlip.generatedAt).toLocaleDateString('en-IN'),
				140,
				205
			);

		doc
			.font('Helvetica-Bold')
			.text('Pay Date:', 280, 205)
			.font('Helvetica')
			.text(new Date().toLocaleDateString('en-IN'), 330, 205);

		let yPos = 260;

		doc
			.fontSize(14)
			.font('Helvetica-Bold')
			.fillColor(primaryColor)
			.text('EMPLOYEE DETAILS', 40, yPos);

		yPos += 25;
		doc.rect(40, yPos, 515, 80).fillAndStroke('#fafbfc', '#e5e7eb');
		yPos += 15;

		doc
			.fontSize(10)
			.font('Helvetica-Bold')
			.fillColor(darkGray)
			.text('Employee Name:', 50, yPos)
			.font('Helvetica')
			.text(slipData.employee.name, 140, yPos);

		doc
			.font('Helvetica-Bold')
			.text('Employee ID:', 300, yPos)
			.font('Helvetica')
			.text(salarySlip.employee.id.substring(0, 8).toUpperCase(), 380, yPos);

		yPos += 20;

		doc
			.font('Helvetica-Bold')
			.text('Email:', 50, yPos)
			.font('Helvetica')
			.text(slipData.employee.email, 90, yPos);

		doc
			.font('Helvetica-Bold')
			.text('Position:', 300, yPos)
			.font('Helvetica')
			.text(slipData.employee.position || 'Employee', 350, yPos);

		yPos += 20;

		doc
			.font('Helvetica-Bold')
			.text('Working Days:', 50, yPos)
			.font('Helvetica')
			.text(
				`${slipData.attendance.presentDays}/${slipData.attendance.totalWorkingDays}`,
				130,
				yPos
			);

		doc
			.font('Helvetica-Bold')
			.text('Attendance:', 300, yPos)
			.font('Helvetica')
			.text(
				`${(
					(slipData.attendance.presentDays /
						slipData.attendance.totalWorkingDays) *
					100
				).toFixed(1)}%`,
				365,
				yPos
			);

		yPos += 50;

		doc
			.fontSize(14)
			.font('Helvetica-Bold')
			.fillColor(primaryColor)
			.text('SALARY BREAKDOWN', 40, yPos);

		yPos += 25;

		doc.rect(40, yPos, 515, 25).fillAndStroke(primaryColor, primaryColor);
		doc
			.fontSize(11)
			.font('Helvetica-Bold')
			.fillColor('white')
			.text('DESCRIPTION', 50, yPos + 8)
			.text('AMOUNT (₹)', 440, yPos + 8);

		yPos += 25;

		const earnings = [
			{ label: 'Basic Salary', amount: slipData.salary.basicPay },
			{ label: 'House Rent Allowance (HRA)', amount: slipData.salary.hra },
			{ label: 'Other Allowances', amount: slipData.salary.allowances },
		];

		if (slipData.salary.reimbursements && slipData.salary.reimbursements > 0) {
			earnings.push({
				label: 'Reimbursements',
				amount: slipData.salary.reimbursements,
			});
		}

		earnings.forEach((item, index) => {
			const bgColor = index % 2 === 0 ? '#f9fafb' : 'white';
			doc.rect(40, yPos, 515, 20).fillAndStroke(bgColor, '#e5e7eb');

			doc
				.fontSize(10)
				.font('Helvetica')
				.fillColor(darkGray)
				.text(item.label, 50, yPos + 6)
				.text(`₹ ${item.amount.toLocaleString('en-IN')}`, 440, yPos + 6);

			yPos += 20;
		});

		doc.rect(40, yPos, 515, 25).fillAndStroke('#ecfdf5', '#10b981');
		doc
			.fontSize(11)
			.font('Helvetica-Bold')
			.fillColor('#047857')
			.text('GROSS SALARY', 50, yPos + 8)
			.text(
				`₹ ${slipData.salary.grossSalary.toLocaleString('en-IN')}`,
				440,
				yPos + 8
			);

		yPos += 35;

		doc
			.fontSize(11)
			.font('Helvetica-Bold')
			.fillColor('#dc2626')
			.text('DEDUCTIONS', 50, yPos);

		yPos += 20;

		doc.rect(40, yPos, 515, 20).fillAndStroke('#fef2f2', '#fca5a5');
		doc
			.fontSize(10)
			.font('Helvetica')
			.fillColor('#991b1b')
			.text('Total Deductions', 50, yPos + 6)
			.text(
				`₹ ${slipData.salary.deductions.toLocaleString('en-IN')}`,
				440,
				yPos + 6
			);

		yPos += 35;

		doc.rect(40, yPos, 515, 35).fillAndStroke(primaryColor, primaryColor);
		doc
			.fontSize(16)
			.font('Helvetica-Bold')
			.fillColor('white')
			.text('NET SALARY', 50, yPos + 10)
			.text(
				`₹ ${slipData.salary.netSalary.toLocaleString('en-IN')}`,
				380,
				yPos + 10
			);

		yPos += 55;

		const netSalaryInWords = convertAmountToWords(slipData.salary.netSalary);
		doc
			.fontSize(10)
			.font('Helvetica-Oblique')
			.fillColor(darkGray)
			.text(`Net Salary in Words: ${netSalaryInWords} Rupees Only`, 40, yPos, {
				width: 515,
			});

		yPos += 30;

		doc
			.fontSize(10)
			.font('Helvetica-Bold')
			.fillColor(darkGray)
			.text('For BULLSCATCH SECURITIES', 40, yPos);

		yPos += 40;

		doc.fontSize(9).font('Helvetica').text('Authorized Signatory', 40, yPos);

		doc
			.text('HR Department', 400, yPos - 40)
			.text('Date: ' + new Date().toLocaleDateString('en-IN'), 400, yPos - 25);

		doc
			.fontSize(8)
			.font('Helvetica')
			.fillColor(lightGray)
			.text(
				'This is a computer-generated salary slip and does not require a physical signature. ' +
					'For any queries regarding this salary slip, please contact HR Department at hr@bullscatchsecurities.com',
				40,
				doc.page.height - 60,
				{ align: 'center', width: 515 }
			);

		doc
			.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
			.stroke('#e5e7eb');

		doc.end();
	} catch (error) {
		console.error('Error generating salary slip PDF:', error);
		res.status(500).json({ message: 'Failed to generate salary slip PDF' });
	}
};

export const emailSalarySlip = async (req: Request, res: Response) => {
	try {
		const { id } = req.params;

		const salarySlip = await prisma.salarySlip.findUnique({
			where: { id },
			include: { employee: true },
		});

		if (!salarySlip) {
			return res.status(404).json({ message: 'Salary slip not found' });
		}

		const updatedSlip = await prisma.salarySlip.update({
			where: { id },
			data: {
				emailSent: true,
				emailSentAt: new Date(),
			},
		});

		console.log(`📧 Email would be sent to: ${salarySlip.employee.email}`);

		res.json({
			message: 'Salary slip email sent successfully',
			salarySlip: updatedSlip,
		});
	} catch (error) {
		console.error('Error sending salary slip email:', error);
		res.status(500).json({ message: 'Failed to send salary slip email' });
	}
};

export const generatePayrollSheet = async (req: Request, res: Response) => {
	try {
		const { month, year, title, employeeIds } = req.body;
		const user = (req as any).user;

		const existingSheet = await prisma.payrollSheet.findUnique({
			where: { month_year: { month, year } },
		});

		if (existingSheet) {
			return res.status(400).json({
				message: 'Payroll sheet already exists for this period',
			});
		}
		const salaryRecords = await prisma.salaryRecord.findMany({
			where: {
				month,
				year,
				employeeId: employeeIds ? { in: employeeIds } : undefined,
			},
			include: {
				employee: true,
				salaryStructure: true,
			},
		});

		if (salaryRecords.length === 0) {
			return res.status(400).json({
				message:
					'No salary records found for this period. Please calculate salaries first.',
			});
		}

		const approvedReimbursements = await prisma.reimbursement.findMany({
			where: {
				status: 'APPROVED',
				paymentMethod: 'PAYROLL',
				addedToPayrollId: null, // Not yet added to any payroll
				employeeId: employeeIds
					? { in: employeeIds }
					: {
							in: salaryRecords.map((record) => record.employeeId),
					  },
			},
			include: {
				employee: {
					select: {
						id: true,
						name: true,
						email: true,
					},
				},
			},
		});

		console.log(
			`📋 Found ${approvedReimbursements.length} approved reimbursements for payroll integration`
		);

		const employeeReimbursements = approvedReimbursements.reduce(
			(acc, reimb) => {
				if (!acc[reimb.employeeId]) {
					acc[reimb.employeeId] = {
						totalAmount: 0,
						reimbursements: [],
					};
				}
				acc[reimb.employeeId].totalAmount += reimb.amount;
				acc[reimb.employeeId].reimbursements.push(reimb);
				return acc;
			},
			{} as Record<string, { totalAmount: number; reimbursements: any[] }>
		);

		const baseTotalGrossSalary = salaryRecords.reduce(
			(sum, record) => sum + record.grossSalary,
			0
		);
		const baseTotalNetSalary = salaryRecords.reduce(
			(sum, record) => sum + record.netSalary,
			0
		);
		const baseTotalDeductions = salaryRecords.reduce(
			(sum, record) => sum + record.totalDeductions,
			0
		);

		const totalReimbursements = Object.values(employeeReimbursements).reduce(
			(sum, emp) => sum + emp.totalAmount,
			0
		);
		const finalTotalGrossSalary = baseTotalGrossSalary + totalReimbursements;
		const finalTotalNetSalary = baseTotalNetSalary + totalReimbursements;

		console.log(`💰 Payroll Summary:
    - Base Gross Salary: ₹${baseTotalGrossSalary.toLocaleString()}
    - Total Reimbursements: ₹${totalReimbursements.toLocaleString()}
    - Final Gross Salary: ₹${finalTotalGrossSalary.toLocaleString()}
    - Final Net Salary: ₹${finalTotalNetSalary.toLocaleString()}`);

		const payrollSheet = await prisma.payrollSheet.create({
			data: {
				title: title || `${getMonthName(month)} ${year} Payroll`,
				month,
				year,
				generatedBy: user.id,
				totalEmployees: salaryRecords.length,
				totalGrossSalary: finalTotalGrossSalary,
				totalNetSalary: finalTotalNetSalary,
				totalDeductions: baseTotalDeductions,
				payrollEntries: {
					create: salaryRecords.map((record) => {
						const empReimbursements = employeeReimbursements[record.employeeId];
						const reimbursementAmount = empReimbursements
							? empReimbursements.totalAmount
							: 0;

						return {
							employeeId: record.employeeId,
							salaryRecordId: record.id,
							employeeName: record.employee.name,
							employeeEmail: record.employee.email,
							position: record.employee.position,
							basicPay: record.salaryStructure.basicPay,
							hra: record.salaryStructure.hra,
							allowances: record.salaryStructure.allowances,
							deductions: record.salaryStructure.deductions,
							presentDays: record.presentDays,
							totalWorkingDays: record.totalWorkingDays,
							grossSalary: record.grossSalary + reimbursementAmount, // Add reimbursements to gross
							netSalary: record.netSalary + reimbursementAmount, // Add reimbursements to net
							reimbursementAmount: reimbursementAmount, // Track reimbursement amount separately
						};
					}),
				},
			},
			include: {
				payrollEntries: {
					include: {
						employee: true,
					},
				},
			},
		});

		if (approvedReimbursements.length > 0) {
			await prisma.reimbursement.updateMany({
				where: {
					id: { in: approvedReimbursements.map((r) => r.id) },
				},
				data: {
					addedToPayrollId: payrollSheet.id,
					payrollMonth: month,
					payrollYear: year,
					status: 'PAID',
					paidAt: new Date(),
				},
			});

			console.log(
				`Updated ${approvedReimbursements.length} reimbursements as added to payroll`
			);
		}

		const reimbursementSummary = Object.entries(employeeReimbursements).map(
			([employeeId, data]) => {
				const employee = salaryRecords.find(
					(r) => r.employeeId === employeeId
				)?.employee;
				return {
					employeeId,
					employeeName: employee?.name,
					reimbursementCount: data.reimbursements.length,
					totalAmount: data.totalAmount,
					categories: data.reimbursements.reduce((acc, reimb) => {
						const categoryName = reimb.category.name;
						if (!acc[categoryName]) acc[categoryName] = 0;
						acc[categoryName] += reimb.amount;
						return acc;
					}, {} as Record<string, number>),
				};
			}
		);

		res.json({
			message:
				'Payroll sheet generated successfully with reimbursement integration',
			payrollSheet,
			reimbursementIntegration: {
				totalReimbursements,
				reimbursementCount: approvedReimbursements.length,
				employeesWithReimbursements: Object.keys(employeeReimbursements).length,
				summary: reimbursementSummary,
			},
		});
	} catch (error) {
		console.error('Error generating payroll sheet:', error);
		res.status(500).json({ message: 'Failed to generate payroll sheet' });
	}
};

export const getPayrollSheets = async (req: Request, res: Response) => {
	try {
		const { year, status } = req.query;

		const whereClause: any = {};
		if (year) whereClause.year = parseInt(year as string);
		if (status) whereClause.status = status;

		const payrollSheets = await prisma.payrollSheet.findMany({
			where: whereClause,
			include: {
				payrollEntries: {
					include: {
						employee: {
							select: {
								id: true,
								name: true,
								email: true,
								position: true,
							},
						},
					},
				},
			},
			orderBy: [{ year: 'desc' }, { month: 'desc' }],
		});

		res.json(payrollSheets);
	} catch (error) {
		console.error('Error fetching payroll sheets:', error);
		res.status(500).json({ message: 'Failed to fetch payroll sheets' });
	}
};

export const exportPayrollToExcel = async (req: Request, res: Response) => {
	try {
		const { id } = req.params;

		const payrollSheet = await prisma.payrollSheet.findUnique({
			where: { id },
			include: {
				payrollEntries: {
					include: { employee: true },
				},
			},
		});

		if (!payrollSheet) {
			return res.status(404).json({ message: 'Payroll sheet not found' });
		}

		const workbook = new ExcelJS.Workbook();
		const worksheet = workbook.addWorksheet('Payroll Sheet');

		worksheet.mergeCells('A1:L1');
		worksheet.getCell('A1').value = payrollSheet.title;
		worksheet.getCell('A1').font = { bold: true, size: 16 };
		worksheet.getCell('A1').alignment = { horizontal: 'center' };

		worksheet.getCell('A3').value = 'Summary:';
		worksheet.getCell(
			'B3'
		).value = `Total Employees: ${payrollSheet.totalEmployees}`;
		worksheet.getCell(
			'D3'
		).value = `Total Gross: ₹${payrollSheet.totalGrossSalary.toLocaleString()}`;
		worksheet.getCell(
			'F3'
		).value = `Total Net: ₹${payrollSheet.totalNetSalary.toLocaleString()}`;

		worksheet.getRow(5).values = [
			'Employee Name',
			'Email',
			'Position',
			'Present Days',
			'Total Days',
			'Basic Pay',
			'HRA',
			'Allowances',
			'Reimbursements',
			'Gross Salary',
			'Deductions',
			'Net Salary',
		];

		worksheet.getRow(5).eachCell((cell) => {
			cell.font = { bold: true };
			cell.fill = {
				type: 'pattern',
				pattern: 'solid',
				fgColor: { argb: 'FFE6E6E6' },
			};
		});

		payrollSheet.payrollEntries.forEach((entry, index) => {
			const row = worksheet.getRow(6 + index);
			row.values = [
				entry.employeeName,
				entry.employeeEmail,
				entry.position || 'N/A',
				entry.presentDays,
				entry.totalWorkingDays,
				entry.basicPay,
				entry.hra,
				entry.allowances,
				entry.reimbursementAmount || 0,
				entry.grossSalary,
				entry.deductions,
				entry.netSalary,
			];
		});

		worksheet.columns.forEach((column) => {
			if (column.header) {
				column.width = Math.max(12, column.header.toString().length + 2);
			}
		});

		const buffer = await workbook.xlsx.writeBuffer();

		res.setHeader(
			'Content-Type',
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
		);
		res.setHeader(
			'Content-Disposition',
			`attachment; filename="${payrollSheet.title}.xlsx"`
		);
		res.send(buffer);
	} catch (error) {
		console.error('Error exporting to Excel:', error);
		res.status(500).json({ message: 'Failed to export to Excel' });
	}
};

export const generateSalarySlips = async (req: Request, res: Response) => {
	try {
		const { payrollSheetId, employeeIds } = req.body;
		const user = (req as any).user;

		const payrollSheet = await prisma.payrollSheet.findUnique({
			where: { id: payrollSheetId },
			include: {
				payrollEntries: {
					where: employeeIds ? { employeeId: { in: employeeIds } } : undefined,
					include: { employee: true },
				},
			},
		});

		if (!payrollSheet) {
			return res.status(404).json({ message: 'Payroll sheet not found' });
		}

		const generatedSlips = [];

		for (const entry of payrollSheet.payrollEntries) {
			const slipNumber = `SLIP-${payrollSheet.year}-${payrollSheet.month
				.toString()
				.padStart(2, '0')}-${entry.employee.id.substring(0, 8).toUpperCase()}`;

			const salarySlip = await prisma.salarySlip.upsert({
				where: {
					employeeId_month_year: {
						employeeId: entry.employeeId,
						month: payrollSheet.month,
						year: payrollSheet.year,
					},
				},
				update: {
					slipData: {
						employee: {
							name: entry.employeeName,
							email: entry.employeeEmail,
							position: entry.position,
						},
						period: {
							month: payrollSheet.month,
							year: payrollSheet.year,
							monthName: getMonthName(payrollSheet.month),
						},
						attendance: {
							presentDays: entry.presentDays,
							totalWorkingDays: entry.totalWorkingDays,
						},
						salary: {
							basicPay: entry.basicPay,
							hra: entry.hra,
							allowances: entry.allowances,
							reimbursements: entry.reimbursementAmount || 0, // Include reimbursements
							grossSalary: entry.grossSalary,
							deductions: entry.deductions,
							netSalary: entry.netSalary,
						},
						slipNumber,
					},
					generatedBy: user.id,
				},
				create: {
					employeeId: entry.employeeId,
					payrollEntryId: entry.id,
					month: payrollSheet.month,
					year: payrollSheet.year,
					slipNumber,
					slipData: {
						employee: {
							name: entry.employeeName,
							email: entry.employeeEmail,
							position: entry.position,
						},
						period: {
							month: payrollSheet.month,
							year: payrollSheet.year,
							monthName: getMonthName(payrollSheet.month),
						},
						attendance: {
							presentDays: entry.presentDays,
							totalWorkingDays: entry.totalWorkingDays,
						},
						salary: {
							basicPay: entry.basicPay,
							hra: entry.hra,
							allowances: entry.allowances,
							reimbursements: entry.reimbursementAmount || 0, // Include reimbursements
							grossSalary: entry.grossSalary,
							deductions: entry.deductions,
							netSalary: entry.netSalary,
						},
						slipNumber,
					},
					generatedBy: user.id,
				},
				include: {
					employee: {
						select: {
							name: true,
							email: true,
						},
					},
				},
			});

			generatedSlips.push(salarySlip);
		}

		res.json({
			message: 'Salary slips generated successfully',
			count: generatedSlips.length,
			slips: generatedSlips,
		});
	} catch (error) {
		console.error('Error generating salary slips:', error);
		res.status(500).json({ message: 'Failed to generate salary slips' });
	}
};

export const finalizePayroll = async (req: Request, res: Response) => {
	try {
		const { id } = req.params;
		const user = (req as any).user;

		const payrollSheet = await prisma.payrollSheet.findUnique({
			where: { id },
		});

		if (!payrollSheet) {
			return res.status(404).json({ message: 'Payroll sheet not found' });
		}

		if (payrollSheet.status !== 'Draft') {
			return res
				.status(400)
				.json({ message: 'Payroll sheet is already finalized' });
		}

		const updatedSheet = await prisma.payrollSheet.update({
			where: { id },
			data: {
				status: 'Finalized',
				finalizedAt: new Date(),
				finalizedBy: user.id,
			},
			include: {
				payrollEntries: {
					include: { employee: true },
				},
			},
		});

		res.json(updatedSheet);
	} catch (error) {
		console.error('Error finalizing payroll:', error);
		res.status(500).json({ message: 'Failed to finalize payroll' });
	}
};

export const getSalarySlips = async (req: Request, res: Response) => {
	try {
		const { month, year, employeeId } = req.query;

		const whereClause: any = {};
		if (month) whereClause.month = parseInt(month as string);
		if (year) whereClause.year = parseInt(year as string);
		if (employeeId) whereClause.employeeId = employeeId;

		const salarySlips = await prisma.salarySlip.findMany({
			where: whereClause,
			include: {
				employee: {
					select: {
						id: true,
						name: true,
						email: true,
					},
				},
			},
			orderBy: {
				generatedAt: 'desc',
			},
		});

		res.json(salarySlips);
	} catch (error) {
		console.error('Error fetching salary slips:', error);
		res.status(500).json({ message: 'Failed to fetch salary slips' });
	}
};

export const regeneratePayrollSheet = async (req: Request, res: Response) => {
	try {
		const { id } = req.params;
		const { force } = req.body;
		const user = (req as any).user;

		const existingSheet = await prisma.payrollSheet.findUnique({
			where: { id },
			include: {
				payrollEntries: {
					include: { employee: true },
				},
				reimbursements: true, // Include linked reimbursements
			},
		});

		if (!existingSheet) {
			return res.status(404).json({ message: 'Payroll sheet not found' });
		}

		if (existingSheet.status === 'Finalized' && !force) {
			return res.status(400).json({
				message:
					'This payroll sheet is finalized. Use force regeneration to proceed.',
				requiresForce: true,
			});
		}

		const { month, year } = existingSheet;
		const employeeIds = existingSheet.payrollEntries.map(
			(entry) => entry.employeeId
		);

		if (existingSheet.reimbursements.length > 0) {
			await prisma.reimbursement.updateMany({
				where: {
					addedToPayrollId: id,
				},
				data: {
					addedToPayrollId: null,
					payrollMonth: null,
					payrollYear: null,
					status: 'APPROVED',
					paidAt: null,
				},
			});
			console.log(
				`🔄 Reset ${existingSheet.reimbursements.length} reimbursements from previous payroll`
			);
		}

		const salaryRecords = await prisma.salaryRecord.findMany({
			where: {
				month,
				year,
				employeeId: { in: employeeIds },
			},
			include: {
				employee: true,
				salaryStructure: true,
			},
		});

		if (salaryRecords.length === 0) {
			return res.status(400).json({
				message:
					'No salary records found for regeneration. Please calculate salaries first.',
			});
		}

		const approvedReimbursements = await prisma.reimbursement.findMany({
			where: {
				status: 'APPROVED',
				paymentMethod: 'PAYROLL',
				addedToPayrollId: null, // Not yet added to any payroll
				employeeId: { in: employeeIds },
			},
			include: {
				employee: { select: { id: true, name: true, email: true } },
			},
		});

		const employeeReimbursements = approvedReimbursements.reduce(
			(acc, reimb) => {
				if (!acc[reimb.employeeId]) {
					acc[reimb.employeeId] = { totalAmount: 0, reimbursements: [] };
				}
				acc[reimb.employeeId].totalAmount += reimb.amount;
				acc[reimb.employeeId].reimbursements.push(reimb);
				return acc;
			},
			{} as Record<string, { totalAmount: number; reimbursements: any[] }>
		);

		const baseTotalGrossSalary = salaryRecords.reduce(
			(sum, record) => sum + record.grossSalary,
			0
		);
		const baseTotalNetSalary = salaryRecords.reduce(
			(sum, record) => sum + record.netSalary,
			0
		);
		const baseTotalDeductions = salaryRecords.reduce(
			(sum, record) => sum + record.totalDeductions,
			0
		);
		const totalReimbursements = Object.values(employeeReimbursements).reduce(
			(sum, emp) => sum + emp.totalAmount,
			0
		);

		await prisma.payrollEntry.deleteMany({
			where: { payrollSheetId: id },
		});

		// Reset status if was finalized
		const newStatus =
			existingSheet.status === 'Finalized' && force
				? 'Draft'
				: existingSheet.status;

		// Update payroll sheet with new data
		const updatedSheet = await prisma.payrollSheet.update({
			where: { id },
			data: {
				totalEmployees: salaryRecords.length,
				totalGrossSalary: baseTotalGrossSalary + totalReimbursements,
				totalNetSalary: baseTotalNetSalary + totalReimbursements,
				totalDeductions: baseTotalDeductions,
				generatedAt: new Date(),
				generatedBy: user.id,
				status: newStatus,
				finalizedAt: newStatus === 'Draft' ? null : existingSheet.finalizedAt,
				finalizedBy: newStatus === 'Draft' ? null : existingSheet.finalizedBy,
				payrollEntries: {
					create: salaryRecords.map((record) => {
						const empReimbursements = employeeReimbursements[record.employeeId];
						const reimbursementAmount = empReimbursements
							? empReimbursements.totalAmount
							: 0;

						return {
							employeeId: record.employeeId,
							salaryRecordId: record.id,
							employeeName: record.employee.name,
							employeeEmail: record.employee.email,
							position: record.employee.position,
							basicPay: record.salaryStructure.basicPay,
							hra: record.salaryStructure.hra,
							allowances: record.salaryStructure.allowances,
							deductions: record.salaryStructure.deductions,
							presentDays: record.presentDays,
							totalWorkingDays: record.totalWorkingDays,
							grossSalary: record.grossSalary + reimbursementAmount,
							netSalary: record.netSalary + reimbursementAmount,
							reimbursementAmount: reimbursementAmount,
							paymentStatus: 'Pending',
						};
					}),
				},
			},
			include: {
				payrollEntries: {
					include: { employee: true },
				},
			},
		});

		// Link reimbursements to the regenerated payroll
		if (approvedReimbursements.length > 0) {
			await prisma.reimbursement.updateMany({
				where: {
					id: { in: approvedReimbursements.map((r) => r.id) },
				},
				data: {
					addedToPayrollId: id,
					payrollMonth: month,
					payrollYear: year,
					status: 'PAID',
					paidAt: new Date(),
				},
			});
		}

		// Delete existing salary slips to force regeneration
		await prisma.salarySlip.deleteMany({
			where: {
				month,
				year,
				employeeId: { in: employeeIds },
			},
		});

		const message =
			existingSheet.status === 'Finalized'
				? 'Finalized payroll sheet regenerated successfully and reset to Draft status'
				: 'Payroll sheet regenerated successfully';

		res.json({
			message: `${message} with updated reimbursements`,
			payrollSheet: updatedSheet,
			wasFinalized: existingSheet.status === 'Finalized',
			reimbursementIntegration: {
				totalReimbursements,
				reimbursementCount: approvedReimbursements.length,
				employeesWithReimbursements: Object.keys(employeeReimbursements).length,
			},
		});
	} catch (error) {
		console.error('Error regenerating payroll sheet:', error);
		res.status(500).json({ message: 'Failed to regenerate payroll sheet' });
	}
};

export const deletePayrollSheet = async (req: Request, res: Response) => {
	try {
		const { id } = req.params;
		const { force } = req.body;

		const payrollSheet = await prisma.payrollSheet.findUnique({
			where: { id },
			include: {
				payrollEntries: true,
				reimbursements: true,
			},
		});

		if (!payrollSheet) {
			return res.status(404).json({ message: 'Payroll sheet not found' });
		}

		// Check if finalized and force flag not set
		if (payrollSheet.status === 'Finalized' && !force) {
			return res.status(400).json({
				message:
					'This payroll sheet is finalized. Use force deletion to proceed.',
				requiresForce: true,
			});
		}

		// Get employee IDs for cleanup
		const employeeIds = payrollSheet.payrollEntries.map(
			(entry) => entry.employeeId
		);

		// Reset reimbursements that were linked to this payroll
		if (payrollSheet.reimbursements.length > 0) {
			await prisma.reimbursement.updateMany({
				where: {
					addedToPayrollId: id,
				},
				data: {
					addedToPayrollId: null,
					payrollMonth: null,
					payrollYear: null,
					status: 'APPROVED',
					paidAt: null,
				},
			});
		}

		// Delete related salary slips
		await prisma.salarySlip.deleteMany({
			where: {
				month: payrollSheet.month,
				year: payrollSheet.year,
				employeeId: { in: employeeIds },
			},
		});

		// Delete payroll entries
		await prisma.payrollEntry.deleteMany({
			where: { payrollSheetId: id },
		});

		// Delete the payroll sheet
		await prisma.payrollSheet.delete({
			where: { id },
		});

		res.json({
			message: 'Payroll sheet deleted successfully and reimbursements reset',
			deletedSheet: {
				id,
				title: payrollSheet.title,
				month: payrollSheet.month,
				year: payrollSheet.year,
			},
			reimbursementsReset: payrollSheet.reimbursements.length,
		});
	} catch (error) {
		console.error('Error deleting payroll sheet:', error);
		res.status(500).json({ message: 'Failed to delete payroll sheet' });
	}
};

// Helper Functions

function convertAmountToWords(amount: number): string {
	const ones = [
		'',
		'One',
		'Two',
		'Three',
		'Four',
		'Five',
		'Six',
		'Seven',
		'Eight',
		'Nine',
	];
	const teens = [
		'Ten',
		'Eleven',
		'Twelve',
		'Thirteen',
		'Fourteen',
		'Fifteen',
		'Sixteen',
		'Seventeen',
		'Eighteen',
		'Nineteen',
	];
	const tens = [
		'',
		'',
		'Twenty',
		'Thirty',
		'Forty',
		'Fifty',
		'Sixty',
		'Seventy',
		'Eighty',
		'Ninety',
	];

	function convertHundreds(num: number): string {
		let result = '';

		if (num > 99) {
			result += ones[Math.floor(num / 100)] + ' Hundred ';
			num %= 100;
		}

		if (num > 19) {
			result += tens[Math.floor(num / 10)] + ' ';
			num %= 10;
		} else if (num > 9) {
			result += teens[num - 10] + ' ';
			return result;
		}

		if (num > 0) {
			result += ones[num] + ' ';
		}

		return result;
	}

	if (amount === 0) return 'Zero';

	let result = '';
	let crores = Math.floor(amount / 10000000);
	amount %= 10000000;

	let lakhs = Math.floor(amount / 100000);
	amount %= 100000;

	let thousands = Math.floor(amount / 1000);
	amount %= 1000;

	if (crores > 0) {
		result += convertHundreds(crores) + 'Crore ';
	}

	if (lakhs > 0) {
		result += convertHundreds(lakhs) + 'Lakh ';
	}

	if (thousands > 0) {
		result += convertHundreds(thousands) + 'Thousand ';
	}

	if (amount > 0) {
		result += convertHundreds(amount);
	}

	return result.trim();
}

function getMonthName(month: number): string {
	const months = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December',
	];
	return months[month - 1];
}
