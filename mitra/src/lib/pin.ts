/**
 * Kebijakan PIN Akun Kasol (audit keamanan 2026-12-16).
 * PIN adalah satu-satunya kredensial (WA + PIN, tanpa OTP), jadi PIN
 * yang mudah ditebak ditolak saat daftar/ganti: tepat 6 digit angka,
 * bukan angka sama semua, bukan urutan naik/turun, bukan pola berulang
 * (mis. 121212). PIN lama yang sudah terlanjur lemah tidak dikunci —
 * aturan hanya berlaku saat PIN dibuat/diganti.
 */
export const PESAN_PIN =
  'PIN tepat 6 digit angka, jangan urutan (123456) atau angka sama semua (111111).';

export function pinKuat(pin: string): boolean {
  if (!/^[0-9]{6}$/.test(pin)) return false;
  if (/^([0-9])\1+$/.test(pin)) return false;
  const naik = '01234567890123456789';
  const turun = '98765432109876543210';
  if (naik.includes(pin) || turun.includes(pin)) return false;
  // Pola berulang: separuh pertama = separuh kedua (121212, 123123).
  if (pin.length % 2 === 0) {
    const separuh = pin.length / 2;
    if (pin.slice(0, separuh) === pin.slice(separuh)) return false;
  }
  return true;
}
