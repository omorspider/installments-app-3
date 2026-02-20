export function trim(s: string) {
  return (s ?? "").trim();
}

export function onlyDigits(s: string) {
  return trim(s).replace(/[^\d+]/g, ""); // يسمح + للأرقام الدولية
}

export function isPositiveNumber(n: any) {
  const x = Number(n);
  return Number.isFinite(x) && x > 0;
}

export function required(value: string, msg: string) {
  return trim(value).length ? null : msg;
}
