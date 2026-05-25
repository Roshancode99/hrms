import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrateToIdRelationships() {
  console.log('Starting migration to ID-based relationships...');
  
  try {
    // Get all existing data entries
    const dataEntries = await prisma.dataEntry.findMany();
    console.log(`Found ${dataEntries.length} data entries to migrate`);
    
    // Get all settings for lookup
    const allSettings = await prisma.tradingSettings.findMany();
    console.log(`Found ${allSettings.length} settings for lookup`);
    
    // Create lookup maps
    const serverMap = new Map();
    const userMap = new Map();
    const strategyMap = new Map();
    const strategyTypeMap = new Map();
    const instrumentMap = new Map();
    
    allSettings.forEach(setting => {
      switch (setting.type) {
        case 'SERVER_NUMBER':
          serverMap.set(setting.value, setting.id);
          break;
        case 'USER_ID':
          userMap.set(setting.value, setting.id);
          break;
        case 'STRATEGY':
          strategyMap.set(setting.value, setting.id);
          break;
        case 'STRATEGY_TYPE':
          strategyTypeMap.set(setting.value, setting.id);
          break;
        case 'INSTRUMENT':
          instrumentMap.set(setting.value, setting.id);
          break;
      }
    });
    
    console.log('Lookup maps created:', {
      servers: serverMap.size,
      users: userMap.size,
      strategies: strategyMap.size,
      strategyTypes: strategyTypeMap.size,
      instruments: instrumentMap.size
    });
    
    // Update each data entry
    for (const entry of dataEntries) {
      const updates = {
        serverNoId: serverMap.get(entry.serverNo) || null,
        userIdId: userMap.get(entry.userId) || null,
        strategyId: strategyMap.get(entry.strategy) || null,
        strategyTypeId: strategyTypeMap.get(entry.strategyType) || null,
        instrumentId: instrumentMap.get(entry.instrument) || null,
      };
      
      console.log(`Migrating entry ${entry.id}:`, {
        serverNo: `${entry.serverNo} -> ${updates.serverNoId}`,
        userId: `${entry.userId} -> ${updates.userIdId}`,
        strategy: `${entry.strategy} -> ${updates.strategyId}`,
        strategyType: `${entry.strategyType} -> ${updates.strategyTypeId}`,
        instrument: `${entry.instrument} -> ${updates.instrumentId}`,
      });
      
      await prisma.dataEntry.update({
        where: { id: entry.id },
        data: updates
      });
    }
    
    console.log('Migration completed successfully!');
    
    // Verify migration
    const updatedEntries = await prisma.dataEntry.findMany({
      select: {
        id: true,
        serverNo: true,
        serverNoId: true,
        userId: true,
        userIdId: true,
        strategy: true,
        strategyId: true
      }
    });
    
    console.log('Verification sample:', updatedEntries.slice(0, 3));
    
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  migrateToIdRelationships()
    .then(() => console.log('Migration script completed'))
    .catch(console.error);
}

export default migrateToIdRelationships;
