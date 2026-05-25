/**
 * Seed 10 random data entries to broker dataentry API
 * Run: node scripts/seed-dataentry.js
 * Uses broker v1 API (same as TradingDataEntryDev).
 */
const API_URL = 'https://microservice.bullscatch.com/api/data/broker/dataentry';

// broker v1 expects: broker (name), serverNo (name/code), serverIp (client_code), userId (dealer)
const MAPPINGS = [
  { broker: 'JAINAM', serverNo: 'JNMNSESRV001', serverIp: 'CC01 - J01', brokerId: 2, serverId: 2, serverIpId: 'IP88378C', dealerId: 'USERF083F0', entityMappingId: 'MAPB2C999' },
  { broker: 'CNB', serverNo: 'CNBNSESRV001', serverIp: 'CC01 - R01', brokerId: 1, serverId: 1, serverIpId: 'IP9C97AF', dealerId: 'USER0AF2D6', entityMappingId: 'MAPE7C836' },
  { broker: 'CNB', serverNo: 'CNBNSESRV001', serverIp: 'CC02 - P01', brokerId: 1, serverId: 1, serverIpId: 'IP7FB084', dealerId: 'USER9863BB', entityMappingId: 'MAP77001A' },
  { broker: 'STAR', serverNo: 'STRNSESRV001', serverIp: 'CC01 - S01', brokerId: 3, serverId: 4, serverIpId: 'IP9AE56F', dealerId: 'USERA664CB', entityMappingId: 'MAP5ECB42' },
  { broker: 'JAINAM', serverNo: 'JNMNSESRV001', serverIp: 'CC02 - J02', brokerId: 2, serverId: 2, serverIpId: 'IP05F7F9', dealerId: 'USER68E3B6', entityMappingId: 'MAP8B11C8' },
  { broker: 'CNB', serverNo: 'CNBBSESRV001', serverIp: 'CC02 - P01', brokerId: 1, serverId: 6, serverIpId: 'IP7986ED', dealerId: 'USER24F5DC', entityMappingId: 'MAP222876' },
  { broker: 'STAR', serverNo: 'STRBSESRV001', serverIp: 'CC01 - S01', brokerId: 3, serverId: 5, serverIpId: 'IPB914BE', dealerId: 'USEREB80A3', entityMappingId: 'MAP32D18C' },
  { broker: 'CNB', serverNo: 'CNBBSESRV001', serverIp: 'CC04 - S09', brokerId: 1, serverId: 6, serverIpId: 'IPD8965A', dealerId: 'USER88CC5E', entityMappingId: 'MAP6443E6' },
  { broker: 'JAINAM', serverNo: 'JNMBSESRV001', serverIp: 'CC01 - J01', brokerId: 2, serverId: 3, serverIpId: 'IPF1CB69', dealerId: 'USER06ECD3', entityMappingId: 'MAP823F8A' },
  { broker: 'CNB', serverNo: 'CNBNSESRV001', serverIp: 'CC03 - G02', brokerId: 1, serverId: 1, serverIpId: 'IP395822', dealerId: 'USER80A131', entityMappingId: 'MAP75B0A2' },
];

const STRATEGIES = ['butterfly', 'strangle', 'straddle', 'iron_condor', 'calendar_spread', 'naked_put'];
const INSTRUMENTS = ['NIFTY', 'BANKNIFTY', 'FINNIFTY', 'MIDCPNIFTY'];
const MARKETS = ['NSE', 'BSE'];

function randomDate(startDaysAgo = 30) {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * startDaysAgo));
  return d.toISOString().split('T')[0];
}

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomPnl() {
  const gross = (Math.random() * 15000 + 1000) * (Math.random() > 0.4 ? 1 : -1);
  const cost = Math.random() * 500 + 50;
  const net = gross - cost;
  return { gross: gross.toFixed(2), cost: cost.toFixed(2), net: net.toFixed(2) };
}

async function postEntry(index) {
  const m = MAPPINGS[index % MAPPINGS.length];
  const pnl = randomPnl();
  const userData = `Seed Test User ${index + 1} (HRMS-script)`;

  const form = new FormData();
  form.append('broker', m.broker);
  form.append('serverNo', m.serverNo);
  form.append('serverIp', m.serverIp);
  form.append('brokerId', String(m.brokerId));
  form.append('serverId', String(m.serverId));
  form.append('serverIpId', m.serverIpId);
  form.append('dealerId', m.dealerId);
  form.append('userId', m.dealerId);
  form.append('entityMappingId', m.entityMappingId);
  form.append('user_data', userData);
  form.append('date', randomDate());
  form.append('market', randomFrom(MARKETS));
  form.append('strategy', randomFrom(STRATEGIES));
  form.append('strategyType', 'options');
  form.append('instrument', randomFrom(INSTRUMENTS));
  form.append('marginAllocated', '100000');
  form.append('grossPnl', pnl.gross);
  form.append('cost', pnl.cost);
  form.append('netPnl', pnl.net);

  const res = await fetch(API_URL, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Entry ${index + 1}: ${res.status} ${text}`);
  }
  return res.json();
}

async function main() {
  console.log('Posting 10 random entries to broker/dataentry...\n');
  let ok = 0;
  let err = 0;
  for (let i = 0; i < 10; i++) {
    try {
      const result = await postEntry(i);
      ok++;
      console.log(`  ✓ Entry ${i + 1}/10 — OK`);
    } catch (e) {
      err++;
      console.error(`  ✗ Entry ${i + 1}/10 — ${e.message}`);
    }
  }
  console.log(`\nDone. Success: ${ok}, Failed: ${err}`);
}

main().catch(console.error);
