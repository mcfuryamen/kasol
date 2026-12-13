// Tulis Klien/Mitra + Outreach ke Supabase lewat API Control (login admin).
//
// Kontak di layar adalah view `crm_contacts` (gabungan `clients` +
// `referral_partners` per orang), jadi tulisnya ke tabel aslinya:
// - sisi klien  -> tabel `clients` (status pipeline, arsip = status 'arsip')
// - sisi mitra  -> tabel `referral_partners`; aktivasi/suspend lewat RPC
//   `partner_approve` yang sudah ada (dompet + kode referral + token portal
//   dibuat/dibatalkan di sana), arsip mitra = suspend + status 'nonaktif'.
// Sesudah tulis selalu baca kembali dari `crm_contacts` dan verifikasi;
// kegagalan sebagian dilaporkan apa adanya (bagian mana yang sudah tersimpan).
//
// Modul ini murni logika + fungsi REST yang disuntik, supaya bisa diuji
// dengan mock tanpa kredensial admin.

export type Row = Record<string, unknown>;

/** Panggil API Control /api/rest. Melempar Error berpesan jujur bila gagal. */
export type RestFn = (
  method: string,
  path: string,
  data?: unknown,
  headers?: Record<string, string>,
) => Promise<unknown>;

const str = (v: unknown): string =>
  v === null || v === undefined ? "" : typeof v === "string" ? v : String(v);

function asRows(value: unknown): Row[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is Row => Boolean(item) && typeof item === "object" && !Array.isArray(item),
  );
}

/** Normalisasi WA Indonesia: 0812… / +62 812… / 812… -> 62812… */
export function normalizeWa(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  if (!/^62\d{8,13}$/.test(digits)) return null;
  return digits;
}

function randomHex(length: number): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  globalThis.crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, length).toUpperCase();
}

const CLIENT_STATUSES = [
  "baru", "dihubungi", "tertarik", "menunggu_verifikasi", "aktif", "batal", "ditolak", "arsip",
];
const PARTNER_STATUSES = ["pending", "aktif", "nonaktif", "suspend", "ditolak"];
const PARTNER_TIERS = ["bronze", "silver", "gold"];
const OUTREACH_STATUSES = ["belum", "terkirim", "bales", "minat", "beli", "mati", "optout"];

const CONTACT_SELECT =
  "identity_key,nama,wa,kota,provinsi,kinds,client_id,partner_id,status_klien,status_mitra,tier_mitra,kode_referral,app_type,app_types,global_identity_id,last_seen";

/* ---------- multi kontak: status kontak utama + kontak tambahan ---------- */

// Di Supabase belum ada tabel status/kontak tambahan, dan proxy Control
// hanya mengizinkan tabel yang sudah ada. Supaya multi kontak tetap
// tersimpan di Supabase (sinkron, ikut terhapus/terarsip bersama
// kontaknya, tanpa mengubah skema produksi), daftar orangnya disimpan
// terstruktur di kolom `notes` baris klien/mitra yang sama, di belakang
// penanda ini. Catatan manusia yang sudah ada di kolom itu dipertahankan
// apa adanya di depan penanda; penanda tidak pernah ditampilkan ke layar.
// Jalur bersih berikutnya (keputusan pemilik): tabel khusus kontak
// tambahan + status, lalu penanda ini dimigrasikan ke sana.
const PEOPLE_MARKER = "[[kasol-kontak-tambahan:v1]]";

export type ExtraContact = {
  nama: string;
  wa: string;
  /** Status/jabatan orang ini, mis. Pemilik, Manajer, Penanggung Jawab. */
  status: string;
};

export type ContactPeople = {
  /** Status/jabatan kontak utama, mis. Pemilik. Kosong = belum diisi. */
  statusUtama: string;
  kontak: ExtraContact[];
};

const EMPTY_PEOPLE: ContactPeople = { statusUtama: "", kontak: [] };

function cleanExtraContact(value: unknown): ExtraContact | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Row;
  const nama = str(row.nama).trim();
  const wa = normalizeWa(str(row.wa)) ?? str(row.wa).trim();
  const status = str(row.status).trim();
  if (!nama || !wa) return null;
  return { nama, wa, status };
}

/** Pisahkan catatan manusia dari data multi kontak terstruktur. */
export function parseContactPeople(notes: unknown): {
  people: ContactPeople;
  catatan: string;
} {
  const text = str(notes);
  const at = text.indexOf(PEOPLE_MARKER);
  if (at < 0) return { people: { ...EMPTY_PEOPLE, kontak: [] }, catatan: text.trim() };
  const catatan = text.slice(0, at).trim();
  try {
    const parsed = JSON.parse(text.slice(at + PEOPLE_MARKER.length).trim()) as Row;
    const kontak = (Array.isArray(parsed.kontak) ? parsed.kontak : [])
      .map(cleanExtraContact)
      .filter((item): item is ExtraContact => item !== null)
      .slice(0, 10);
    return {
      people: { statusUtama: str(parsed.statusUtama).trim(), kontak },
      catatan,
    };
  } catch {
    return { people: { ...EMPTY_PEOPLE, kontak: [] }, catatan };
  }
}

/** Tulis data multi kontak ke kolom notes tanpa menimpa catatan manusia. */
export function buildContactNotes(notes: unknown, people: ContactPeople): string | null {
  const { catatan } = parseContactPeople(notes);
  const payload = JSON.stringify({
    statusUtama: people.statusUtama.trim(),
    kontak: people.kontak,
  });
  const marker = `${PEOPLE_MARKER}${payload}`;
  return catatan ? `${catatan}\n${marker}` : marker;
}

async function fetchClient(rest: RestFn, id: string): Promise<Row | null> {
  const rows = asRows(
    await rest(
      "GET",
      `/rest/v1/clients?id=eq.${encodeURIComponent(id)}&select=id,nama_usaha,nama_pemilik,no_whatsapp,kabkota,provinsi,status,app_type,global_identity_id,price_paid,notes&limit=1`,
    ),
  );
  return rows[0] ?? null;
}

async function fetchPartner(rest: RestFn, id: string): Promise<Row | null> {
  const rows = asRows(
    await rest(
      "GET",
      `/rest/v1/referral_partners?id=eq.${encodeURIComponent(id)}&select=id,code,nama,no_whatsapp,kota,provinsi,status,tier,app_type,client_id,global_identity_id,notes&limit=1`,
    ),
  );
  return rows[0] ?? null;
}

/**
 * Nama kontak adalah nama pemilik/orangnya, bukan nama usahanya.
 *
 * View `crm_contacts` memprioritaskan `clients.nama_usaha` sebagai `nama`,
 * dan `global_identities.display_name` pada data lama juga terisi nama
 * usaha, jadi keduanya tidak boleh dipakai apa adanya di daftar/detail
 * kontak. Urutan yang benar: nama pemilik (`clients.nama_pemilik`), lalu
 * nama mitra, lalu nama user Akun Kasol, terakhir nama view — dan kandidat
 * mana pun yang sama dengan nama usaha kontak itu dilewati. Nama usaha
 * hanya tampil di tab Usaha & Lisensi.
 */
export function pickContactName(input: {
  identityName?: unknown;
  partnerName?: unknown;
  ownerName?: unknown;
  viewName?: unknown;
  businessNames?: unknown[];
}): string {
  const clean = (v: unknown) => str(v).trim();
  const businesses = new Set(
    (input.businessNames ?? []).map((v) => clean(v).toLowerCase()).filter(Boolean),
  );
  const usable = (v: unknown): string => {
    const name = clean(v);
    return name && !businesses.has(name.toLowerCase()) ? name : "";
  };
  return (
    usable(input.ownerName) ||
    usable(input.partnerName) ||
    usable(input.identityName) ||
    usable(input.viewName)
  );
}

async function fetchIdentity(rest: RestFn, id: string): Promise<Row | null> {
  const rows = asRows(
    await rest(
      "GET",
      `/rest/v1/global_identities?id=eq.${encodeURIComponent(id)}&select=id,display_name&limit=1`,
    ),
  );
  return rows[0] ?? null;
}

/** Nama orang untuk satu baris view kontak (bukan nama usahanya). */
export async function resolveContactDisplayName(
  rest: RestFn,
  contact: Row,
): Promise<string> {
  const identityId = str(contact.global_identity_id);
  const partnerId = str(contact.partner_id);
  const clientId = str(contact.client_id);
  const [identity, partner, client] = await Promise.all([
    identityId ? fetchIdentity(rest, identityId).catch(() => null) : null,
    partnerId ? fetchPartner(rest, partnerId).catch(() => null) : null,
    clientId ? fetchClient(rest, clientId).catch(() => null) : null,
  ]);
  return pickContactName({
    identityName: identity?.display_name,
    partnerName: partner?.nama,
    ownerName: client?.nama_pemilik,
    viewName: contact.nama,
    businessNames: [client?.nama_usaha],
  });
}

/** Baca kembali kontak gabungan sesudah tulis, berdasarkan id sisi mana pun. */
export async function readBackContact(
  rest: RestFn,
  clientId: string | null,
  partnerId: string | null,
): Promise<Row | null> {
  const filters: string[] = [];
  if (clientId) filters.push(`client_id.eq.${clientId}`);
  if (partnerId) filters.push(`partner_id.eq.${partnerId}`);
  if (filters.length === 0) return null;
  const rows = asRows(
    await rest(
      "GET",
      `/rest/v1/crm_contacts?select=${CONTACT_SELECT}&or=(${filters.join(",")})&limit=5`,
    ),
  );
  // Satu orang bisa punya beberapa baris clients (outlet); view menggabungkannya
  // per identitas, jadi baris yang memuat kedua sisi diprioritaskan.
  const contact =
    rows.find(
      (r) =>
        (!clientId || str(r.client_id) === clientId) &&
        (!partnerId || str(r.partner_id) === partnerId),
    ) ??
    rows[0] ??
    null;
  if (!contact) return null;
  // Nama view bisa nama usaha; ganti dengan nama orangnya (Akun Kasol dulu).
  // Status kontak utama + kontak tambahan dibaca dari baris aslinya.
  const [nama, clientRow, partnerRow] = await Promise.all([
    resolveContactDisplayName(rest, contact),
    clientId ? fetchClient(rest, clientId).catch(() => null) : null,
    partnerId ? fetchPartner(rest, partnerId).catch(() => null) : null,
  ]);
  const fromClient = parseContactPeople(clientRow?.notes).people;
  const people =
    fromClient.statusUtama || fromClient.kontak.length > 0
      ? fromClient
      : parseContactPeople(partnerRow?.notes).people;
  return {
    ...contact,
    nama,
    status_kontak_utama: people.statusUtama,
    kontak_tambahan: people.kontak,
  };
}

async function partnerApproveRpc(
  rest: RestFn,
  partnerId: string,
  action: "approve" | "suspend" | "reject",
): Promise<void> {
  const result = await rest("POST", "/rest/v1/rpc/partner_approve", {
    p_partner_id: partnerId,
    p_action: action,
    p_note: null,
  });
  const row = (result && typeof result === "object" && !Array.isArray(result)
    ? (result as Row)
    : {}) as Row;
  if (row.ok !== true) {
    throw new Error(
      "Perubahan status mitra belum bisa disimpan. Coba lagi.",
    );
  }
}

export type SaveContactInput = {
  clientId: string | null;
  partnerId: string | null;
  nama: string;
  /** Tidak dikirim form kontak: undefined = nama usaha lama tidak ditimpa. */
  namaUsaha?: string;
  wa: string;
  kota: string;
  provinsi: string;
  kinds: ("klien" | "mitra")[];
  statusKlien: string;
  statusMitra: string;
  /** Kosong dari form: tier dihitung bulanan dari item terverifikasi,
      bukan dipilih manual. Kolom tier lama hanya nilai awal baris baru. */
  tierMitra: string;
  kodeReferral: string;
  appType: string;
  /** Status/jabatan kontak utama (Pemilik/Manajer/Penanggung Jawab/dll). */
  statusKontak: string;
  /** Orang lain yang bisa dihubungi untuk kontak ini, masing-masing berstatus. */
  kontakTambahan: ExtraContact[];
};

export type SaveContactResult = {
  clientId: string | null;
  partnerId: string | null;
  contact: Row;
  notes: string[];
};

export async function saveContact(rest: RestFn, input: SaveContactInput): Promise<SaveContactResult> {
  const nama = input.nama.trim();
  if (!nama) throw new Error("Nama kontak wajib diisi.");
  const wa = normalizeWa(input.wa);
  if (!wa) {
    throw new Error("Nomor WhatsApp tidak valid. Isi nomor Indonesia yang benar, contoh 081234567890.");
  }
  const kinds = [...new Set(input.kinds)];
  if (kinds.length === 0) throw new Error("Pilih minimal satu peran: Klien atau Mitra.");
  const wantClient = kinds.includes("klien");
  const wantPartner = kinds.includes("mitra");
  if (wantClient && input.statusKlien && !CLIENT_STATUSES.includes(input.statusKlien)) {
    throw new Error(`Status klien "${input.statusKlien}" tidak dikenal.`);
  }
  if (wantPartner && input.statusMitra && !PARTNER_STATUSES.includes(input.statusMitra)) {
    throw new Error(`Status mitra "${input.statusMitra}" tidak dikenal.`);
  }
  if (wantPartner && input.tierMitra && !PARTNER_TIERS.includes(input.tierMitra)) {
    throw new Error(`Tier mitra "${input.tierMitra}" tidak dikenal. Pilihan: Bronze, Silver, Gold.`);
  }

  // Multi kontak: status kontak utama + kontak tambahan (nama, WA, status).
  const statusKontak = input.statusKontak.trim().slice(0, 60);
  if (input.kontakTambahan.length > 10) {
    throw new Error("Kontak tambahan maksimal 10 orang per kontak.");
  }
  const kontakTambahan: ExtraContact[] = [];
  const usedWa = new Set<string>([wa]);
  for (const [index, extra] of input.kontakTambahan.entries()) {
    const label = `Kontak tambahan ${index + 1}`;
    const extraNama = extra.nama.trim();
    if (!extraNama) throw new Error(`${label}: nama wajib diisi.`);
    const extraWa = normalizeWa(extra.wa);
    if (!extraWa) {
      throw new Error(`${label} (${extraNama}): nomor WhatsApp tidak valid. Isi nomor Indonesia yang benar, contoh 081234567890.`);
    }
    const extraStatus = extra.status.trim().slice(0, 60);
    if (!extraStatus) {
      throw new Error(`${label} (${extraNama}): status wajib dipilih, misalnya Pemilik, Manajer, atau Penanggung Jawab.`);
    }
    if (usedWa.has(extraWa)) {
      throw new Error(
        extraWa === wa
          ? `Nomor WhatsApp ${extraNama} sama dengan kontak utama. Kontak tambahan harus orang/nomor yang berbeda.`
          : `Nomor WhatsApp ${extraNama} sudah dipakai kontak tambahan lain di kontak ini.`,
      );
    }
    usedWa.add(extraWa);
    kontakTambahan.push({ nama: extraNama, wa: extraWa, status: extraStatus });
  }

  const existingClient = input.clientId ? await fetchClient(rest, input.clientId) : null;
  if (input.clientId && !existingClient) {
    throw new Error("Data klien tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
  }
  const existingPartner = input.partnerId ? await fetchPartner(rest, input.partnerId) : null;
  if (input.partnerId && !existingPartner) {
    throw new Error("Data mitra tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
  }

  // Cek nomor WA yang sama supaya tidak membuat orang yang sama dua kali,
  // dan supaya peran baru menempel ke kontak yang sudah ada (hybrid).
  const allContacts = asRows(
    await rest("GET", `/rest/v1/crm_contacts?select=${CONTACT_SELECT}&limit=1000`),
  );
  const sameWa = allContacts.filter((c) => normalizeWa(str(c.wa)) === wa);
  const selfClientId = input.clientId;
  const selfPartnerId = input.partnerId;
  for (const other of sameWa) {
    const otherClient = str(other.client_id) || null;
    const otherPartner = str(other.partner_id) || null;
    const isSelf =
      (selfClientId && otherClient === selfClientId) ||
      (selfPartnerId && otherPartner === selfPartnerId);
    if (isSelf) continue;
    const conflict =
      wantClient && otherClient && otherClient !== selfClientId && !selfClientId
        ? "klien"
        : wantPartner && otherPartner && otherPartner !== selfPartnerId && !selfPartnerId
          ? "mitra"
          : (selfClientId || selfPartnerId) && (otherClient || otherPartner)
            ? "lain"
            : "";
    if (conflict) {
      // Sebut nama orangnya, bukan nama usahanya.
      const otherName = (await resolveContactDisplayName(rest, other)) || "tanpa nama";
      throw new Error(
        conflict === "lain"
          ? `Nomor WhatsApp ini sudah dipakai kontak lain "${otherName}". Periksa lagi nomornya.`
          : `Nomor WhatsApp ini sudah terdaftar sebagai ${conflict} "${otherName}". Ubah kontak itu saja, jangan buat baru.`,
      );
    }
  }
  const link = sameWa.find(
    (c) =>
      (selfClientId && str(c.client_id) === selfClientId) ||
      (selfPartnerId && str(c.partner_id) === selfPartnerId) ||
      str(c.global_identity_id),
  );
  const linkIdentity = str(link?.global_identity_id) || null;

  const notes: string[] = [];
  let clientId = selfClientId;
  let partnerId = selfPartnerId;
  const done: string[] = [];

  try {
    /* ----- sisi klien ----- */
    if (wantClient) {
      if (existingClient && clientId) {
        const patch: Row = {
          nama_pemilik: nama,
          no_whatsapp: wa,
          kabkota: input.kota.trim() || null,
          provinsi: input.provinsi.trim() || null,
        };
        // Nama usaha dikelola di tab Usaha & Lisensi; form kontak tidak
        // mengirimnya, jadi nilai lama tidak boleh ditimpa jadi kosong.
        if (input.namaUsaha !== undefined) {
          patch.nama_usaha = input.namaUsaha.trim() || null;
        }
        if (input.statusKlien) patch.status = input.statusKlien;
        if (input.appType.trim()) patch.app_type = input.appType.trim();
        const updated = asRows(
          await rest("PATCH", `/rest/v1/clients?id=eq.${encodeURIComponent(clientId)}`, patch, {
            Prefer: "return=representation",
          }),
        );
        if (updated.length === 0) {
          throw new Error("Perubahan klien belum tersimpan. Muat ulang daftar lalu coba lagi.");
        }
        done.push("klien diperbarui");
      } else {
        const unitId = `MANUAL-${randomHex(8)}`;
        const inserted = asRows(
          await rest(
            "POST",
            "/rest/v1/clients",
            {
              unit_id: unitId,
              device_code: unitId,
              app_type: input.appType.trim() || "kaki5",
              nama_usaha: input.namaUsaha?.trim() || null,
              nama_pemilik: nama,
              no_whatsapp: wa,
              kabkota: input.kota.trim() || null,
              provinsi: input.provinsi.trim() || null,
              status: input.statusKlien || "baru",
              source: "control-manual",
              lead_source: "control-manual",
              global_identity_id:
                linkIdentity || str(existingPartner?.global_identity_id) || null,
            },
            { Prefer: "return=representation" },
          ),
        );
        const row = inserted[0];
        if (!row || !str(row.id)) {
          throw new Error("Klien baru belum tampil di daftar. Muat ulang daftar untuk memeriksa.");
        }
        clientId = str(row.id);
        done.push("klien baru dibuat");
      }
    } else if (existingClient && clientId && str(existingClient.status) !== "arsip") {
      // Peran klien dilepas: arsipkan, jangan hapus barisnya.
      await rest(
        "PATCH",
        `/rest/v1/clients?id=eq.${encodeURIComponent(clientId)}`,
        { status: "arsip" },
        { Prefer: "return=representation" },
      );
      notes.push("Peran klien dilepas: data klien diarsipkan (bisa dipulihkan).");
      done.push("klien diarsipkan");
    }

    /* ----- sisi mitra ----- */
    if (wantPartner) {
      if (existingPartner && partnerId) {
        const patch: Row = {
          nama,
          no_whatsapp: wa,
          kota: input.kota.trim() || null,
          provinsi: input.provinsi.trim() || null,
        };
        if (input.tierMitra) patch.tier = input.tierMitra;
        if (clientId && !str(existingPartner.client_id)) patch.client_id = clientId;
        const updated = asRows(
          await rest(
            "PATCH",
            `/rest/v1/referral_partners?id=eq.${encodeURIComponent(partnerId)}`,
            patch,
            { Prefer: "return=representation" },
          ),
        );
        if (updated.length === 0) {
          throw new Error("Perubahan mitra belum tersimpan. Muat ulang daftar lalu coba lagi.");
        }
        done.push("mitra diperbarui");

        const target = input.statusMitra;
        const current = str(existingPartner.status);
        if (target && target !== current) {
          if (target === "aktif") {
            await partnerApproveRpc(rest, partnerId, "approve");
          } else if (target === "suspend") {
            await partnerApproveRpc(rest, partnerId, "suspend");
          } else if (target === "ditolak") {
            await partnerApproveRpc(rest, partnerId, "reject");
          } else if (target === "nonaktif") {
            if (current === "aktif") await partnerApproveRpc(rest, partnerId, "suspend");
            await rest(
              "PATCH",
              `/rest/v1/referral_partners?id=eq.${encodeURIComponent(partnerId)}`,
              { status: "nonaktif" },
              { Prefer: "return=representation" },
            );
          } else {
            await rest(
              "PATCH",
              `/rest/v1/referral_partners?id=eq.${encodeURIComponent(partnerId)}`,
              { status: target },
              { Prefer: "return=representation" },
            );
          }
          done.push(`status mitra menjadi ${target}`);
        }
      } else {
        const customCode = input.kodeReferral.trim().toUpperCase();
        if (customCode && !/^[A-Z0-9][A-Z0-9-]{2,30}$/.test(customCode)) {
          throw new Error("Kode referral hanya boleh huruf, angka, dan tanda hubung (3-31 karakter).");
        }
        let inserted: Row | null = null;
        let lastError: unknown = null;
        for (let attempt = 0; attempt < 3 && !inserted; attempt++) {
          const code = customCode || `MKS-${randomHex(6)}`;
          try {
            const rows = asRows(
              await rest(
                "POST",
                "/rest/v1/referral_partners",
                {
                  code,
                  nama,
                  no_whatsapp: wa,
                  kota: input.kota.trim() || null,
                  provinsi: input.provinsi.trim() || null,
                  tier: input.tierMitra || "bronze", // nilai awal kolom lama; fee pakai tier bulanan
                  status: "pending",
                  app_type: "kaki5",
                  registered_via: "control-manual",
                  client_id: clientId,
                  global_identity_id:
                    linkIdentity || str(existingClient?.global_identity_id) || null,
                },
                { Prefer: "return=representation" },
              ),
            );
            inserted = rows[0] ?? null;
            if (!inserted) {
              throw new Error("Mitra baru belum tampil di daftar. Muat ulang daftar untuk memeriksa.");
            }
          } catch (error) {
            lastError = error;
            const message = error instanceof Error ? error.message : "";
            const isCodeConflict = /code|duplicate|unique/i.test(message);
            if (customCode && isCodeConflict) {
              throw new Error(`Kode referral "${customCode}" sudah dipakai mitra lain. Pilih kode lain.`);
            }
            if (!isCodeConflict) throw error;
            // Kode acak bentrok: coba kode lain.
          }
        }
        if (!inserted) {
          throw lastError instanceof Error
            ? lastError
            : new Error("Mitra baru gagal dibuat. Coba lagi.");
        }
        partnerId = str(inserted.id);
        done.push("mitra baru dibuat");

        const target = input.statusMitra || "pending";
        if (target === "aktif") {
          await partnerApproveRpc(rest, partnerId, "approve");
          done.push("mitra diaktifkan (dompet + kode referral dibuat)");
        } else if (target === "nonaktif" || target === "suspend" || target === "ditolak") {
          await rest(
            "PATCH",
            `/rest/v1/referral_partners?id=eq.${encodeURIComponent(partnerId)}`,
            { status: target },
            { Prefer: "return=representation" },
          );
          done.push(`status mitra menjadi ${target}`);
        }
      }
    } else if (existingPartner && partnerId) {
      const current = str(existingPartner.status);
      if (current === "aktif") await partnerApproveRpc(rest, partnerId, "suspend");
      if (current !== "nonaktif") {
        await rest(
          "PATCH",
          `/rest/v1/referral_partners?id=eq.${encodeURIComponent(partnerId)}`,
          { status: "nonaktif" },
          { Prefer: "return=representation" },
        );
      }
      notes.push("Peran mitra dilepas: mitra dinonaktifkan dan kode referralnya dibatalkan (bisa dipulihkan).");
      done.push("mitra dinonaktifkan");
    }

    /* ----- status kontak utama + kontak tambahan ----- */
    // Ditulis ke baris sisi yang masih aktif (klien dan/atau mitra) supaya
    // daftar orangnya tetap menempel ke kontak ini walau satu peran
    // dilepas kemudian. Catatan manusia lama di kolom notes dipertahankan.
    const people: ContactPeople = { statusUtama: statusKontak, kontak: kontakTambahan };
    const peopleTargets: { table: string; id: string; notes: unknown }[] = [];
    if (wantClient && clientId) {
      peopleTargets.push({ table: "clients", id: clientId, notes: existingClient?.notes });
    }
    if (wantPartner && partnerId) {
      peopleTargets.push({
        table: "referral_partners",
        id: partnerId,
        notes: existingPartner?.notes,
      });
    }
    for (const target of peopleTargets) {
      const updated = asRows(
        await rest(
          "PATCH",
          `/rest/v1/${target.table}?id=eq.${encodeURIComponent(target.id)}`,
          { notes: buildContactNotes(target.notes, people) },
          { Prefer: "return=representation" },
        ),
      );
      if (updated.length === 0) {
        throw new Error("Status dan kontak tambahan belum tersimpan. Muat ulang daftar lalu coba lagi.");
      }
    }
    if (peopleTargets.length > 0) {
      done.push(
        kontakTambahan.length > 0
          ? `status + ${kontakTambahan.length} kontak tambahan tersimpan`
          : "status kontak tersimpan",
      );
    }

    /* ----- nama user Akun Kasol ----- */
    // Nama kontak adalah nama user Akun Kasol; bila kontak terhubung ke
    // akun, nama akunnya ikut diperbarui supaya daftar/detail tidak
    // kembali menampilkan nama lama (atau nama usaha dari view).
    const identityId =
      str(existingClient?.global_identity_id) ||
      str(existingPartner?.global_identity_id) ||
      linkIdentity ||
      "";
    if (identityId) {
      const updated = asRows(
        await rest(
          "PATCH",
          `/rest/v1/global_identities?id=eq.${encodeURIComponent(identityId)}`,
          { display_name: nama },
          { Prefer: "return=representation" },
        ),
      );
      if (updated.length === 0) {
        throw new Error("Nama akun Kasol belum tersimpan. Muat ulang daftar lalu coba lagi.");
      }
      done.push("nama akun Kasol diperbarui");
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Penyimpanan gagal.";
    if (done.length > 0) {
      throw new Error(
        `Sebagian tersimpan (${done.join(", ")}), tetapi ada yang gagal: ${message} Muat ulang daftar untuk melihat keadaan terakhir.`,
      );
    }
    throw error instanceof Error ? error : new Error(message);
  }

  const contact = await readBackContact(rest, clientId, partnerId);
  if (!contact) {
    throw new Error(
      `Data tersimpan (${done.join(", ") || "tanpa perubahan"}), tetapi kontak belum tampil di daftar. Muat ulang daftar untuk memeriksa.`,
    );
  }
  return { clientId, partnerId, contact, notes };
}

export type ArchiveContactResult = {
  clientId: string | null;
  partnerId: string | null;
  contact: Row;
  notes: string[];
};

/** Arsipkan / pulihkan kontak. Klien: status arsip <-> baru. Mitra: nonaktif <-> aktif (RPC). */
export async function setContactArchived(
  rest: RestFn,
  input: { clientId: string | null; partnerId: string | null; archived: boolean },
): Promise<ArchiveContactResult> {
  if (!input.clientId && !input.partnerId) {
    throw new Error("Kontak ini belum punya data klien atau mitra.");
  }
  const client = input.clientId ? await fetchClient(rest, input.clientId) : null;
  if (input.clientId && !client) {
    throw new Error("Data klien tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
  }
  const partner = input.partnerId ? await fetchPartner(rest, input.partnerId) : null;
  if (input.partnerId && !partner) {
    throw new Error("Data mitra tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
  }

  const notes: string[] = [];
  const done: string[] = [];
  try {
    if (client && input.clientId) {
      const current = str(client.status);
      if (input.archived && current !== "arsip") {
        const updated = asRows(
          await rest(
            "PATCH",
            `/rest/v1/clients?id=eq.${encodeURIComponent(input.clientId)}`,
            { status: "arsip" },
            { Prefer: "return=representation" },
          ),
        );
        if (updated.length === 0) throw new Error("Klien tidak ditemukan saat mengarsipkan.");
        done.push("klien diarsipkan");
      } else if (!input.archived && current === "arsip") {
        const updated = asRows(
          await rest(
            "PATCH",
            `/rest/v1/clients?id=eq.${encodeURIComponent(input.clientId)}`,
            { status: "baru" },
            { Prefer: "return=representation" },
          ),
        );
        if (updated.length === 0) throw new Error("Klien tidak ditemukan saat memulihkan.");
        done.push("klien dipulihkan ke status Baru");
      }
    }
    if (partner && input.partnerId) {
      const current = str(partner.status);
      if (input.archived) {
        if (current === "aktif") await partnerApproveRpc(rest, input.partnerId, "suspend");
        if (current !== "nonaktif") {
          const updated = asRows(
            await rest(
              "PATCH",
              `/rest/v1/referral_partners?id=eq.${encodeURIComponent(input.partnerId)}`,
              { status: "nonaktif" },
              { Prefer: "return=representation" },
            ),
          );
          if (updated.length === 0) throw new Error("Mitra tidak ditemukan saat mengarsipkan.");
        }
        if (current !== "nonaktif") done.push("mitra dinonaktifkan, kode referral dibatalkan");
      } else if (current !== "aktif") {
        await partnerApproveRpc(rest, input.partnerId, "approve");
        done.push("mitra diaktifkan lagi, kode referral berlaku kembali");
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Perubahan gagal.";
    if (done.length > 0) {
      throw new Error(
        `Sebagian berhasil (${done.join(", ")}), tetapi ada yang gagal: ${message} Muat ulang daftar untuk melihat keadaan terakhir.`,
      );
    }
    throw error instanceof Error ? error : new Error(message);
  }
  if (done.length === 0) {
    notes.push(input.archived ? "Kontak sudah dalam keadaan arsip." : "Kontak sudah aktif, tidak ada yang dipulihkan.");
  }

  const contact = await readBackContact(rest, input.clientId, input.partnerId);
  if (!contact) {
    throw new Error(
      `Perubahan tersimpan (${done.join(", ") || "tanpa perubahan"}), tetapi kontak belum tampil di daftar. Muat ulang daftar untuk memeriksa.`,
    );
  }
  return { clientId: input.clientId, partnerId: input.partnerId, contact, notes: [...done, ...notes] };
}

/* ---------- Hapus kontak (permanen, dengan pengaman) ---------- */

export type DeleteContactResult = {
  clientId: string | null;
  partnerId: string | null;
  notes: string[];
};

const num = (v: unknown): number => {
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? x : 0;
};

/**
 * Hapus permanen kontak Klien/Mitra dari Supabase.
 *
 * Satu kontak di layar adalah gabungan per orang (view `crm_contacts`):
 * satu akun Kasol bisa punya beberapa baris `clients` (outlet/aplikasi
 * berbeda) dan baris `referral_partners`. Hapus permanen menghapus SEMUA
 * baris klien + mitra milik kontak itu sekaligus, bukan hanya satu baris
 * yang kebetulan tampil sebagai client_id/partner_id di view.
 *
 * Pengaman: penghapusan DIBATALKAN (bukan sebagian) bila kontak masih punya
 * jejak keuangan/riwayat yang tidak boleh hilang: saldo dompet mitra,
 * pencairan, pemakaian referral, atau pembayaran klien tercatat di baris
 * mana pun. Kontak seperti itu diarahkan ke Arsipkan. Satu-satunya jalan
 * melewati pengaman adalah persetujuan tambahan pemilik di layar
 * (`force`): dialog konfirmasi menyebut penghalangnya satu per satu dan
 * pemilik mencentang bahwa saldo + riwayat ikut terhapus permanen — perlu
 * untuk data contoh/demo yang memang harus dibersihkan. Saat force,
 * riwayat pencairan, pemakaian referral, dan kode referral milik kontak
 * ikut dihapus (best-effort, sisanya dilaporkan sebagai catatan) supaya
 * tidak tertinggal sebagai baris yatim di laporan. Akun Kasol
 * (global_identities), lisensi, keanggotaan aplikasi, dan pesanan TIDAK
 * ikut dihapus.
 *
 * Pemeriksaan yang tidak saling bergantung dijalankan sejajar dan hapus
 * per tabel satu panggilan, supaya total perjalanan jaringan pendek
 * (jalur lama belasan panggilan berurutan rawan putus di tengah dan
 * errornya tampil generik). Baris yang dikembalikan DELETE dicocokkan
 * jumlahnya sebagai bukti terhapus, tanpa putaran baca ulang.
 */
export async function deleteContact(
  rest: RestFn,
  input: {
    clientId: string | null;
    partnerId: string | null;
    /** Identitas Akun Kasol dari layar (view kontak), bila terhubung. */
    identityId?: string | null;
    /**
     * Persetujuan tambahan pemilik untuk tetap menghapus permanen kontak
     * yang masih punya saldo/riwayat keuangan, termasuk riwayatnya.
     * Tanpa ini pengaman keuangan membatalkan penghapusan.
     */
    force?: boolean;
  },
): Promise<DeleteContactResult> {
  if (!input.clientId && !input.partnerId) {
    throw new Error("Kontak ini belum punya data klien atau mitra.");
  }

  /* ----- cakupan baris kontak + pengaman mitra, satu putaran sejajar ----- */
  // Layar sudah tahu identitas Akun Kasol kontak ini, jadi cakupan baris
  // (semua outlet klien + mitra seidentitas) dan pemeriksaan pengaman
  // mitra yang tampil bisa jalan sejajar dalam satu putaran. Tanpa
  // identitas, baris awal diambil dulu untuk menemukan nomor WA-nya.
  // Total putaran kasus umum: cakupan+pengaman -> hapus mitra -> hapus
  // klien. Jalur yang lebih panjang rawan putus di lapisan bawah dan
  // errornya tampil generik, menyembunyikan penyebab aslinya.
  const clientSelect =
    "id,nama_usaha,nama_pemilik,no_whatsapp,status,app_type,global_identity_id,price_paid";
  const partnerSelect =
    "id,code,nama,no_whatsapp,status,tier,app_type,client_id,global_identity_id";
  const guardQueries = (ids: string[]) => {
    const inList = ids.map((id) => encodeURIComponent(id)).join(",");
    return Promise.all([
      asRowsPromise(
        rest(
          "GET",
          `/rest/v1/referral_wallets?partner_id=in.(${inList})&select=points_balance,points_pending,rupiah_balance,withdrawable&limit=50`,
        ),
      ),
      // Id riwayat diambil sekalian (bukan cuma ada/tidak): bila pemilik
      // menyetujui hapus paksa, baris ini ikut dibersihkan sesudah kontak
      // terhapus, karena FK-nya hanya set null dan akan jadi baris yatim.
      asRowsPromise(
        rest("GET", `/rest/v1/payout_requests?partner_id=in.(${inList})&select=id&limit=500`),
      ),
      asRowsPromise(
        rest(
          "GET",
          `/rest/v1/code_redemptions?referrer_partner_id=in.(${inList})&select=id&limit=500`,
        ),
      ),
    ]);
  };

  let identityId = str(input.identityId) || null;
  let seedClient: Row | null = null;
  let seedPartner: Row | null = null;
  let scopedClients: Row[] = [];
  let scopedPartners: Row[] = [];
  let wallets: Row[] = [];
  let payouts: Row[] = [];
  let redemptions: Row[] = [];
  const guardedPartnerIds = new Set<string>();

  if (identityId) {
    const scope = `global_identity_id=eq.${encodeURIComponent(identityId)}`;
    const [clients, partners, guards] = await Promise.all([
      asRowsPromise(rest("GET", `/rest/v1/clients?${scope}&select=${clientSelect}&limit=50`)),
      asRowsPromise(
        rest("GET", `/rest/v1/referral_partners?${scope}&select=${partnerSelect}&limit=50`),
      ),
      input.partnerId ? guardQueries([input.partnerId]) : Promise.resolve(null),
    ]);
    scopedClients = clients;
    scopedPartners = partners;
    if (guards && input.partnerId) {
      [wallets, payouts, redemptions] = guards;
      guardedPartnerIds.add(input.partnerId);
    }
    // Baris yang tampil di layar bisa belum terhubung identitasnya
    // (view mengelompokkan lewat nomor WA); ambil baris itu sendiri
    // supaya ikut terhapus, bukan tertinggal.
    const missingClient =
      input.clientId && !scopedClients.some((r) => str(r.id) === input.clientId)
        ? input.clientId
        : null;
    const missingPartner =
      input.partnerId && !scopedPartners.some((r) => str(r.id) === input.partnerId)
        ? input.partnerId
        : null;
    if (missingClient || missingPartner) {
      [seedClient, seedPartner] = await Promise.all([
        missingClient ? fetchClient(rest, missingClient) : Promise.resolve(null),
        missingPartner ? fetchPartner(rest, missingPartner) : Promise.resolve(null),
      ]);
      if (missingClient && !seedClient) {
        throw new Error("Data klien tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
      }
      if (missingPartner && !seedPartner) {
        throw new Error("Data mitra tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
      }
    }
  } else {
    [seedClient, seedPartner] = await Promise.all([
      input.clientId ? fetchClient(rest, input.clientId) : Promise.resolve(null),
      input.partnerId ? fetchPartner(rest, input.partnerId) : Promise.resolve(null),
    ]);
    if (input.clientId && !seedClient) {
      throw new Error("Data klien tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
    }
    if (input.partnerId && !seedPartner) {
      throw new Error("Data mitra tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
    }
    identityId =
      str(seedClient?.global_identity_id) || str(seedPartner?.global_identity_id) || null;
    const rawWa = str(seedClient?.no_whatsapp) || str(seedPartner?.no_whatsapp);
    const scope = identityId
      ? `global_identity_id=eq.${encodeURIComponent(identityId)}`
      : `no_whatsapp=eq.${encodeURIComponent(rawWa)}`;
    [scopedClients, scopedPartners] = await Promise.all([
      asRowsPromise(rest("GET", `/rest/v1/clients?${scope}&select=${clientSelect}&limit=50`)),
      asRowsPromise(
        rest("GET", `/rest/v1/referral_partners?${scope}&select=${partnerSelect}&limit=50`),
      ),
    ]);
  }

  const clientRows = mergeRows(scopedClients, seedClient);
  const partnerRows = mergeRows(scopedPartners, seedPartner);
  const clientIds = clientRows.map((r) => str(r.id)).filter(Boolean);
  const partnerIds = partnerRows.map((r) => str(r.id)).filter(Boolean);
  if (clientIds.length === 0 && partnerIds.length === 0) {
    throw new Error("Kontak ini sudah tidak ada di daftar. Muat ulang daftar untuk memeriksa.");
  }

  /* ----- pengaman untuk baris mitra yang belum diperiksa ----- */
  const unguarded = partnerIds.filter((id) => !guardedPartnerIds.has(id));
  if (unguarded.length > 0) {
    const [w, p, r] = await guardQueries(unguarded);
    wallets = [...wallets, ...w];
    payouts = [...payouts, ...p];
    redemptions = [...redemptions, ...r];
  }

  const blockers: string[] = [];
  if (clientRows.some((r) => num(r.price_paid) > 0)) {
    blockers.push("ada pembayaran klien yang tercatat");
  }
  if (
    wallets.some(
      (w) =>
        num(w.points_balance) > 0 ||
        num(w.points_pending) > 0 ||
        num(w.rupiah_balance) > 0 ||
        num(w.withdrawable) > 0,
    )
  ) {
    blockers.push("dompet mitra masih punya saldo");
  }
  if (payouts.length > 0) blockers.push("ada riwayat pencairan mitra");
  if (redemptions.length > 0) blockers.push("kode referralnya sudah pernah dipakai");
  if (blockers.length > 0 && !input.force) {
    throw new Error(
      `Kontak ini tidak bisa dihapus permanen karena ${blockers.join(", ")}. ` +
        "Pakai Arsipkan kontak supaya riwayatnya tetap aman dan bisa dipulihkan, " +
        "atau centang persetujuan tambahan di dialog hapus bila saldo dan riwayatnya memang ikut dihapus permanen.",
    );
  }

  /* ----- hapus paksa: siapkan pembersihan riwayat yatim ----- */
  // FK payout_requests/code_redemptions/license_codes ke kontak hanya
  // set null, jadi tanpa dibersihkan baris demo/riwayat lama tertinggal
  // di laporan dan kode referralnya tetap aktif. Id-nya dicatat SEBELUM
  // kontak dihapus; penghapusan riwayatnya sendiri best-effort sesudah
  // kontak benar-benar terhapus, sisanya dilaporkan apa adanya.
  const payoutIds = payouts.map((r) => str(r.id)).filter(Boolean);
  const redemptionIds = redemptions.map((r) => str(r.id)).filter(Boolean);
  let licenseCodeIds: string[] = [];
  let licenseCodeCheckFailed = false;
  if (input.force && (partnerIds.length > 0 || clientIds.length > 0)) {
    const owners: string[] = [];
    if (partnerIds.length > 0) {
      owners.push(`owner_partner_id.in.(${partnerIds.map(encodeURIComponent).join(",")})`);
    }
    if (clientIds.length > 0) {
      owners.push(`owner_client_id.in.(${clientIds.map(encodeURIComponent).join(",")})`);
    }
    try {
      licenseCodeIds = asRows(
        await rest(
          "GET",
          `/rest/v1/license_codes?or=(${owners.join(",")})&select=id&limit=500`,
        ),
      )
        .map((r) => str(r.id))
        .filter(Boolean);
    } catch {
      licenseCodeCheckFailed = true;
    }
  }

  /* ----- catatan sisa (akun/lisensi/pesanan tidak ikut terhapus) ----- */
  // Tanpa putaran jaringan tambahan hanya untuk menghitung sisa: setiap
  // putaran lewat proxy memperpanjang action dan berisiko putus di tengah
  // (errornya tampil generik). Catatannya cukup menyebut yang tidak ikut
  // terhapus.
  const notes: string[] = identityId
    ? ["Akun Kasol, lisensi, dan pesanan kontak ini tidak ikut dihapus"]
    : [];
  if (input.force && blockers.length > 0) {
    notes.push(`saldo dan riwayat keuangan kontak ikut dihapus permanen (${blockers.join(", ")})`);
  }

  /* ----- hapus: mitra dulu (dompet ikut terhapus), lalu klien ----- */
  const done: string[] = [];
  try {
    if (partnerIds.length > 0) {
      const deleted = asRows(
        await rest(
          "DELETE",
          `/rest/v1/referral_partners?id=in.(${partnerIds.map(encodeURIComponent).join(",")})`,
          undefined,
          { Prefer: "return=representation" },
        ),
      );
      if (deleted.length !== partnerIds.length) {
        throw new Error(
          `Data mitra belum terhapus semua (${deleted.length} dari ${partnerIds.length}). Muat ulang daftar untuk memeriksa.`,
        );
      }
      done.push(
        partnerIds.length > 1 ? `${partnerIds.length} data mitra terhapus` : "data mitra terhapus",
      );
    }
    if (clientIds.length > 0) {
      const deleted = asRows(
        await rest(
          "DELETE",
          `/rest/v1/clients?id=in.(${clientIds.map(encodeURIComponent).join(",")})`,
          undefined,
          { Prefer: "return=representation" },
        ),
      );
      if (deleted.length !== clientIds.length) {
        throw new Error(
          `Data klien belum terhapus semua (${deleted.length} dari ${clientIds.length}). Muat ulang daftar untuk memeriksa.`,
        );
      }
      done.push(
        clientIds.length > 1
          ? `${clientIds.length} data usaha/outlet klien terhapus`
          : "data klien terhapus",
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Penghapusan gagal.";
    if (done.length > 0) {
      throw new Error(
        `Sebagian terhapus (${done.join(", ")}), tetapi ada yang gagal: ${message} Muat ulang daftar untuk melihat keadaan terakhir.`,
      );
    }
    throw error instanceof Error ? error : new Error(message);
  }

  /* ----- hapus paksa: bersihkan riwayat yatim (best-effort) ----- */
  if (input.force) {
    const cleanup: { label: string; path: string; count: number }[] = [];
    if (payoutIds.length > 0) {
      cleanup.push({
        label: "riwayat pencairan",
        path: `/rest/v1/payout_requests?id=in.(${payoutIds.map(encodeURIComponent).join(",")})`,
        count: payoutIds.length,
      });
    }
    if (redemptionIds.length > 0) {
      cleanup.push({
        label: "riwayat pemakaian referral",
        path: `/rest/v1/code_redemptions?id=in.(${redemptionIds.map(encodeURIComponent).join(",")})`,
        count: redemptionIds.length,
      });
    }
    if (licenseCodeIds.length > 0) {
      cleanup.push({
        label: "kode referral",
        path: `/rest/v1/license_codes?id=in.(${licenseCodeIds.map(encodeURIComponent).join(",")})`,
        count: licenseCodeIds.length,
      });
    }
    const results = await Promise.all(
      cleanup.map(async (item) => {
        try {
          const deleted = asRows(
            await rest("DELETE", item.path, undefined, { Prefer: "return=representation" }),
          );
          return { ...item, deleted: deleted.length };
        } catch {
          return { ...item, deleted: 0 };
        }
      }),
    );
    for (const item of results) {
      if (item.deleted >= item.count) {
        notes.push(`${item.label} ikut terhapus (${item.count})`);
      } else if (item.deleted > 0) {
        notes.push(
          `${item.label} baru terhapus ${item.deleted} dari ${item.count}; sisanya masih ada di data laporan`,
        );
      } else {
        notes.push(`${item.label} belum ikut terhapus dan masih ada di data laporan`);
      }
    }
    if (licenseCodeCheckFailed) {
      notes.push("kode referral lama belum bisa diperiksa, jadi belum ikut terhapus");
    }
  }

  // DELETE mengembalikan baris yang terhapus (return=representation) dan
  // jumlahnya sudah dicocokkan di atas, jadi tidak perlu putaran baca
  // ulang tambahan; daftar dimuat ulang klien sesudah action selesai.
  return { clientId: input.clientId, partnerId: input.partnerId, notes: [...done, ...notes] };
}

async function asRowsPromise(value: Promise<unknown>): Promise<Row[]> {
  return asRows(await value);
}

/** Gabungkan hasil cakupan dengan baris awal tanpa duplikat id. */
function mergeRows(scoped: Row[], seed: Row | null): Row[] {
  const byId = new Map<string, Row>();
  for (const row of scoped) {
    const id = str(row.id);
    if (id) byId.set(id, row);
  }
  if (seed && str(seed.id) && !byId.has(str(seed.id))) byId.set(str(seed.id), seed);
  return [...byId.values()];
}

/* ---------- Outreach ---------- */

export type SaveOutreachInput = {
  id: string | null;
  nama: string;
  nomorWa: string;
  kategori: string;
  alamat: string;
  catatan: string;
  status: string;
  sentCount: number | null;
  lastContactAt: string | null;
};

const OUTREACH_SELECT =
  "id,nama,alamat,kategori,nomor_wa,status,catatan,sent_count,last_contact_at,source,created_at,updated_at";

export async function saveOutreach(
  rest: RestFn,
  input: SaveOutreachInput,
): Promise<{ outreach: Row }> {
  if (input.status && !OUTREACH_STATUSES.includes(input.status)) {
    throw new Error(`Status outreach "${input.status}" tidak dikenal.`);
  }
  if (input.id) {
    const patch: Row = {};
    if (input.nama.trim()) patch.nama = input.nama.trim();
    if (input.nomorWa.trim()) {
      const wa = normalizeWa(input.nomorWa);
      if (!wa) throw new Error("Nomor WhatsApp tidak valid. Isi nomor Indonesia yang benar, contoh 081234567890.");
      patch.nomor_wa = wa;
    }
    patch.kategori = input.kategori.trim() || null;
    patch.alamat = input.alamat.trim() || null;
    patch.catatan = input.catatan.trim() || null;
    if (input.status) patch.status = input.status;
    if (input.sentCount !== null) patch.sent_count = input.sentCount;
    if (input.lastContactAt) patch.last_contact_at = input.lastContactAt;
    let updated: Row[];
    try {
      updated = asRows(
        await rest("PATCH", `/rest/v1/outreach_contacts?id=eq.${encodeURIComponent(input.id)}`, patch, {
          Prefer: "return=representation",
        }),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (/duplicate|unique/i.test(message)) {
        throw new Error("Nomor WhatsApp ini sudah terdaftar di outreach lain.");
      }
      throw error;
    }
    if (updated.length === 0) {
      throw new Error("Kontak outreach tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
    }
  } else {
    if (!input.nama.trim()) throw new Error("Nama usaha wajib diisi.");
    const wa = normalizeWa(input.nomorWa);
    if (!wa) throw new Error("Nomor WhatsApp tidak valid. Isi nomor Indonesia yang benar, contoh 081234567890.");
    try {
      const inserted = asRows(
        await rest(
          "POST",
          "/rest/v1/outreach_contacts",
          {
            nama: input.nama.trim(),
            nomor_wa: wa,
            kategori: input.kategori.trim() || null,
            alamat: input.alamat.trim() || null,
            catatan: input.catatan.trim() || null,
            status: input.status || "belum",
            source: "control-manual",
            sent_count: 0,
          },
          { Prefer: "return=representation" },
        ),
      );
      const row = inserted[0];
      if (!row || !str(row.id)) {
        throw new Error("Kontak outreach baru belum tampil di daftar. Muat ulang daftar untuk memeriksa.");
      }
      input = { ...input, id: str(row.id) };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (/duplicate|unique/i.test(message)) {
        throw new Error("Nomor WhatsApp ini sudah terdaftar di outreach. Cari kontak itu di daftar outreach.");
      }
      throw error;
    }
  }

  const readBack = asRows(
    await rest(
      "GET",
      `/rest/v1/outreach_contacts?id=eq.${encodeURIComponent(str(input.id))}&select=${OUTREACH_SELECT}&limit=1`,
    ),
  );
  const outreach = readBack[0];
  if (!outreach) {
    throw new Error("Kontak outreach tersimpan, tetapi belum tampil di daftar. Muat ulang daftar untuk memeriksa.");
  }
  return { outreach };
}

export async function deleteOutreach(rest: RestFn, id: string): Promise<{ id: string }> {
  const deleted = asRows(
    await rest("DELETE", `/rest/v1/outreach_contacts?id=eq.${encodeURIComponent(id)}`, undefined, {
      Prefer: "return=representation",
    }),
  );
  if (deleted.length === 0) {
    throw new Error("Kontak outreach tidak ditemukan lagi. Muat ulang daftar lalu coba lagi.");
  }
  const readBack = asRows(
    await rest("GET", `/rest/v1/outreach_contacts?id=eq.${encodeURIComponent(id)}&select=id&limit=1`),
  );
  if (readBack.length > 0) {
    throw new Error("Kontak outreach masih tampil di daftar sesudah dihapus. Muat ulang daftar untuk memeriksa.");
  }
  return { id };
}
