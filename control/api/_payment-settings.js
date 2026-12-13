/* Pengaturan pembayaran Control: multi-rekening + QRIS.
 * Dipakai bersama api/rest.js (produksi) dan server.js (dev) agar
 * masking, merge nomor rekening, dan validasi unggah QRIS tidak drift.
 *
 * Bentuk tersimpan settings.bank_info:
 * {
 *   accounts: [{ id, bank, account_name, account_number }],
 *   bank, account_name, account_number // cermin rekening pertama
 * }
 * Field cermin dipertahankan untuk pembaca lama (kaki5, Ide Bisnis,
 * Control lama) yang masih membaca satu rekening dari bank_info.
 * Nomor rekening tidak pernah dikirim utuh ke browser: respons hanya
 * membawa penanda terisi + masked/last4. Simpan dengan nomor kosong
 * atau masked mempertahankan nomor lama per id rekening di server.
 */

const MAX_BANK_ACCOUNTS = 20;
const MAX_QRIS_BYTES = 5 * 1024 * 1024;

const cleanText = (v, max = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const cleanAccountNumber = (v) => String(v ?? '').trim().slice(0, 64);
const secretClean = (v) => String(v ?? '').replace(/\s+/g, '');
const secretLast4 = (v) => { const s = secretClean(v); return s.length > 8 ? s.slice(-4) : ''; };
const secretMasked = (v) => { const s = secretClean(v); return s ? (s.length > 8 ? `••••${s.slice(-4)}` : '••••') : ''; };
const isMaskedSecret = (v) => typeof v === 'string' && /[•*]/.test(v);

export function parseMaybeJson(v) {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
}

function accountId(raw, index) {
  const id = String(raw ?? '').trim();
  return /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(id) ? id : `rekening-${index + 1}`;
}

/** Daftar rekening kanonis dari bentuk baru maupun legacy satu rekening. */
export function bankAccountsFromValue(value) {
  const v = parseMaybeJson(value);
  if (!v || typeof v !== 'object' || Array.isArray(v)) return [];
  if (Array.isArray(v.accounts)) {
    return v.accounts
      .filter((a) => a && typeof a === 'object' && !Array.isArray(a))
      .map((a, i) => ({
        id: accountId(a.id, i),
        bank: cleanText(a.bank),
        account_name: cleanText(a.account_name ?? a.accountName),
        account_number: cleanAccountNumber(a.account_number ?? a.accountNumber),
      }));
  }
  const legacy = {
    id: 'utama',
    bank: cleanText(v.bank),
    account_name: cleanText(v.account_name ?? v.accountName),
    account_number: cleanAccountNumber(v.account_number ?? v.accountNumber),
  };
  return legacy.bank || legacy.account_name || legacy.account_number ? [legacy] : [];
}

function maskedAccount(account) {
  const num = account.account_number || '';
  return {
    id: account.id,
    bank: account.bank,
    account_name: account.account_name,
    account_number: '',
    account_number_set: Boolean(num),
    account_number_last4: num ? secretLast4(num) : '',
    account_number_masked: secretMasked(num),
  };
}

export function maskBankInfo(value) {
  const v = parseMaybeJson(value);
  if (!v || typeof v !== 'object' || Array.isArray(v)) return value;
  const accounts = bankAccountsFromValue(v).map(maskedAccount);
  const first = accounts[0];
  return {
    accounts,
    bank: first?.bank || '',
    account_name: first?.account_name || '',
    account_number: '',
    account_number_set: first?.account_number_set === true,
    account_number_last4: first?.account_number_last4 || '',
    account_number_masked: first?.account_number_masked || '',
  };
}

function bankInfoFromAccounts(accounts) {
  const first = accounts[0];
  return {
    accounts,
    bank: first?.bank || '',
    account_name: first?.account_name || '',
    account_number: first?.account_number || '',
  };
}

function invalidBank() {
  return Object.assign(new Error('invalid_bank_info'), { status: 400 });
}

export function mergeBankInfo(incoming, existing) {
  const v = parseMaybeJson(incoming);
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw invalidBank();
  const oldAccounts = bankAccountsFromValue(existing);
  const oldById = new Map(oldAccounts.map((a) => [a.id, a]));

  let nextAccounts;
  if (Array.isArray(v.accounts)) {
    if (v.accounts.length > MAX_BANK_ACCOUNTS) throw invalidBank();
    const seen = new Set();
    nextAccounts = v.accounts.map((raw, i) => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw invalidBank();
      const id = accountId(raw.id, i);
      if (seen.has(id)) throw invalidBank();
      seen.add(id);
      const typed = cleanAccountNumber(raw.account_number ?? raw.accountNumber);
      const keep = oldById.get(id)?.account_number || '';
      return {
        id,
        bank: cleanText(raw.bank),
        account_name: cleanText(raw.account_name ?? raw.accountName),
        account_number: raw.clear_account_number
          ? ''
          : (!typed || isMaskedSecret(typed) ? keep : typed),
      };
    });
  } else {
    /* Penulis lama mengirim satu rekening tanpa accounts. Perbarui
       rekening pertama saja; rekening tambahan tidak ikut terhapus. */
    const bank = cleanText(v.bank);
    const accountName = cleanText(v.account_name ?? v.accountName);
    const typed = cleanAccountNumber(v.account_number ?? v.accountNumber);
    const first = oldAccounts[0];
    if (!bank && !accountName && !typed && v.clear_account_number) {
      nextAccounts = oldAccounts.slice(1);
    } else if (!bank && !accountName && !typed && !first) {
      nextAccounts = [];
    } else {
      nextAccounts = [
        {
          id: first?.id || 'utama',
          bank,
          account_name: accountName,
          account_number: v.clear_account_number
            ? ''
            : (!typed || isMaskedSecret(typed) ? (first?.account_number || '') : typed),
        },
        ...oldAccounts.slice(1),
      ];
    }
  }

  for (const account of nextAccounts) {
    if (!account.bank || !account.account_name || !account.account_number) throw invalidBank();
    if (!/^[0-9][0-9 .-]*$/.test(account.account_number)) throw invalidBank();
  }
  return bankInfoFromAccounts(nextAccounts);
}

/** settings.qris_url kanonis hanya { url }; flag UI tidak ikut tersimpan. */
export function mergeQrisInfo(incoming) {
  const v = parseMaybeJson(incoming);
  if (!v || typeof v !== 'object' || Array.isArray(v)) {
    throw Object.assign(new Error('invalid_qris_url'), { status: 400 });
  }
  if (!('url' in v)) throw Object.assign(new Error('invalid_qris_url'), { status: 400 });
  const url = String(v.url ?? '').trim();
  if (url) {
    let parsed;
    try { parsed = new URL(url); } catch {
      throw Object.assign(new Error('invalid_qris_url'), { status: 400 });
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw Object.assign(new Error('invalid_qris_url'), { status: 400 });
    }
  }
  return { url };
}

export function validateQrisUpload(body) {
  const bucket = String(body?.bucket || '');
  const filename = String(body?.filename || '');
  const contentType = String(body?.contentType || '');
  const encoded = String(body?.data || '');
  const maxEncoded = Math.ceil(MAX_QRIS_BYTES / 3) * 4 + 4;
  if (
    bucket !== 'qris'
    || !/^merchant-qris\.(png|jpe?g|webp)$/i.test(filename)
    || !/^image\/(png|jpeg|webp)$/.test(contentType)
    || !encoded
    || encoded.length > maxEncoded
    || !/^[a-z0-9+/=\s]+$/i.test(encoded)
  ) return null;
  return { bucket, filename, contentType, encoded };
}
