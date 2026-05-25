// prisma/seed-reimbursement.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedReimbursementCategories() {
	const categories = [
		{
			name: 'Travel',
			description: 'Transportation and travel expenses',
			maxAmount: 50000,
			requiresReceipt: true,
		},
		{
			name: 'Meals',
			description: 'Business meals and food expenses',
			maxAmount: 5000,
			requiresReceipt: true,
		},
		{
			name: 'Office Supplies',
			description: 'Stationery and office materials',
			maxAmount: 10000,
			requiresReceipt: true,
		},
		{
			name: 'Training',
			description: 'Professional development courses',
			maxAmount: 25000,
			requiresReceipt: true,
		},
		{
			name: 'Medical',
			description: 'Medical and health expenses',
			maxAmount: 15000,
			requiresReceipt: true,
		},
		{
			name: 'Communication',
			description: 'Phone and internet expenses',
			maxAmount: 3000,
			requiresReceipt: false,
		},
	];

	// for (const category of categories) {
	//   await prisma.reimbursementCategory.upsert({
	//     where: { name: category.name },
	//     update: {},
	//     create: category
	//   });
	// }

	console.log('Reimbursement categories seeded successfully');
	await prisma.$disconnect();
}

seedReimbursementCategories().catch(console.error);
