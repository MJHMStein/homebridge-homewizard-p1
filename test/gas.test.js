import test from 'node:test';
import assert from 'node:assert/strict';
import { GasTracker, parseTimestamp, readGas } from '../gas.js';

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m);

test('reads time and newest gas meter', () => {
  assert.deepEqual(parseTimestamp(261229210506), new Date(2026, 11, 29, 21, 5, 6));
  assert.equal(parseTimestamp(undefined), null);
  assert.equal(readGas({ active_power_w: 5 }), null);
  const data = { total_gas_m3: 1, gas_timestamp: 260101000000,
    external: [{ type: 'gas_meter', value: 9, timestamp: 261229210506 }, { type: 'water_meter', value: 99, timestamp: 261229220000 }] };
  assert.equal(readGas(data).m3, 9);
});

test('counts hour and day and resets after midnight', () => {
  const g = new GasTracker();
  for (let i = 0; i <= 24; i++) g.add({ m3: 100 + i * 0.01, time: at(29, 22, i * 5) });
  // 22:00 to 00:00; the 23:55 reading is the start of the 30th.
  assert.deepEqual(g.usage(at(30, 0)), { totalM3: 100.24, todayLitres: 10, hourLitres: 120 });
  assert.equal(g.usage(at(31, 0)).todayLitres, 0);
});

test('ignores repeated readings and survives a restart', () => {
  const g = new GasTracker();
  g.add({ m3: 10, time: at(29, 10) });
  assert.equal(g.add({ m3: 10, time: at(29, 10) }), false);
  const h = new GasTracker(JSON.parse(JSON.stringify(g.state)));
  h.add({ m3: 10.5, time: at(29, 10, 30) });
  assert.equal(h.usage(at(29, 10, 30)).todayLitres, 500);
});

test('no spike after a long outage or a new meter', () => {
  const g = new GasTracker();
  g.add({ m3: 10, time: at(27, 10) });
  g.add({ m3: 20, time: at(29, 10) });
  assert.deepEqual(g.usage(at(29, 10)), { totalM3: 20, todayLitres: 0, hourLitres: 0 });
  g.add({ m3: 1, time: at(29, 11) });
  assert.deepEqual(g.usage(at(29, 11)), { totalM3: 1, todayLitres: 0, hourLitres: 0 });
});
