// Business time remains IANA wall time; host RRULEs are controlled seasonal projections.
const formatters = new Map();
const HOUR = 3600000;
const schedules = {
  'news-digest': { zone: 'America/Los_Angeles', hours: [8, 20], minute: 30, maxDelayHours: 4 },
  'interaction-check': { zone: 'America/Los_Angeles', hours: [8, 9, 10, 11, 12, 14, 16, 17, 18, 19, 20, 22], minute: 0, maxDelayHours: 24 },
  'daily-post-draft': { zone: 'America/Los_Angeles', hours: [9, 17], minute: 0, maxDelayHours: 8 },
  'weekly-longpost-draft': { zone: 'America/Los_Angeles', hours: [10], minute: 0, weekday: 'Tue', maxDelayHours: 24 },
  'growth-weekly': { zone: 'Asia/Shanghai', hours: [9], minute: 0, weekday: 'Mon', maxDelayHours: 24 }
};
function wall(now, zone) {
  if (!formatters.has(zone)) formatters.set(zone, new Intl.DateTimeFormat('en-US', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
    minute: '2-digit', second: '2-digit', weekday: 'short', hourCycle: 'h23'
  }));
  return Object.fromEntries(formatters.get(zone).formatToParts(new Date(now))
    .filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
}
function exactSlot(key, at) {
  const r = schedules[key];
  if (!r) throw new Error('UNKNOWN_TASK');
  const p = wall(at, r.zone);
  if (!r.hours.includes(+p.hour) || +p.minute !== r.minute || (r.weekday && p.weekday !== r.weekday)) return null;
  const label = `${p.year}-${p.month}-${p.day}_${p.hour}-${p.minute}`;
  return { id: key + '/' + label, key, slot: label, at, deadline: at + r.maxDelayHours * HOUR, zone: r.zone };
}
function slotsBetween(key, from, through) {
  if (through < from || through - from > 8 * 24 * HOUR) throw new Error('BOUNDED_SLOT_RANGE_REQUIRED');
  const rows = [];
  for (let at = Math.ceil(from / 1800000) * 1800000; at <= through; at += 1800000) {
    const slot = exactSlot(key, at); if (slot) rows.push(slot);
  }
  return rows;
}
function nextSlot(key, now) {
  const rows = slotsBetween(key, Math.floor(now / 60000) * 60000 + 60000, now + 8 * 24 * HOUR - 60000);
  if (!rows.length) throw new Error('NO_NEXT_SLOT');
  return rows[0];
}
function offsetAt(at) {
  const p = wall(at, 'America/Los_Angeles');
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - at) / HOUR);
}
function project(hours, offset) { return hours.map(h => (h + 8 - offset + 24) % 24).sort((a, b) => a - b); }
function schedulePlan(now) {
  // Each trigger gets its own next business offset: the evening digest and final
  // interaction straddle DST differently. Update after the last pre-transition slot.
  const interactionNext = nextSlot('interaction-check', now);
  const digestNext = nextSlot('news-digest', now);
  const interactionOffset = offsetAt(interactionNext.at);
  const digestOffset = offsetAt(digestNext.at);
  return {
    hostZone: 'Asia/Shanghai', interactionOffset, digestOffset,
    key: `${interactionOffset}/${digestOffset}`,
    updates: [
      { key: 'news-digest', rrule: `RRULE:FREQ=DAILY;BYHOUR=${project([8, 20], digestOffset)};BYMINUTE=30;BYSECOND=0` },
      { key: 'interaction-check', rrule: `RRULE:FREQ=DAILY;BYHOUR=${project(schedules['interaction-check'].hours, interactionOffset)};BYMINUTE=0;BYSECOND=0` }
    ],
    nextBusiness: { interaction: new Date(interactionNext.at).toISOString(), digest: new Date(digestNext.at).toISOString() },
    note: 'After each wake, apply changed projections through automation_update and read back both IDs. Never edit TOML.'
  };
}
module.exports = { schedules, wall, exactSlot, slotsBetween, nextSlot, schedulePlan, HOUR };
