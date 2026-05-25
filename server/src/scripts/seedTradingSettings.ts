import { PrismaClient, SettingType } from '@prisma/client';

const prisma = new PrismaClient();

async function seedTradingSettings() {
  try {
    console.log('Seeding trading settings...');

    // Default settings data
    const defaultSettings = [
      // Server Numbers with margins
      { type: SettingType.SERVER_NUMBER, value: 'SERVER001', margin: 100000 },
      { type: SettingType.SERVER_NUMBER, value: 'SERVER002', margin: 150000 },
      { type: SettingType.SERVER_NUMBER, value: 'SERVER003', margin: 200000 },

      // User IDs
      { type: SettingType.USER_ID, value: 'USER001', margin: null },
      { type: SettingType.USER_ID, value: 'USER002', margin: null },
      { type: SettingType.USER_ID, value: 'USER003', margin: null },

      // Strategies
      { type: SettingType.STRATEGY, value: 'Strategy A', margin: null },
      { type: SettingType.STRATEGY, value: 'Strategy B', margin: null },
      { type: SettingType.STRATEGY, value: 'Strategy C', margin: null },

      // Strategy Types
      { type: SettingType.STRATEGY_TYPE, value: 'Weekly', margin: null },
      { type: SettingType.STRATEGY_TYPE, value: 'Monthly', margin: null },

      // Instruments
      { type: SettingType.INSTRUMENT, value: 'Nifty', margin: null },
      { type: SettingType.INSTRUMENT, value: 'Sensex', margin: null },
      { type: SettingType.INSTRUMENT, value: 'Banknifty', margin: null },
    ];

    // Insert settings with upsert to avoid duplicates
    for (const setting of defaultSettings) {
      await prisma.tradingSettings.upsert({
        where: {
          type_value: {
            type: setting.type,
            value: setting.value,
          },
        },
        update: {},
        create: setting,
      });
    }

    console.log('Trading settings seeded successfully!');
  } catch (error) {
    console.error('Error seeding trading settings:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function if this file is executed directly
if (require.main === module) {
  seedTradingSettings();
}

export default seedTradingSettings;
