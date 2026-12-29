import test from 'node:test';
import assert from 'node:assert/strict';
import { toMatter } from '../meter.js';

test('converts W and kWh to mW and mWh, and keeps return negative', () => {
  assert.deepEqual(toMatter({ active_power_w: -625, total_power_import_kwh: 31062.474, total_power_export_kwh: 0 }), {
    power: { activePower: -625000 },
    energy: { cumulativeEnergyImported: { energy: 31062474000 }, cumulativeEnergyExported: { energy: 0 } },
  });
});
