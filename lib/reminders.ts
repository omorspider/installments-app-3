export function startOfToday() {
  const d = new Date();
  d.setHours(0,0,0,0);
  return d.getTime();
}

export function isOverdue(due: Date) {
  return due.getTime() < startOfToday();
}

export function isDueToday(due: Date) {
  const t0 = startOfToday();
  const t1 = t0 + 24*60*60*1000;
  const x = due.getTime();
  return x >= t0 && x < t1;
}