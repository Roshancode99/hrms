import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { upload } from '../middleware/multer';
import path from 'path';
import fs from 'fs';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
      };
    }
  }
}

const router = express.Router();
const prisma = new PrismaClient();

router.get('/settings', authenticate, async (req, res) => {
  try {
    const settings = await prisma.tradingSettings.findMany({
			orderBy: [{ type: 'asc' }, { value: 'asc' }],
    });

    const groupedSettings = {
			brokers: settings
				.filter((s: any) => s.type === 'BROKER')
				.map((s: any) => ({
					id: s.id,
        value: s.value, 
					margin: s.margin,
					interest: s.interest,
					costPerCr: s.costPerCr,
					rackCharge: s.rackCharge,
					lineCharge: s.lineCharge,
					serverCost: s.serverCost,
					cardCost: s.cardCost,
					otherCost: s.otherCost,
					comment: s.comment,
				})),
			serverNumbers: settings
				.filter((s: any) => s.type === 'SERVER_NUMBER')
				.map((s: any) => ({
        value: s.value, 
					margin: s.margin,
      })),
			userIds: settings
				.filter((s: any) => s.type === 'USER_ID')
				.map((s: any) => s.value),
			strategies: settings
				.filter((s: any) => s.type === 'STRATEGY')
				.map((s: any) => s.value),
			strategyTypes: settings
				.filter((s: any) => s.type === 'STRATEGY_TYPE')
				.map((s: any) => s.value),
			instruments: settings
				.filter((s: any) => s.type === 'INSTRUMENT')
				.map((s: any) => s.value),
			tags: settings
				.filter((s: any) => s.type === 'TAG')
				.map((s: any) => ({
        value: s.value, 
					color: s.color || '#3B82F6',
      })),
    };

    res.json(groupedSettings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ message: 'Failed to fetch settings' });
  }
});

router.get('/settings/all', authenticate, async (req, res) => {
  try {
    const settings = await prisma.tradingSettings.findMany({
			orderBy: [{ type: 'asc' }, { value: 'asc' }],
    });

    res.json(settings);
  } catch (error) {
    console.error('Error fetching all settings:', error);
    res.status(500).json({ message: 'Failed to fetch all settings' });
  }
});

router.post('/settings', authenticate, async (req, res) => {
  try {
		const { 
			type, 
			value, 
			margin, 
			color,
			interest,
			costPerCr,
			rackCharge,
			lineCharge,
			serverCost,
			cardCost,
			otherCost,
			comment
		} = req.body;

    if (!type || !value) {
      return res.status(400).json({ message: 'Type and value are required' });
    }

		const validTypes = [
			'SERVER_NUMBER',
			'USER_ID',
			'STRATEGY',
			'STRATEGY_TYPE',
			'INSTRUMENT',
			'BROKER',
			'TAG',
		];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ message: 'Invalid setting type' });
    }

		if (
			(type === 'BROKER' || type === 'SERVER_NUMBER') &&
			(!margin || margin <= 0)
		) {
			return res
				.status(400)
				.json({ message: 'Margin is required and must be greater than 0' });
    }

    const setting = await prisma.tradingSettings.create({
      data: {
        type: type as any,
        value: value.trim(),
				margin:
					type === 'BROKER' || type === 'SERVER_NUMBER'
						? parseFloat(margin)
						: null,
				color: type === 'TAG' ? color || '#3B82F6' : null,
				// Broker-specific fields
				interest: type === 'BROKER' && interest ? parseFloat(interest) : null,
				costPerCr: type === 'BROKER' && costPerCr ? parseFloat(costPerCr) : null,
				rackCharge: type === 'BROKER' && rackCharge ? parseFloat(rackCharge) : null,
				lineCharge: type === 'BROKER' && lineCharge ? parseFloat(lineCharge) : null,
				serverCost: type === 'BROKER' && serverCost ? parseFloat(serverCost) : null,
				cardCost: type === 'BROKER' && cardCost ? parseFloat(cardCost) : null,
				otherCost: type === 'BROKER' && otherCost ? parseFloat(otherCost) : null,
				comment: type === 'BROKER' && comment ? comment.trim() : null,
      },
    });

		// Log broker ADD change
		if (type === 'BROKER') {
			try {
				const brokerData = {
					value: setting.value,
					margin: setting.margin,
					interest: setting.interest,
					costPerCr: setting.costPerCr,
					rackCharge: setting.rackCharge,
					lineCharge: setting.lineCharge,
					serverCost: setting.serverCost,
					cardCost: setting.cardCost,
					otherCost: setting.otherCost,
					comment: setting.comment,
				};

				await prisma.brokerChangeHistory.create({
					data: {
						brokerId: setting.id,
						brokerName: setting.value,
						changeType: 'ADD',
						newData: brokerData,
						changedBy: req.user?.email || req.user?.id || 'unknown',
						settingId: setting.id,
					},
				});
				console.log(`✅ Broker ADD logged: ${setting.value}`);
			} catch (historyError) {
				console.error('Error logging broker ADD history:', historyError);
			}
		}

    res.status(201).json(setting);
  } catch (error: any) {
    console.error('Error creating setting:', error);
    if (error.code === 'P2002') {
			return res
				.status(409)
				.json({ message: 'Setting value already exists for this type' });
    }
    res.status(500).json({ message: 'Failed to create setting' });
  }
});

router.put('/settings/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
		const { 
			value, 
			margin, 
			color,
			interest,
			costPerCr,
			rackCharge,
			lineCharge,
			serverCost,
			cardCost,
			otherCost,
			comment
		} = req.body;

    if (!value) {
      return res.status(400).json({ message: 'Value is required' });
    }

    const currentSetting = await prisma.tradingSettings.findUnique({
      where: { id },
    });

    if (!currentSetting) {
      return res.status(404).json({ message: 'Setting not found' });
    }

		if (
			(currentSetting.type === 'BROKER' ||
				currentSetting.type === 'SERVER_NUMBER') &&
			(!margin || margin <= 0)
		) {
			return res
				.status(400)
				.json({ message: 'Margin is required and must be greater than 0' });
    }

    const updateData: any = { value: value.trim() };
		if (
			currentSetting.type === 'BROKER' ||
			currentSetting.type === 'SERVER_NUMBER'
		) {
      updateData.margin = parseFloat(margin);
    }
    if (currentSetting.type === 'TAG' && color) {
      updateData.color = color;
    }
		// Update broker-specific fields
		if (currentSetting.type === 'BROKER') {
			updateData.interest = interest ? parseFloat(interest) : null;
			updateData.costPerCr = costPerCr ? parseFloat(costPerCr) : null;
			updateData.rackCharge = rackCharge ? parseFloat(rackCharge) : null;
			updateData.lineCharge = lineCharge ? parseFloat(lineCharge) : null;
			updateData.serverCost = serverCost ? parseFloat(serverCost) : null;
			updateData.cardCost = cardCost ? parseFloat(cardCost) : null;
			updateData.otherCost = otherCost ? parseFloat(otherCost) : null;
			updateData.comment = comment ? comment.trim() : null;
    }

    const setting = await prisma.tradingSettings.update({
      where: { id },
      data: updateData,
    });

		// Log broker EDIT change
		if (currentSetting.type === 'BROKER') {
			try {
				const oldData = {
					value: currentSetting.value,
					margin: currentSetting.margin,
					interest: currentSetting.interest,
					costPerCr: currentSetting.costPerCr,
					rackCharge: currentSetting.rackCharge,
					lineCharge: currentSetting.lineCharge,
					serverCost: currentSetting.serverCost,
					cardCost: currentSetting.cardCost,
					otherCost: currentSetting.otherCost,
					comment: currentSetting.comment,
				};

				const newData = {
					value: setting.value,
					margin: setting.margin,
					interest: setting.interest,
					costPerCr: setting.costPerCr,
					rackCharge: setting.rackCharge,
					lineCharge: setting.lineCharge,
					serverCost: setting.serverCost,
					cardCost: setting.cardCost,
					otherCost: setting.otherCost,
					comment: setting.comment,
				};

				// Find which fields changed
				const changedFields: string[] = [];
				const fieldsToCheck = [
					'value',
					'margin',
					'interest',
					'costPerCr',
					'rackCharge',
					'lineCharge',
					'serverCost',
					'cardCost',
					'otherCost',
					'comment',
				];

				fieldsToCheck.forEach((field) => {
					const oldVal = oldData[field as keyof typeof oldData];
					const newVal = newData[field as keyof typeof newData];
					if (oldVal !== newVal) {
						changedFields.push(field);
					}
				});

				if (changedFields.length > 0) {
					await prisma.brokerChangeHistory.create({
						data: {
							brokerId: setting.id,
							brokerName: setting.value,
							changeType: 'EDIT',
							oldData: oldData,
							newData: newData,
							changedFields: changedFields,
							changedBy: req.user?.email || req.user?.id || 'unknown',
							settingId: setting.id,
						},
					});
					console.log(
						`✅ Broker EDIT logged: ${setting.value} (Changed: ${changedFields.join(', ')})`
					);
				}
			} catch (historyError) {
				console.error('Error logging broker EDIT history:', historyError);
			}
		}

		if (
			(currentSetting.type === 'BROKER' ||
				currentSetting.type === 'SERVER_NUMBER') &&
			margin &&
			currentSetting.margin !== parseFloat(margin)
		) {
      try {
        await prisma.marginAllocationHistory.create({
          data: {
            serverName: value.trim(),
            oldMargin: currentSetting.margin || 0,
            newMargin: parseFloat(margin),
            changedBy: req.user?.email || 'unknown',
						settingId: setting.id,
					},
        });
				console.log(
					`📊 Margin allocation history recorded: ${currentSetting.value} (${
						currentSetting.margin || 0
					} → ${margin})`
				);
      } catch (historyError) {
        console.error('Error recording margin history:', historyError);
      }
    }
    console.log(`=== SETTINGS PROPAGATION DEBUG ===`);
    console.log(`Setting ID: ${id}`);
    console.log(`Setting Type: ${currentSetting.type}`);
    console.log(`Old Value: "${currentSetting.value}"`);
    console.log(`New Value: "${value}"`);
    console.log(`Updated Setting ID: ${setting.id}`);
    
    const updateFieldMap = {
			SERVER_NUMBER: { nameField: 'serverNo', idField: 'serverNoId' },
			USER_ID: { nameField: 'userId', idField: 'userIdId' },
			STRATEGY: { nameField: 'strategy', idField: 'strategyId' },
			STRATEGY_TYPE: { nameField: 'strategyType', idField: 'strategyTypeId' },
			INSTRUMENT: { nameField: 'instrument', idField: 'instrumentId' },
			BROKER: { nameField: 'broker', idField: 'brokerId' },
			TAG: { nameField: 'tag', idField: 'tagId' },
    };

		const fieldMapping =
			updateFieldMap[currentSetting.type as keyof typeof updateFieldMap];
    
    if (fieldMapping) {
			console.log(
				`Field Mapping: ${fieldMapping.nameField} -> ${fieldMapping.idField}`
			);
      
      const entriesWithOldName = await prisma.dataEntry.count({
        where: {
					[fieldMapping.nameField]: currentSetting.value,
				},
      });
			console.log(
				`Found ${entriesWithOldName} entries with old name: "${currentSetting.value}"`
			);
      
       const nameUpdateResult = await prisma.dataEntry.updateMany({
         where: {
					[fieldMapping.nameField]: currentSetting.value,
         },
         data: {
           [fieldMapping.nameField]: value.trim(),
					[fieldMapping.idField]: setting.id,
				},
       });
       
       const entriesWithOldId = await prisma.dataEntry.count({
         where: {
					[fieldMapping.idField]: currentSetting.id,
				},
       });
			console.log(
				`Found ${entriesWithOldId} entries with old ID: "${currentSetting.id}"`
			);
       
       const idUpdateResult = await prisma.dataEntry.updateMany({
         where: {
					[fieldMapping.idField]: currentSetting.id,
         },
         data: {
					[fieldMapping.idField]: setting.id,
				},
       });
      
			console.log(
				`Updated ${nameUpdateResult.count} data entries by name for ${currentSetting.type}`
			);
			console.log(
				`Updated ${idUpdateResult.count} data entries by ID for ${currentSetting.type}`
			);
      console.log(`=== END PROPAGATION DEBUG ===`);
    } else {
      console.log(`❌ No field mapping found for ${currentSetting.type}`);
    }

    res.json(setting);
  } catch (error: any) {
    console.error('Error updating setting:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Setting not found' });
    }
    if (error.code === 'P2002') {
			return res
				.status(409)
				.json({ message: 'Setting value already exists for this type' });
    }
    res.status(500).json({ message: 'Failed to update setting' });
  }
});

// Get broker change history
router.get('/settings/broker-history', authenticate, async (req, res) => {
  try {
    const { limit = '100' } = req.query;
    
    const history = await prisma.brokerChangeHistory.findMany({
      orderBy: { changedAt: 'desc' },
      take: parseInt(limit as string),
    });

    res.json(history);
  } catch (error) {
    console.error('Error fetching broker history:', error);
    res.status(500).json({ message: 'Failed to fetch broker history' });
  }
});

router.delete('/settings/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    
    const currentSetting = await prisma.tradingSettings.findUnique({
      where: { id },
    });

    if (!currentSetting) {
      return res.status(404).json({ message: 'Setting not found' });
    }
    const fieldMap = {
			SERVER_NUMBER: 'serverNo',
			USER_ID: 'userId',
			STRATEGY: 'strategy',
			STRATEGY_TYPE: 'strategyType',
			INSTRUMENT: 'instrument',
			BROKER: 'broker',
			TAG: 'tag',
    };
    
    const fieldToCheck = fieldMap[currentSetting.type as keyof typeof fieldMap];
    let associatedEntriesCount = 0;

    if (fieldToCheck) {
      const associatedEntries = await prisma.dataEntry.count({
        where: {
					[fieldToCheck]: currentSetting.value,
				},
      });

      associatedEntriesCount = associatedEntries;
      
      if (associatedEntries > 0) {
				console.log(
					`Deleting setting "${currentSetting.value}" with ${associatedEntries} associated entries. Entries will preserve historical names.`
				);
      }
    }

		// Log broker DELETE change before deleting
		if (currentSetting.type === 'BROKER') {
			try {
				const oldData = {
					value: currentSetting.value,
					margin: currentSetting.margin,
					interest: currentSetting.interest,
					costPerCr: currentSetting.costPerCr,
					rackCharge: currentSetting.rackCharge,
					lineCharge: currentSetting.lineCharge,
					serverCost: currentSetting.serverCost,
					cardCost: currentSetting.cardCost,
					otherCost: currentSetting.otherCost,
					comment: currentSetting.comment,
				};

				await prisma.brokerChangeHistory.create({
					data: {
						brokerId: currentSetting.id,
						brokerName: currentSetting.value,
						changeType: 'DELETE',
						oldData: oldData,
						changedBy: req.user?.email || req.user?.id || 'unknown',
						settingId: currentSetting.id,
					},
				});
				console.log(`✅ Broker DELETE logged: ${currentSetting.value}`);
			} catch (historyError) {
				console.error('Error logging broker DELETE history:', historyError);
			}
		}
    
    await prisma.tradingSettings.delete({
      where: { id },
    });

    res.json({ 
      message: 'Setting deleted successfully',
      preservedEntries: associatedEntriesCount,
			note:
				associatedEntriesCount > 0
					? `${associatedEntriesCount} trading entries preserved with historical names`
					: 'No associated entries found',
    });
  } catch (error: any) {
    console.error('Error deleting setting:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Setting not found' });
    }
    res.status(500).json({ message: 'Failed to delete setting' });
  }
});

router.get('/data-entries', authenticate, async (req, res) => {
  try {
    const { page = '1', limit = '10', startDate, endDate } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const [entries, total] = await Promise.all([
      prisma.dataEntry.findMany({
        where,
        orderBy: { date: 'desc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.dataEntry.count({ where }),
    ]);

    res.json({
      entries,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('Error fetching data entries:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace',
      code: (error as any)?.code,
			meta: (error as any)?.meta,
    });
		res
			.status(500)
			.json({
				message: 'Failed to fetch data entries',
				error: error instanceof Error ? error.message : 'Unknown error',
			});
  }
});

router.post(
	'/data-entries',
	authenticate,
	upload.fields([
  { name: 'screenshot', maxCount: 1 },
		{ name: 'csvFile', maxCount: 1 },
	]),
	async (req, res) => {
  try {
    console.log('📥 Received POST /data-entries request');
    console.log('📦 req.body keys:', Object.keys(req.body));
    console.log('📦 broker in req.body:', req.body.broker, 'type:', typeof req.body.broker);
    console.log('📦 market in req.body:', req.body.market, 'type:', typeof req.body.market);
    
    const {
      serverNo,
      userId,
      strategy,
      strategyType,
      broker,
      market,
      marginAllocated,
      instrument,
      tag,
      date,
      high,
      low,
      dte,
      turnover,
      grossPnl,
      cost,
      netPnl,
      backtestPnl,
      comments,
    } = req.body;
    
    console.log('📋 Extracted broker:', broker, 'market:', market);

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const screenshot = files?.screenshot?.[0]?.filename;
    const csvFile = files?.csvFile?.[0]?.filename;
    
    // Validate required fields
    if (!serverNo || (typeof serverNo === 'string' && serverNo.trim() === '')) {
      return res.status(400).json({ message: 'serverNo is required' });
    }
    if (!userId || (typeof userId === 'string' && userId.trim() === '')) {
      return res.status(400).json({ message: 'userId is required' });
    }
    if (!strategy || (typeof strategy === 'string' && strategy.trim() === '')) {
      return res.status(400).json({ message: 'strategy is required' });
    }
    if (!strategyType || (typeof strategyType === 'string' && strategyType.trim() === '')) {
      return res.status(400).json({ message: 'strategyType is required' });
    }
    // Validate broker - must be a non-empty string
    if (broker === undefined || broker === null || broker === '') {
      console.error('❌ Broker validation failed. broker value:', broker, 'type:', typeof broker);
      return res.status(400).json({ message: 'broker is required' });
    }
    if (typeof broker !== 'string' || broker.trim() === '') {
      console.error('❌ Broker validation failed - not a valid string. broker value:', broker, 'type:', typeof broker);
      return res.status(400).json({ message: 'broker must be a non-empty string' });
    }
    
    // Validate market - must be a non-empty string
    if (market === undefined || market === null || market === '') {
      console.error('❌ Market validation failed. market value:', market, 'type:', typeof market);
      return res.status(400).json({ message: 'market is required' });
    }
    if (typeof market !== 'string' || market.trim() === '') {
      console.error('❌ Market validation failed - not a valid string. market value:', market, 'type:', typeof market);
      return res.status(400).json({ message: 'market must be a non-empty string' });
    }
    if (!marginAllocated || marginAllocated === '' || isNaN(parseFloat(marginAllocated))) {
      return res.status(400).json({ message: 'marginAllocated is required' });
    }
    if (!instrument || (typeof instrument === 'string' && instrument.trim() === '')) {
      return res.status(400).json({ message: 'instrument is required' });
    }
    if (!date || (typeof date === 'string' && date.trim() === '')) {
      return res.status(400).json({ message: 'date is required' });
    }
    if (!grossPnl || grossPnl === '' || isNaN(parseFloat(grossPnl))) {
      return res.status(400).json({ message: 'grossPnl is required' });
      }
    if (!cost || cost === '' || isNaN(parseFloat(cost))) {
      return res.status(400).json({ message: 'cost is required' });
    }

			const [
				serverSetting,
				userSetting,
				strategySetting,
				strategyTypeSetting,
        brokerSetting,
				instrumentSetting,
				tagSetting,
			] = await Promise.all([
				prisma.tradingSettings.findFirst({
					where: { type: 'SERVER_NUMBER', value: serverNo },
				}),
				prisma.tradingSettings.findFirst({
					where: { type: 'USER_ID', value: userId },
				}),
				prisma.tradingSettings.findFirst({
					where: { type: 'STRATEGY', value: strategy },
				}),
				prisma.tradingSettings.findFirst({
					where: { type: 'STRATEGY_TYPE', value: strategyType },
				}),
        prisma.tradingSettings.findFirst({
          where: { type: 'BROKER', value: broker },
        }),
				prisma.tradingSettings.findFirst({
					where: { type: 'INSTRUMENT', value: instrument },
				}),
				tag
					? prisma.tradingSettings.findFirst({
							where: { type: 'TAG', value: tag },
					  })
					: null,
    ]);

    // Log broker and market values for debugging
    console.log('📝 Creating entry with broker:', broker, 'market:', market);
    console.log('📝 Broker type:', typeof broker, 'Market type:', typeof market);
    console.log('📝 Broker setting found:', brokerSetting ? brokerSetting.value : 'null');
    
    // At this point, validation has passed, so broker and market are guaranteed to be non-empty strings
    // Trim them safely
    const brokerValue = typeof broker === 'string' ? broker.trim() : broker;
    const marketValue = typeof market === 'string' ? market.trim() : market;
    
    console.log('📝 Processed broker:', brokerValue, 'market:', marketValue);
    
    // Double-check that we have valid values (should never be null/undefined at this point)
    if (!brokerValue || !marketValue) {
      console.error('❌ CRITICAL: broker or market is null/undefined after validation! broker:', brokerValue, 'market:', marketValue);
      return res.status(500).json({ message: 'Internal error: broker or market is missing' });
    }

    const entry = await prisma.dataEntry.create({
      data: {
        serverNoId: serverSetting?.id || null,
        userIdId: userSetting?.id || null,
        strategyId: strategySetting?.id || null,
        strategyTypeId: strategyTypeSetting?.id || null,
        brokerId: brokerSetting?.id || null,
        instrumentId: instrumentSetting?.id || null,
        tagId: tagSetting?.id || null,
        
        serverNo: serverNo.trim(),
        userId: userId.trim(),
        strategy: strategy.trim(),
        strategyType: strategyType.trim(),
        broker: brokerValue,
        market: marketValue,
        instrument: instrument.trim(),
        tag: tag ? tag.trim() : null,
        marginAllocated: parseFloat(marginAllocated),
        date: new Date(date),
        high: high ? parseFloat(high) : null,
        low: low ? parseFloat(low) : null,
        dte: dte ? parseInt(dte) : null,
        turnover: turnover ? parseFloat(turnover) : null,
        grossPnl: parseFloat(grossPnl),
        cost: parseFloat(cost),
        netPnl: parseFloat(netPnl),
        backtestPnl: backtestPnl ? parseFloat(backtestPnl) : null,
        comments: comments ? comments.trim() : null,
        screenshot: screenshot || null,
        csvFile: csvFile || null,
      },
    });
    
    console.log('✅ Created entry with broker:', entry.broker, 'market:', entry.market);

    res.status(201).json(entry);
  } catch (error) {
    console.error('Error creating data entry:', error);
    res.status(500).json({ message: 'Failed to create data entry' });
  }
	}
);

router.get('/data-entries/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const entry = await prisma.dataEntry.findUnique({
      where: { id },
    });

    if (!entry) {
      return res.status(404).json({ message: 'Data entry not found' });
    }

    res.json(entry);
  } catch (error) {
    console.error('Error fetching data entry:', error);
    res.status(500).json({ message: 'Failed to fetch data entry' });
  }
});

router.put(
	'/data-entries/:id',
	authenticate,
	upload.fields([
  { name: 'screenshot', maxCount: 1 },
		{ name: 'csvFile', maxCount: 1 },
	]),
	async (req, res) => {
  try {
    const { id } = req.params;
    const {
      serverNo,
      userId,
      strategy,
      strategyType,
      broker,
      market,
      marginAllocated,
      instrument,
      tag,
      date,
      high,
      low,
      dte,
      turnover,
      grossPnl,
      cost,
      netPnl,
      backtestPnl,
      comments,
    } = req.body;

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const screenshot = files?.screenshot?.[0]?.filename;
    const csvFile = files?.csvFile?.[0]?.filename;
    const updateData: any = {};
    
    if (serverNo) {
				const serverSetting = await prisma.tradingSettings.findFirst({
					where: { type: 'SERVER_NUMBER', value: serverNo },
				});
      updateData.serverNoId = serverSetting?.id;
      updateData.serverNo = serverNo;
    }
    if (userId) {
				const userSetting = await prisma.tradingSettings.findFirst({
					where: { type: 'USER_ID', value: userId },
				});
      updateData.userIdId = userSetting?.id;
      updateData.userId = userId;
    }
    if (strategy) {
				const strategySetting = await prisma.tradingSettings.findFirst({
					where: { type: 'STRATEGY', value: strategy },
				});
      updateData.strategyId = strategySetting?.id;
      updateData.strategy = strategy;
    }
    if (strategyType) {
				const strategyTypeSetting = await prisma.tradingSettings.findFirst({
					where: { type: 'STRATEGY_TYPE', value: strategyType },
				});
      updateData.strategyTypeId = strategyTypeSetting?.id;
      updateData.strategyType = strategyType;
    }
    if (broker !== undefined && broker !== null) {
				const brokerSetting = await prisma.tradingSettings.findFirst({
					where: { type: 'BROKER', value: broker.trim() },
				});
      updateData.brokerId = brokerSetting?.id || null;
      updateData.broker = broker.trim();
    }
    if (instrument) {
				const instrumentSetting = await prisma.tradingSettings.findFirst({
					where: { type: 'INSTRUMENT', value: instrument },
				});
      updateData.instrumentId = instrumentSetting?.id;
      updateData.instrument = instrument;
    }
    if (tag !== undefined) {
      if (tag) {
					const tagSetting = await prisma.tradingSettings.findFirst({
						where: { type: 'TAG', value: tag },
					});
        updateData.tagId = tagSetting?.id;
        updateData.tag = tag;
      } else {
        updateData.tagId = null;
        updateData.tag = null;
      }
    }
    
			if (marginAllocated)
				updateData.marginAllocated = parseFloat(marginAllocated);
    if (date) updateData.date = new Date(date);
    if (market !== undefined && market !== null) {
      updateData.market = market.trim();
    }
    if (high !== undefined) updateData.high = high ? parseFloat(high) : null;
    if (low !== undefined) updateData.low = low ? parseFloat(low) : null;
    if (dte !== undefined) updateData.dte = dte ? parseInt(dte) : null;
			if (turnover !== undefined)
				updateData.turnover = turnover ? parseFloat(turnover) : null;
    if (grossPnl) updateData.grossPnl = parseFloat(grossPnl);
    if (cost) updateData.cost = parseFloat(cost);
    if (netPnl) updateData.netPnl = parseFloat(netPnl);
			if (backtestPnl !== undefined)
				updateData.backtestPnl = backtestPnl ? parseFloat(backtestPnl) : null;
    if (comments !== undefined) updateData.comments = comments || null;
    if (screenshot) updateData.screenshot = screenshot;
    if (csvFile) updateData.csvFile = csvFile;

    const entry = await prisma.dataEntry.update({
      where: { id },
      data: updateData,
    });

    res.json(entry);
  } catch (error: any) {
    console.error('Error updating data entry:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Data entry not found' });
    }
    res.status(500).json({ message: 'Failed to update data entry' });
  }
	}
);

router.delete('/data-entries/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.dataEntry.delete({
      where: { id },
    });

    res.json({ message: 'Data entry deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting data entry:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Data entry not found' });
    }
    res.status(500).json({ message: 'Failed to delete data entry' });
  }
});

router.get('/margin-history', authenticate, async (req, res) => {
	try {
		const history = await prisma.marginAllocationHistory.findMany({
			orderBy: { changedAt: 'desc' },
			include: {
				setting: true,
			},
		});

		res.json(history);
	} catch (error) {
		console.error('Error fetching margin history:', error);
		res.status(500).json({ message: 'Failed to fetch margin history' });
	}
});

router.get('/analytics/pnl-summary', authenticate, async (req, res) => {
  try {
    const { 
      startDate, 
      endDate, 
      groupBy = 'day',
      userIds,
      strategies,
      strategyTypes,
      instruments,
      serverNumbers,
			tags,
    } = req.query;

    const where: any = {};
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }
    if (userIds) {
      const userIdArray = Array.isArray(userIds) ? userIds : [userIds];
      where.userId = { in: userIdArray };
    }

    if (strategies) {
			const strategyArray = Array.isArray(strategies)
				? strategies
				: [strategies];
      where.strategy = { in: strategyArray };
    }

    if (strategyTypes) {
			const strategyTypeArray = Array.isArray(strategyTypes)
				? strategyTypes
				: [strategyTypes];
      where.strategyType = { in: strategyTypeArray };
    }

    if (instruments) {
			const instrumentArray = Array.isArray(instruments)
				? instruments
				: [instruments];
      where.instrument = { in: instrumentArray };
    }

    if (serverNumbers) {
			const serverArray = Array.isArray(serverNumbers)
				? serverNumbers
				: [serverNumbers];
      where.serverNo = { in: serverArray };
    }

    if (tags) {
      const tagArray = Array.isArray(tags) ? tags : [tags];
      where.tag = { in: tagArray };
    }

    console.log('Analytics filters applied:', JSON.stringify(where, null, 2));

    const entries = await prisma.dataEntry.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    const summary = entries.reduce(
      (acc: any, entry: any) => {
        acc.totalGrossPnl += entry.grossPnl;
        acc.totalCost += entry.cost;
        acc.totalNetPnl += entry.netPnl;
        acc.totalTrades += 1;
        acc.profitableTrades += entry.netPnl > 0 ? 1 : 0;
        return acc;
      },
      {
        totalGrossPnl: 0,
        totalCost: 0,
        totalNetPnl: 0,
        totalTrades: 0,
        profitableTrades: 0,
      }
    );

    // Calculate tag performance
    const tagPerformanceMap = new Map();
    
    entries.forEach((entry: any) => {
      if (entry.tag) {
        if (!tagPerformanceMap.has(entry.tag)) {
          tagPerformanceMap.set(entry.tag, {
            tag: entry.tag,
            trades: 0,
            netPnl: 0,
            grossPnl: 0,
            cost: 0,
            profitableTrades: 0,
          });
        }
        
        const tagData = tagPerformanceMap.get(entry.tag);
        tagData.trades += 1;
        tagData.netPnl += entry.netPnl;
        tagData.grossPnl += entry.grossPnl;
        tagData.cost += entry.cost;
        if (entry.netPnl > 0) {
          tagData.profitableTrades += 1;
        }
      }
    });

    // Get tag colors from settings
    const tagSettings = await prisma.tradingSettings.findMany({
      where: { type: 'TAG' },
    });

		const tagPerformance = Array.from(tagPerformanceMap.values()).map(
			(tagData) => {
				const tagSetting = tagSettings.find(
					(setting) => setting.value === tagData.tag
				);
      return {
        ...tagData,
        color: tagSetting?.color || '#3B82F6',
					winRate:
						tagData.trades > 0
							? (tagData.profitableTrades / tagData.trades) * 100
							: 0,
      };
			}
		);

    res.json({
      ...summary,
			winRate:
				summary.totalTrades > 0
					? (summary.profitableTrades / summary.totalTrades) * 100
					: 0,
			averageProfit:
				summary.totalTrades > 0 ? summary.totalNetPnl / summary.totalTrades : 0,
      tagPerformance: tagPerformance.sort((a, b) => b.netPnl - a.netPnl), // Sort by net PnL descending
    });
  } catch (error) {
    console.error('Error fetching PnL summary:', error);
    res.status(500).json({ message: 'Failed to fetch PnL summary' });
  }
});

// Test route to verify trading routes are working
router.get('/test', (req, res) => {
  res.json({ message: 'Trading routes are working!' });
});

// Route to serve uploaded files
router.get('/uploads/:filename', (req, res) => {
  const filename = req.params.filename;
  // Absolute path to server/uploads (where multer actually saves files)
  const filePath = path.resolve(__dirname, '../../uploads', filename);
  
  console.log('=== FILE SERVING DEBUG ===');
  console.log('Requested filename:', filename);
  console.log('Attempting to serve file:', filePath);
	console.log(
		'Resolved uploads path:',
		path.resolve(__dirname, '../../uploads')
	);
  console.log('File exists:', fs.existsSync(filePath));
  
  // Check if file exists
  if (!fs.existsSync(filePath)) {
    console.error('File does not exist:', filePath);
    return res.status(404).json({ 
      message: 'File not found',
      requestedFile: filename,
      attemptedPath: filePath,
			workingDirectory: process.cwd(),
    });
  }
  
  res.sendFile(filePath, (err) => {
    if (err) {
      console.error('Error serving file:', err);
      console.error('File path attempted:', filePath);
      res.status(404).json({ message: 'File not found' });
    } else {
      console.log('File served successfully:', filename);
    }
  });
});

export default router; 
