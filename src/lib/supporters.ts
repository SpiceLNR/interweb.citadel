// Only explicitly supplied public nicknames; never infer identities from payments.
export function publicNames(value?: string | null): string[] {
  const names = (value ?? '')
    .split(/[,\r\n]+/u)
    .map((name) => name.trim().normalize('NFC'))
    .filter(Boolean);
  return [...new Set(names)];
}
