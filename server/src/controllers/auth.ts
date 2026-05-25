import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../models/prisma';
import type { Employee } from '../models/employee';

export const register = async (req: Request, res: Response) => {
	const { name, email, password, role, position, phone } = req.body;
	console.log('req.body', req.body);

	try {
		const hashedPassword = await bcrypt.hash(password, 10);
		const employee = await prisma.employee.create({
			data: {
				name,
				email,
				password: hashedPassword,
				role: role || 'Employee',
				position: position,
				phone: phone || 'phone number',
			},
		});

		const token = jwt.sign(
			{ id: employee.id, email: employee.email, role: employee.role },
			process.env.JWT_SECRET!,
			{
				expiresIn: '1h',
			}
		);

		res.status(201).json({
			token,
			employee: {
				id: employee.id,
				name: employee.name,
				email: employee.email,
				role: employee.role,
			},
		});
	} catch (error: any) {
		res
			.status(500)
			.json({ message: 'Error registering user', error: error.message });
	}
};

export const login = async (req: Request, res: Response) => {
	const { email, password } = req.body;

	try {
		const employee = await prisma.employee.findUnique({ where: { email } });
		if (!employee) return res.status(404).json({ message: 'User not found' });

		const isMatch = await bcrypt.compare(password, employee.password);
		if (!isMatch)
			return res.status(401).json({ message: 'Invalid credentials' });

		const token = jwt.sign(
			{
				id: employee.id,
				email: employee.email,
				role: employee.role,
				teamIds: employee.teamIds,
			},
			process.env.JWT_SECRET!,
			{
				expiresIn: '5d',
			}
		);

		res.json({
			token,
			employee: {
				id: employee.id,
				name: employee.name,
				email: employee.email,
				role: employee.role,
				position: employee.position,
				teamIds: employee.teamIds,
			},
		});
	} catch (error: any) {
		res.status(500).json({ message: 'Error logging in', error: error.message });
	}
};

export const massRegister = async (req: Request, res: Response) => {
	const users: { email: string; role: string; password?: string }[] = req.body;

	if (!Array.isArray(users) || users.length === 0) {
		return res
			.status(400)
			.json({ message: 'A non-empty array of users is required' });
	}

	const results: { email: string; status: string; message?: string }[] = [];
	const defaultPasswords = {
		Admin: 'admin123',
		superAdmin: 'admin123',
		Employee: '123456',
	};

	try {
		for (const user of users) {
			const { email, role, password } = user;

			if (!email || !role) {
				results.push({
					email: email || 'unknown',
					status: 'failed',
					message: 'Email and role are required',
				});
				continue;
			}

			const normalizedRole = role === 'Admin' ? 'Admin' : role === 'superAdmin' ? 'superAdmin' : 'Employee';

			const name = email.split('@')[0] || email;

			const existingUser = await prisma.employee.findUnique({
				where: { email },
			});

			if (existingUser) {
				results.push({
					email,
					status: 'failed',
					message: 'Email already exists',
				});
				continue;
			}

			const userPassword = password || defaultPasswords[normalizedRole];
			const hashedPassword = await bcrypt.hash(userPassword, 10);
			await prisma.employee.create({
				data: {
					name,
					email,
					password: hashedPassword,
					role: normalizedRole,
				},
			});

			results.push({ email, status: 'success' });
		}

		return res
			.status(201)
			.json({ message: 'Mass registration completed', results });
	} catch (error: any) {
		return res.status(500).json({
			message: 'Error during mass registration',
			error: error.message,
		});
	}
};
