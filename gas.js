const HOUR = 60 * 60 * 1000;

/** Converts P1 time (YYMMDDhhmmss, local time) to a Date. */
export function parseTimestamp(value) {
  const m = String(value ?? '').padStart(12, '0').match(/^(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/);
  if (!m || Number(m[2]) === 0) return null;
  const [yy, mo, d, h, mi, s] = m.slice(1).map(Number);
  return new Date(2000 + yy, mo - 1, d, h, mi, s);
}

/** Returns the newest gas reading from an /api/v1/data response, or null without a gas meter. */
export function readGas(data) {
  const readings = (data.external ?? [])
    .filter((e) => e.type === 'gas_meter')
    .map((e) => ({ m3: e.value, time: parseTimestamp(e.timestamp) }));
  readings.push({ m3: data.total_gas_m3, time: parseTimestamp(data.gas_timestamp) });
  return readings
    .filter((r) => Number.isFinite(r.m3) && r.time)
    .sort((a, b) => b.time - a.time)[0] ?? null;
}

// The meter counts in steps of 0.001 m³; this removes floating point noise.
const round = (m3) => Math.round(m3 * 1000) / 1000;

const startOfDay = (time) => new Date(time.getFullYear(), time.getMonth(), time.getDate()).getTime();

/**
 * Derives today's usage and the last hour's usage from the meter reading.
 * `state` is plain JSON, so it can survive a Homebridge restart.
 */
export class GasTracker {
  constructor(state) {
    const ok = Number.isFinite(state?.day) && Number.isFinite(state?.dayStart) && Array.isArray(state?.samples);
    this.state = ok ? state : { day: null, dayStart: null, samples: [] };
  }

  /** Returns true when a new reading was processed. */
  add({ m3, time }) {
    const t = time.getTime();
    const s = this.state;
    let last = s.samples.at(-1);
    if (last && t <= last.t) return false;

    // A lower reading means the meter was replaced: start over.
    if (last && m3 < last.m3) {
      s.samples = [];
      s.day = null;
      last = undefined;
    }

    const day = startOfDay(time);
    if (s.day !== day) {
      // Start from yesterday's last reading, unless it is too old.
      s.dayStart = last && day - last.t <= HOUR ? last.m3 : m3;
      s.day = day;
    }

    s.samples.push({ t, m3 });
    // Keep one reading of at least an hour old as the start of the hour.
    while (s.samples.length > 1 && s.samples[1].t <= t - HOUR) s.samples.shift();
    return true;
  }

  usage(now = new Date()) {
    const { samples, day, dayStart } = this.state;
    const last = samples.at(-1);
    if (!last) return { totalM3: 0, todayM3: 0, hourM3: 0 };
    const cutoff = now.getTime() - HOUR;
    const from = samples.findLast((x) => x.t <= cutoff) ?? samples[0];
    // A start point from before a long outage would inflate the hourly usage.
    const base = cutoff - from.t <= HOUR / 4 ? from : samples.find((x) => x.t > cutoff) ?? last;
    return {
      totalM3: last.m3,
      todayM3: day === startOfDay(now) ? round(last.m3 - dayStart) : 0,
      hourM3: round(last.m3 - base.m3),
    };
  }
}
