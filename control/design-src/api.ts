/* Lapisan API desain Control untuk repo beta.
   Semua data lewat login admin + proxy /api/rest yang sudah aman:
   cookie sesi HttpOnly, token sesi hanya di memori, secret disamarkan
   server-side. CRUD menulis Supabase produksi, bukan simpan lokal. */

import {
  deleteContact as deleteContactWrite,
  deleteOutreach as deleteOutreachWrite,
  parseContactPeople,
  pickContactName,
  saveContact as saveContactWrite,
  saveOutreach as saveOutreachWrite,
  setContactArchived as setContactArchivedWrite,
  type SaveContactInput,
  type SaveOutreachInput,
} from "./contact-write";
import {
  activeCatalogDuplicateCount,
  BLUEPRINT_SYNC_ISSUE_LABEL,
  blueprintCategory,
  blueprintEstimate,
  blueprintImageUrl,
  blueprintSeo,
  normalizeBlueprintSeo,
  type BlueprintSeo,
  blueprintStartTime,
  blueprintPublicKey,
  normalizeBlueprintPackagesForSave,
  normalizeDeletedBlueprintPackages,
  type DeletedBlueprintPackage,
  withCanonicalBlueprintPackageLabels,
  withDeletedBlueprintPackages,
  withoutDeletedBlueprintPackages,
  blueprintSyncIssues,
  publicChapterCount,
  publishableContentError,
  revisionBaseSlug,
  syncCatalogEntries,
  withBlueprintCategory,
  withBlueprintFeatured,
  withBlueprintEstimate,
  type BlueprintEstimate,
  withBlueprintImage,
  withBlueprintSeo,
  withBlueprintStartTime,
} from "./blueprint-sync";
import {
  CLOUDINARY_PROJECT_FOLDERS,
  cloudinaryProjectFolder,
  uploadCloudinary,
  type CloudinaryFolder,
  type CloudinaryProject,
  type CloudinaryStatus,
  type CloudinaryUploadOptions,
  type CloudinaryUploadResult,
} from "./cloudinary";

export type Row = Record<string, unknown>;

export type Bootstrap = {
  ok: boolean;
  authRequired: boolean;
  projectRef: string;
  fetchedAt: string;
  tables: { name: string; label: string; ok: boolean; loaded: boolean; count: number; error: string | null }[];
  data: Record<string, Row[]>;
  /* Unit yang sudah termuat di cache (menu lain belum tentu). */
  loadedUnits: string[];
};

/* ---------- sesi admin ---------- */
let token = "";
let tokenExpiresAt = 0;

export class AuthRequiredError extends Error {
  constructor() {
    super("Masuk dulu dengan kata sandi admin.");
    this.name = "AuthRequiredError";
  }
}

async function refreshToken(force = false): Promise<void> {
  if (!force && token && Date.now() < tokenExpiresAt - 5 * 60_000) return;
  const r = await fetch("/api/token", { credentials: "same-origin", cache: "no-store" });
  if (r.status === 401) {
    token = "";
    tokenExpiresAt = 0;
    throw new AuthRequiredError();
  }
  if (!r.ok) throw new Error(`Sesi admin belum bisa dibuat (HTTP ${r.status}).`);
  const data = (await r.json()) as Row;
  token = String(data.token ?? "");
  tokenExpiresAt = Number(data.expiresAt ?? 0);
  if (!token) throw new Error("Respons sesi admin tidak valid.");
}

/** Masuk admin: kata sandi diteruskan ke /api/login, tidak disimpan.
 *  Cookie sesi HttpOnly tersimpan di browser sampai Keluar supaya refresh
 *  tidak meminta kata sandi lagi. */
async function controlLogin(args: { password: string }): Promise<{ ok: true }> {
  const r = await fetch("/api/login", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: args.password }),
  });
  if (!r.ok) {
    const b = (await r.json().catch(() => ({}))) as Row;
    throw new Error(
      b.error === "server_not_configured"
        ? "Login admin belum dikonfigurasi di server."
        : b.error === "too_many_attempts"
          ? "Terlalu banyak percobaan. Coba lagi nanti."
          : "Kata sandi admin salah.",
    );
  }
  token = "";
  tokenExpiresAt = 0;
  await refreshToken(true);
  return { ok: true };
}

async function controlLogout(_args: Record<string, never>): Promise<{ ok: true }> {
  clearControlCache();
  token = "";
  tokenExpiresAt = 0;
  try {
    await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
  } catch { /* abaikan */ }
  return { ok: true };
}

export async function adminLogout(): Promise<void> {
  await controlLogout({});
  location.reload();
}

/* ---------- proxy REST ---------- */
async function rest(
  method: string,
  path: string,
  data?: unknown,
  headers?: Record<string, string>,
): Promise<unknown> {
  await refreshToken();
  const call = () =>
    fetch("/api/rest", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "x-session-key": token },
      body: JSON.stringify({ method, path, data, headers }),
    });
  let r = await call();
  if (r.status === 401) {
    await refreshToken(true);
    r = await call();
    if (r.status === 401) throw new AuthRequiredError();
  }
  const text = await r.text();
  let parsed: unknown = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text; }
  if (!r.ok) {
    const msg =
      parsed && typeof parsed === "object"
        ? String((parsed as Row).message ?? (parsed as Row).error ?? `HTTP ${r.status}`)
        : `HTTP ${r.status}`;
    const err = new Error(msg) as Error & { status?: number };
    err.status = r.status;
    throw err;
  }
  noteControlWrite(method, path, data, parsed);
  return parsed;
}

const getRows = async (path: string): Promise<Row[]> => {
  const out = await rest("GET", path);
  return Array.isArray(out) ? (out as Row[]) : [];
};

/* ---------- bootstrap ---------- */
const TABLES: { name: string; label: string; select: string; limit: number; order?: string; fallbackSelect?: string }[] = [
  /* Gambar produk kanonis: products.image_url (text, nullable),
     dibaca bersama icon + color sebagai kontrak thumbnail satu
     sumber (kartu katalog Control & mitra). Template kartu dibaca
     dari products.card_template (standar/etalase) dan jenisnya dari
     products.jenis_produk (aplikasi/hardware/layanan) apa adanya.
     fallbackSelect tanpa kolom-kolom baru dipakai bila lingkungan
     belum menjalankan migrasinya, supaya katalog tidak kosong
     hanya karena kolomnya belum ada. */
  { name: "products", label: "Produk", limit: 200, select: "id,app_type,name,tagline,description,price_label,price_before_label,price_status_label,license_price_annual,license_price_lifetime,features,tutorials,icon,color,image_url,logo_url,card_template,jenis_produk,order_index,visible,status,kode_produk,tx_quota,store_url,vercel_url,active,max_users,gate,created_at,updated_at", fallbackSelect: "id,app_type,name,tagline,description,price_label,price_before_label,features,tutorials,icon,color,order_index,visible,status,kode_produk,tx_quota,store_url,vercel_url,active,max_users,gate,created_at,updated_at" },
  { name: "clients", label: "Klien", limit: 500, select: "id,app_type,nama_usaha,nama_pemilik,no_whatsapp,provinsi,kabkota,kecamatan,desa,alamat_detail,first_seen,last_seen,created_at,license_status,license_expires_at,lead_source,status,source,email,notes,verified_at,activated_at,device_type,os,tx_month,tx_used,global_identity_id,user_id,purchase_discount,price_paid,referred_by_code,device_code,unit_id,bukti_url,nama_pembayar" },
  { name: "crm_contacts", label: "Kontak klien & mitra", limit: 500, select: "identity_key,nama,wa,kota,provinsi,kinds,client_id,partner_id,status_klien,status_mitra,tier_mitra,kode_referral,app_type,app_types,nilai_klien,last_seen,global_identity_id" },
  { name: "global_identities", label: "Akun Kasol", limit: 500, select: "id,phone_e164,display_name,avatar_url,provinsi,kabkota,kecamatan,desa,alamat_detail,status,created_at" },
  { name: "profiles", label: "Profil", limit: 500, select: "id,name,phone,phone_e164,avatar_url,global_identity_id" },
  { name: "licenses", label: "Lisensi", limit: 500, select: "id,global_identity_id,product_id,app_type,outlet_ref,source_client_id,plan,status,expires_at,tx_month,tx_used,transfer_count,created_at" },
  { name: "license_devices", label: "Perangkat lisensi", limit: 500, select: "id,license_id,device_code,device_label,status,activated_at,last_seen" },
  { name: "app_outlets", label: "Outlet aplikasi", limit: 500, select: "id,nama,owner_gid,status" },
  { name: "app_memberships", label: "Peran aplikasi", limit: 500, select: "id,global_identity_id,app_key,role,outlet_ref,status,expires_at,created_at" },
  { name: "license_codes", label: "Kode lisensi/diskon", limit: 500, select: "id,kind,app_type,owner_partner_id,owner_client_id,owner_unit_id,global_identity_id,discount_type,discount_value,max_discount,min_purchase,discount_max_uses,discount_used_count,grant_plan,redeem_max_uses,redeem_used_count,status,expires_at,notes,price_paid,created_at" },
  { name: "code_redemptions", label: "Pemakaian kode", limit: 500, select: "id,channel,app_type,discount_value,status,created_at,referee_name,referee_city,referrer_partner_id,referrer_client_id" },
  { name: "referral_partners", label: "Mitra", limit: 500, select: "id,code,app_type,global_identity_id,client_id,nama,no_whatsapp,email,kota,provinsi,status,tier,notes,approved_at,created_at,produk_interest,registered_via,is_mitra,mitra_since" },
  { name: "referral_items", label: "Item referral", limit: 1000, select: "id,owner_gid,referral_code,buyer_gid,app_type,order_ref,item_ref,item_price,verified_at,period_month,status,is_test" },
  { name: "referral_wallets", label: "Dompet mitra", limit: 500, select: "id,partner_id,client_id,app_type,points_balance,points_pending,points_earned,rupiah_balance,withdrawable,created_at,updated_at" },
  { name: "payout_requests", label: "Pencairan mitra", limit: 200, select: "id,wallet_id,partner_id,client_id,amount_rupiah,payout_type,bank_name,status,admin_note,processed_at,paid_at,created_at" },
  { name: "crm_whatsapp_messages", label: "Riwayat WA klien", limit: 200, select: "id,client_id,partner_id,contact_type,phone_e164,message_text,source,opened_whatsapp,created_at" },
  { name: "outreach_contacts", label: "Outreach", limit: 1000, select: "id,nama,alamat,kategori,nomor_wa,status,catatan,sent_count,last_contact_at,source,created_at,updated_at" },
  { name: "outreach_whatsapp_messages", label: "Riwayat WA outreach", limit: 200, select: "id,outreach_contact_id,phone_e164,message_text,source,opened_whatsapp,created_at" },
  { name: "masjid_sites", label: "Situs masjid", limit: 200, select: "id,outlet_ref,slug,nama,status,created_at,updated_at" },
  { name: "ide_bisnis_orders", label: "Pesanan Ide Bisnis", limit: 200, select: "id,created_at,updated_at,global_identity_id,buyer_name,buyer_wa,blueprint_key,blueprint_slug,package_key,bundle_app,amount,payment_method,referral_code,note,status,proof_path,proof_uploaded_at,verified_at,promo_code,promo_discount,amount_before_discount,referral_fee,referral_tier_pct,referral_sale_no,referral_ready_at,referral_paid_at" },
  { name: "product_requests", label: "Request katalog mitra", limit: 500, select: "id,jenis,nama_kebutuhan,cerita,nama,whatsapp,anggaran,kode_referral,status,created_at,updated_at" },
  /* Pemantauan pembagian produk/blueprint: satu sumber kejadian
     Supabase untuk semua aplikasi. Aplikasi pencatat menulis lewat
     RPC record_product_share; Control hanya membaca lewat proxy
     admin. Kontrak: docs/18-pemantauan-pembagian.md. */
  { name: "product_share_events", label: "Pembagian produk & blueprint", limit: 5000, order: "created_at.desc", select: "id,event_id,item_type,item_slug,item_name,sharer_gid,sharer_name,referral_code,channel,device_type,os_name,browser_name,source_app,created_at" },
  { name: "ide_bisnis_promos", label: "Promo Ide Bisnis", limit: 200, select: "id,code,description,discount_type,discount_value,max_discount,min_amount,starts_at,ends_at,quota,per_account_limit,used_count,active,blueprint_keys,package_keys,created_at,updated_at" },
  { name: "ide_bisnis_cms_documents", label: "CMS blueprint", limit: 100, select: "id,slug,title,status,meta,created_at,updated_at" },
  { name: "agent_tasks", label: "Tugas Agent AI", limit: 200, select: "id,agent,tipe,status,priority,attempts,max_attempts,last_error,claimed_at,finished_at,created_at,updated_at" },
  { name: "agent_outputs", label: "Draft Agent AI", limit: 200, select: "id,task_id,agent,jenis,ref_table,judul,isi,model,status,review_note,reviewed_at,created_at,updated_at" },
  { name: "social_posts", label: "Antrian posting Grow Up", limit: 200, select: "*" },
  { name: "content_materials", label: "Bank materi", limit: 200, select: "id,kategori,judul,platform,dipakai,created_at" },
  /* Kata kunci riset Grow Up (pencari kerja sampingan): dibaca tab
     Grow Up lewat proxy admin, berkelompok per kategori riset.
     RLS tanpa policy publik; hanya service_role proxy yang membaca.
     Migrasi: docs/grow-up-kata-kunci-riset.migration.sql. */
  { name: "grow_up_research_keywords", label: "Kata kunci riset Grow Up", limit: 500, select: "id,kategori,frasa,sumber,tanggal_riset,aktif,catatan,created_at,updated_at" },
  /* Penanda sudah dibalas per entri pencari kerja Grow Up, kunci
     link postingan. Tanpa baris = belum dibalas. RLS tanpa policy
     publik; hanya proxy admin. Migrasi:
     docs/grow-up-status-eksekusi.migration.sql. */
  { name: "grow_up_job_seeker_status", label: "Penanda pencari kerja Grow Up", limit: 1000, select: "link,status,marked_via,marked_at,catatan,created_at,updated_at" },
  { name: "employees", label: "Pegawai", limit: 200, select: "*" },
  { name: "job_openings", label: "Lowongan", limit: 200, select: "*" },
  { name: "job_candidates", label: "Kandidat", limit: 200, select: "*" },
  { name: "contact_inbox_messages", label: "Pesan masuk", limit: 200, select: "*" },
  { name: "hardware_stock", label: "Stok hardware", limit: 200, select: "*" },
  { name: "hardware_units", label: "Unit hardware", limit: 200, select: "*" },
  { name: "service_schedules", label: "Jadwal jasa", limit: 200, select: "*" },
  { name: "service_bookings", label: "Pemesanan jasa", limit: 200, select: "*" },
  { name: "finance_transactions", label: "Transaksi keuangan", limit: 500, select: "*" },
  { name: "admin_notifications", label: "Notifikasi admin", limit: 200, select: "*" },
  { name: "sync_status", label: "Status sinkronisasi", limit: 100, select: "*" },
  { name: "help_articles", label: "Artikel bantuan", limit: 200, select: "*" },
  { name: "site_content", label: "Konten Web", limit: 100, select: "key,value,updated_at" },
  { name: "settings", label: "Pengaturan", limit: 100, select: "key,value,updated_at" },
];

/* Samakan bentuk data server dengan yang dibaca desain:
   - settings ai_providers/bank_info/qris_url: penanda configured
   - promo: name/status dari code/active
   - pegawai/kandidat/pesan: alias nama Indonesia untuk tampilan desain */
function normalize(table: string, rowsIn: Row[]): Row[] {
  if (table === "settings") {
    return rowsIn.map((row) => {
      const value = row.value;
      if (row.key === "ai_providers" && Array.isArray(value)) {
        return {
          ...row,
          value: value.map((p) => {
            const prov = (p ?? {}) as Row;
            // Pertahanan berlapis: apiKey mentah tidak pernah disimpan
            // di state browser, walau server lama/mirror mengirimnya.
            const { apiKey: _rawKey, apiKeys: rawKeys, ...safe } = prov;
            const apiKeys = (Array.isArray(rawKeys) ? rawKeys : []).map((entry) => {
              const keyRow = (entry ?? {}) as Row;
              const { key: _rawEntryKey, apiKey: _rawEntryApiKey, ...safeKey } = keyRow;
              return {
                ...safeKey,
                apiKeyConfigured: keyRow.apiKeySet === true || Boolean(keyRow.apiKeyMasked),
                apiKeyMasked: keyRow.apiKeyMasked ?? "",
              };
            });
            return {
              ...safe,
              apiKeys,
              apiKeyConfigured: prov.apiKeySet === true || Boolean(prov.apiKeyMasked) || apiKeys.length > 0,
              apiKeyMasked: prov.apiKeyMasked ?? apiKeys[0]?.apiKeyMasked ?? "",
            };
          }),
        };
      }
      if (row.key === "bank_info" && value && typeof value === "object" && !Array.isArray(value)) {
        const bank = value as Row;
        const rawAccounts = Array.isArray(bank.accounts) ? bank.accounts : null;
        const accounts = (rawAccounts ?? (
          bank.bank || bank.account_name || bank.account_number_masked
            ? [{
                id: "utama",
                bank: bank.bank,
                account_name: bank.account_name,
                account_number_masked: bank.account_number_masked,
                account_number_set: bank.account_number_set,
              }]
            : []
        )).map((raw, i) => {
          const account = (raw ?? {}) as Row;
          // Pertahanan berlapis: nomor utuh tidak disimpan di browser.
          const { account_number: _rawNumber, accountNumber: _rawNumberAlias, ...safe } = account;
          return {
            ...safe,
            id: String(account.id || `rekening-${i + 1}`),
            bank: String(account.bank ?? ""),
            account_name: String(account.account_name ?? account.accountName ?? ""),
            account_number_masked: String(account.account_number_masked ?? ""),
            account_number_set:
              account.account_number_set === true || Boolean(account.account_number_masked),
          };
        });
        const first = accounts[0];
        return {
          ...row,
          value: {
            accounts,
            bank: first?.bank ?? "",
            account_name: first?.account_name ?? "",
            account_number_masked: first?.account_number_masked ?? "",
            account_number_set: first?.account_number_set === true,
            configured: accounts.length > 0,
          },
        };
      }
      if (row.key === "qris_url" && value && typeof value === "object" && !Array.isArray(value)) {
        const qris = value as Row;
        return { ...row, value: { ...qris, configured: Boolean(qris.url) } };
      }
      return row;
    });
  }
  if (table === "ide_bisnis_orders") {
    // Path bukti pembayaran privat tidak disimpan di klien; cukup
    // penanda ada/tidak. Gambarnya dibuka lewat orderPaymentProof.
    return rowsIn.map((r) => {
      const { proof_path, ...rest } = r;
      return {
        ...rest,
        has_proof:
          r.has_proof === true || Boolean(proof_path) || Boolean(r.proof_uploaded_at),
      };
    });
  }
  if (table === "clients") {
    // Path foto bukti pembayaran aplikasi privat tidak disimpan di
    // klien; cukup penanda ada/tidak. Gambarnya dibuka lewat
    // clientPaymentProof (signed URL).
    return rowsIn.map((r) => {
      const { bukti_url, ...rest } = r;
      return { ...rest, has_proof: r.has_proof === true || Boolean(bukti_url) };
    });
  }
  if (table === "ide_bisnis_promos") {
    return rowsIn.map((r) => ({
      ...r,
      name: r.code,
      status: r.active === true ? "aktif" : "nonaktif",
      discount_type: r.discount_type === "fixed" ? "nominal" : r.discount_type,
    }));
  }
  if (table === "license_codes") {
    return rowsIn.map((r) => ({
      ...r,
      discount_type: r.discount_type === "fixed" ? "nominal" : r.discount_type,
      status: r.status === "active" ? "aktif"
        : r.status === "inactive" ? "nonaktif"
        : r.status === "expired" ? "kedaluwarsa" : r.status,
    }));
  }
  if (table === "employees") {
    return rowsIn.map((r) => ({
      ...r,
      nama: r.name, jabatan: r.role, peran: r.role, no_whatsapp: r.wa,
      tanggal_mulai: r.joined_at, catatan: r.note,
    }));
  }
  if (table === "job_openings") {
    return rowsIn.map((r) => ({
      ...r,
      judul: r.title, lokasi: r.location, tipe: r.employment_type,
      deskripsi: r.description, syarat: r.requirements,
      batas_tanggal: typeof r.closes_at === "string" ? r.closes_at.slice(0, 10) : r.closes_at,
      status: r.status === "tayang" ? "dibuka" : r.status,
    }));
  }
  if (table === "job_candidates") {
    return rowsIn.map((r) => ({
      ...r, nama: r.name, no_whatsapp: r.wa, catatan: r.note,
    }));
  }
  if (table === "contact_inbox_messages") {
    return rowsIn.map((r) => ({
      ...r,
      nama: r.name, subjek: r.subject, pesan: r.message,
      sumber: r.source, no_whatsapp: r.contact,
      status: r.status === "dibalas" ? "ditindaklanjuti" : r.status,
    }));
  }
  return rowsIn;
}


function normalizeContactNames(data: Record<string, Row[]>): void {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  /* Sumber daftar Klien & Mitra sama dengan kartu klien detail produk:
     baris clients + referral_partners (view crm_contacts), foto dan
     alamat dari profil/identitas global Akun Kasol. Dinamis semua. */
  const contacts = [...(data.crm_contacts ?? [])];
  const identityById = new Map<string, Row>();
  const identityName = new Map<string, string>();
  const identityAvatar = new Map<string, string>();
  for (const g of data.global_identities ?? []) {
    if (text(g.id)) identityById.set(text(g.id), g);
    if (text(g.id) && text(g.display_name)) identityName.set(text(g.id), text(g.display_name));
    if (text(g.id) && text(g.avatar_url)) identityAvatar.set(text(g.id), text(g.avatar_url));
  }
  const profileAvatar = new Map<string, string>();
  for (const pr of data.profiles ?? []) {
    if (text(pr.global_identity_id) && text(pr.avatar_url) && !profileAvatar.has(text(pr.global_identity_id))) {
      profileAvatar.set(text(pr.global_identity_id), text(pr.avatar_url));
    }
  }
  /* Semua pemilik lisensi tanpa baris klien tampil sebagai klien dari
     profilnya, kecuali pemilik platform berakhiran 3336. Pemilik bisa
     dari identitas lisensi atau pemilik outlet-nya. */
  const outletOwner = new Map<string, string>();
  for (const o of data.app_outlets ?? []) {
    if (text(o.id) && text(o.owner_gid)) outletOwner.set(text(o.id), text(o.owner_gid));
  }
  for (const l of data.licenses ?? []) {
    const gid = text(l.global_identity_id) || outletOwner.get(text(l.outlet_ref)) || "";
    const g = identityById.get(gid);
    if (!g || text(g.phone_e164).endsWith("3336")) continue;
    const idx = contacts.findIndex((c) => text(c.global_identity_id) === gid);
    if (idx >= 0) {
      const c = contacts[idx];
      const kinds = Array.isArray(c.kinds) ? [...c.kinds] : [];
      if (!kinds.includes("klien")) kinds.push("klien");
      const appTypes = Array.isArray(c.app_types) ? [...c.app_types] : [];
      if (text(l.app_type) && !appTypes.includes(text(l.app_type))) appTypes.push(text(l.app_type));
      contacts[idx] = { ...c, kinds, app_types: appTypes,
        status_klien: text(c.status_klien) || text(l.status) };
      continue;
    }
    contacts.push({
      identity_key: `akun-${gid}`, nama: text(g.display_name), wa: text(g.phone_e164),
      kinds: ["klien"], client_id: null, partner_id: null,
      status_klien: text(l.status), status_mitra: null, tier_mitra: null,
      kode_referral: null, app_type: text(l.app_type),
      app_types: text(l.app_type) ? [text(l.app_type)] : [],
      global_identity_id: gid,
    });
  }
  if (contacts.length === 0) { data.crm_contacts = contacts; return; }
  const partnerById = new Map<string, Row>();
  const partnerByIdentity = new Map<string, Row>();
  for (const p of data.referral_partners ?? []) {
    if (text(p.id)) partnerById.set(text(p.id), p);
    if (text(p.global_identity_id) && !partnerByIdentity.has(text(p.global_identity_id))) {
      partnerByIdentity.set(text(p.global_identity_id), p);
    }
  }
  const clientById = new Map<string, Row>();
  const clientsByIdentity = new Map<string, Row[]>();
  for (const c of data.clients ?? []) {
    if (text(c.id)) clientById.set(text(c.id), c);
    const gid = text(c.global_identity_id);
    if (gid) clientsByIdentity.set(gid, [...(clientsByIdentity.get(gid) ?? []), c]);
  }
  data.crm_contacts = contacts.map((contact) => {
    const gid = text(contact.global_identity_id);
    const partner =
      partnerById.get(text(contact.partner_id)) ??
      (gid ? partnerByIdentity.get(gid) : undefined);
    const ownClients = [
      ...(clientById.get(text(contact.client_id)) ? [clientById.get(text(contact.client_id)) as Row] : []),
      ...(gid ? (clientsByIdentity.get(gid) ?? []) : []),
    ];
    const businessSet = new Set(
      ownClients.map((c) => text(c.nama_usaha).toLowerCase()).filter(Boolean),
    );
    const ownerName =
      ownClients
        .map((c) => text(c.nama_pemilik))
        .find((name) => name && !businessSet.has(name.toLowerCase())) ?? "";
    const g = gid ? identityById.get(gid) : undefined;
    const pickAddr = (k: string) =>
      ownClients.map((c) => text(c[k])).find(Boolean) || text(g?.[k]);
    const alamat = [pickAddr("alamat_detail"), pickAddr("desa"), pickAddr("kecamatan"),
      pickAddr("kabkota") || text(contact.kota) || text(partner?.kota),
      pickAddr("provinsi") || text(contact.provinsi) || text(partner?.provinsi)]
      .filter(Boolean).join(", ");
    return {
      ...contact,
      avatar_url: gid ? identityAvatar.get(gid) || profileAvatar.get(gid) || "" : "",
      alamat,
      kota: pickAddr("kabkota") || text(contact.kota) || text(partner?.kota),
      provinsi: pickAddr("provinsi") || text(contact.provinsi) || text(partner?.provinsi),
      nama: pickContactName({
        identityName: gid ? identityName.get(gid) : "",
        partnerName: partner?.nama,
        ownerName,
        viewName: contact.nama,
        businessNames: ownClients.map((c) => c.nama_usaha),
      }),
    };
  });
}

function attachContactPeople(data: Record<string, Row[]>): void {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const stripNotes = (rows: Row[] | undefined) => {
    const byId = new Map<string, ReturnType<typeof parseContactPeople>>();
    if (!rows) return byId;
    for (const row of rows) {
      const parsed = parseContactPeople(row.notes);
      if (text(row.id)) byId.set(text(row.id), parsed);
      row.notes = parsed.catatan || null;
    }
    return byId;
  };
  const clientPeople = stripNotes(data.clients);
  const partnerPeople = stripNotes(data.referral_partners);
  const contacts = data.crm_contacts ?? [];
  data.crm_contacts = contacts.map((contact) => {
    const fromClient = clientPeople.get(text(contact.client_id))?.people;
    const people =
      fromClient && (fromClient.statusUtama || fromClient.kontak.length > 0)
        ? fromClient
        : (partnerPeople.get(text(contact.partner_id))?.people ?? {
            statusUtama: "",
            kontak: [],
          });
    return {
      ...contact,
      status_kontak_utama: people.statusUtama,
      kontak_tambahan: people.kontak,
    };
  });
}

/* ---------- bootstrap per menu (hemat egress) ----------
   Dulu bootstrap menarik 44 tabel utuh (termasuk semua blob
   site_content + settings) setiap buka halaman dan setiap simpan.
   Sekarang data dimuat per UNIT: satu tabel, satu grup key
   site_content/settings, atau satu key saja. Menu hanya menarik
   unit yang dibutuhkannya (MENU_UNITS di bawah, termasuk kebutuhan
   modal/tab di menu itu); unit yang sudah termuat disimpan di cache
   memori dan dipakai bersama antar menu, jadi pindah menu tidak
   menarik ulang data yang sudah ada.

   Sesudah simpan, refresh hanya menarik unit yang berubah:
   - tulisan lewat rest() menandai unit terkait sebagai kotor
     (noteControlWrite), refresh berikutnya hanya menarik unit
     kotor yang sudah pernah termuat;
   - simpan site_content/settings memperbarui cache lokal dari nilai
     yang baru saja tersimpan (server tidak mengubah nilai itu,
     kecuali key secret ai_providers/bank_info/qris_url yang
     digabung+disamarkan server — key itu ditarik ulang per key);
   - dokumen CMS blueprint ditarik ulang per slug, bukan 86 dokumen.
   Blob besar (artikel, ide_bisnis_catalog, ide_bisnis_cms_*,
   kalkulatorLayanan, mesin_artikel) tidak ikut bootstrap umum:
   artikel/kalkulator hanya di Konten Web, katalog+terbitan blueprint
   hanya di Katalog, mesin_artikel tidak pernah ditarik bootstrap
   (panel Mesin Artikel membaca lewat endpointnya sendiri). */

const SLIM_SELECTS: Record<string, string> = {
  /* Analitik hanya menghitung baris/status tabel-tabel ini; isi
     lengkapnya ditarik saat menu pemiliknya dibuka. */
  agent_outputs: "id,status",
  ide_bisnis_cms_documents: "id,slug,title,status,created_at,updated_at",
  content_materials: "id",
  social_posts: "id",
  contact_inbox_messages: "id",
  code_redemptions: "id",
  admin_notifications: "id,is_read",
  /* Analitik hanya membaca kolom ini (KPI/tren/aktivitas/badge);
     menu pemilik tabel menarik kolom lengkapnya (rank naik). */
  products: "id,status,visible,active",
  clients: "id,app_type,nama_usaha,nama_pemilik,kabkota,provinsi,created_at,license_status,status,price_paid",
  licenses: "id,app_type,plan,status,created_at",
  license_devices: "id,last_seen",
  ide_bisnis_orders: "id,created_at,buyer_name,blueprint_slug,package_key,amount,payment_method,status,referral_fee",
  outreach_contacts: "id,status,kategori",
  referral_partners: "id,status,tier,is_mitra",
  payout_requests: "id,amount_rupiah,status,created_at",
  global_identities: "id,created_at",
  referral_items: "id,app_type,is_test",
  product_requests: "id,status,nama_kebutuhan,nama",
};

const SITE_GROUPS: Record<string, string[]> = {
  katalog: ["hardware", "services", "ide_bisnis_catalog"],
  konten: [
    "artikel", "cities", "cityInfo", "downloadCenter", "ide_bisnis_catalog",
    "hardware", "projects", "testimonials", "paketanJasa", "kalkulatorLayanan",
    "services", "layananWebapp", "layananJasaDigital", "site", "about",
    "visiMisi", "rekrutmen", "apps", "portal", "founderSlots", "pulseEvents",
  ],
  pengaturan: ["site", "legal_documents"],
};

const SETTINGS_GROUPS: Record<string, string[]> = {
  agent: [
    "agent_config", "runner_heartbeat", "ai_providers",
    "mitra_assistant_config", "ide_bisnis_assistant_config",
  ],
  pengaturan: [
    "biz_info", "bank_info", "qris_url", "owner_photo", "hero_photo",
    "company_contact", "ai_providers", "referral_config", "agent_config",
  ],
};

/* Key site_content yang sudah punya modul pengelola (cermin daftar
   KoleksiTanpaModulCard di App.tsx): menu Status Data hanya menarik
   nilai key DI LUAR daftar ini, bukan semua blob. */
const SITE_KEYS_WITH_MODULE = new Set([
  "legal_documents", "artikel", "cities", "cityInfo", "downloadCenter",
  "hardware", "ide_bisnis_catalog", "services", "testimonials", "projects",
  "apps", "portal", "about", "visiMisi", "rekrutmen", "layananWebapp",
  "layananJasaDigital", "site", "founderSlots", "pulseEvents", "paketanJasa",
  "kalkulatorLayanan",
]);

/* Peta menu -> unit. Isi = tabel yang dibaca layar menu itu sendiri
   PLUS modal/tab yang dibuka dari menu itu (detail produk/kontak/
   pesanan, tab Promo & Referral, analitik per produk, editor
   blueprint), supaya modal tidak pernah tampil kosong karena
   tabelnya belum dimuat. Badge sidebar (pesanan menunggu, draft
   Agent AI, request baru, notifikasi) ikut scope awal Analitik dan
   sesudah itu hidup dari cache bersama. */
const MENU_UNITS: Record<string, string[]> = {
  analitik: [
    "products@ringkas", "clients@ringkas", "licenses@ringkas",
    "license_devices@ringkas", "ide_bisnis_orders@ringkas",
    "outreach_contacts@ringkas", "referral_partners@ringkas",
    "payout_requests@ringkas", "global_identities@ringkas",
    "referral_items@ringkas", "product_requests@ringkas",
    "agent_outputs@ringkas", "ide_bisnis_cms_documents@ringkas",
    "code_redemptions@ringkas", "content_materials@ringkas",
    "social_posts@ringkas", "contact_inbox_messages@ringkas",
    "admin_notifications@ringkas", "settings:ai_providers",
  ],
  katalog: [
    "products", "clients", "crm_contacts", "global_identities", "profiles",
    "licenses", "license_devices", "app_outlets", "masjid_sites",
    "ide_bisnis_orders", "ide_bisnis_promos", "license_codes",
    "code_redemptions", "referral_partners", "referral_items",
    "product_requests", "product_share_events", "ide_bisnis_cms_documents",
    "site-group:katalog", "site-group:ide-cms-public",
    "settings:referral_config",
    /* Tab Demo menurunkan harga kartu dari paketanJasa (satu sumber);
       key ini saja, bukan seluruh grup konten. */
    "site:paketanJasa",
  ],
  klien: [
    "crm_contacts", "clients", "referral_partners", "global_identities",
    "profiles", "licenses", "license_devices", "app_outlets",
    "app_memberships", "products", "ide_bisnis_orders", "outreach_contacts",
    "outreach_whatsapp_messages", "crm_whatsapp_messages", "license_codes",
    "code_redemptions", "payout_requests", "referral_items",
    "referral_wallets", "settings:prospek",
  ],
  laporan: [
    "clients", "referral_partners", "ide_bisnis_orders", "license_codes",
    "code_redemptions", "payout_requests", "referral_items",
    "referral_wallets",
  ],
  pembagian: ["product_share_events", "global_identities", "referral_partners"],
  notifikasi: [
    "admin_notifications", "product_requests", "clients", "referral_partners",
  ],
  agent: [
    "agent_outputs", "agent_tasks", "content_materials", "settings-group:agent",
  ],
  pegawai: ["employees", "job_openings", "job_candidates"],
  kontak: [
    "contact_inbox_messages", "crm_whatsapp_messages",
    "outreach_whatsapp_messages",
  ],
  konten: [
    "products", "site-group:konten", "settings:ai_providers",
    "settings:booking_demo",
  ],
  seo: [],
  growup: [
    "social_posts", "content_materials", "grow_up_research_keywords",
    "grow_up_job_seeker_status",
  ],
  pengaturan: ["settings-group:pengaturan", "site-group:pengaturan"],
  sinkronisasi: ["site-group:sinkronisasi"],
  bantuan: [],
  search: [
    "products", "crm_contacts", "clients", "referral_partners",
    "global_identities", "profiles", "licenses", "app_outlets",
    "outreach_contacts", "outreach_whatsapp_messages", "ide_bisnis_orders",
  ],
};

export const controlMenuUnits = (scope: string): string[] =>
  MENU_UNITS[scope] ?? MENU_UNITS.analitik!;

type TableCacheEntry = {
  rows: Row[];
  rank: number;
  ok: boolean;
  error: string | null;
};
/* placeholder = baris penanda Status Data (key + updated_at saja,
   tanpa value): key-nya dikenal ada, tapi nilainya BELUM termuat,
   jadi unit key itu tidak boleh dianggap termuat. */
type KeyCacheEntry = { row: Row; fetchedAt: number; placeholder?: boolean };

const tableCache = new Map<string, TableCacheEntry>();
const siteKeyCache = new Map<string, KeyCacheEntry>();
const settingsKeyCache = new Map<string, KeyCacheEntry>();
const loadedUnits = new Set<string>();
const dirtyUnits = new Set<string>();
const unitErrors = new Map<string, string>();
const inFlightUnits = new Map<string, Promise<void>>();
let lastFetchedAt = "";

export function markControlDirty(units: string[]): void {
  for (const unit of units) dirtyUnits.add(unit);
}

/** Muat ulang manual ("Muat ulang data"): semua data yang sudah
    pernah termuat ditarik segar, tapi tiap data hanya SEKALI:
    tabel berpasangan ringkas+lengkap cukup lengkapnya, key yang
    sudah tercakup grup tidak ditarik per key lagi, dan grup yang
    isinya sudah tercakup grup lain (mis. katalog di dalam konten,
    termasuk ide_bisnis_catalog) tidak ditarik ulang. Ini
    satu-satunya jalur yang menarik ulang banyak unit, dan hanya
    atas klik pengguna. */
export function markAllControlDirty(): void {
  for (const unit of canonicalReloadUnits([...loadedUnits])) {
    dirtyUnits.add(unit);
  }
}

function clearControlCache(): void {
  tableCache.clear();
  siteKeyCache.clear();
  settingsKeyCache.clear();
  loadedUnits.clear();
  dirtyUnits.clear();
  unitErrors.clear();
  lastFetchedAt = "";
}

const unitRank = (unit: string): number => (unit.endsWith("@ringkas") ? 1 : 2);
const unitTable = (unit: string): string => unit.split("@")[0]!;
const isKeyUnit = (unit: string): boolean =>
  unit.startsWith("site:") || unit.startsWith("settings:");
const isGroupUnit = (unit: string): boolean =>
  unit.startsWith("site-group:") || unit.startsWith("settings-group:");

/* Unit key yang dicakup satu grup biasa; null untuk grup khusus
   (ide-cms-public/sinkronisasi) yang cakupannya dinamis. */
function groupKeyUnits(unit: string): string[] | null {
  if (unit.startsWith("site-group:")) {
    const keys = SITE_GROUPS[unit.slice(11)];
    return keys ? keys.map((k) => `site:${k}`) : null;
  }
  if (unit.startsWith("settings-group:")) {
    const keys = SETTINGS_GROUPS[unit.slice(15)];
    return keys ? keys.map((k) => `settings:${k}`) : null;
  }
  return null;
}

/* Apakah tarikan grup ini sekaligus menyegarkan unit key tersebut? */
function keyUnitCoveredByGroup(keyUnit: string, groupUnit: string): boolean {
  const covered = groupKeyUnits(groupUnit);
  if (covered) return covered.includes(keyUnit);
  if (groupUnit === "site-group:ide-cms-public") {
    return keyUnit.startsWith("site:ide_bisnis_cms_");
  }
  if (groupUnit === "site-group:sinkronisasi") {
    /* Status Data hanya menarik nilai koleksi tanpa modul; key
       bermodul (artikel dll) tidak ikut segar dari grup ini. */
    if (!keyUnit.startsWith("site:")) return false;
    const key = keyUnit.slice(5);
    return !SITE_KEYS_WITH_MODULE.has(key) && !key.startsWith("ide_bisnis_cms_");
  }
  return false;
}

/* Daftar unit minimal yang menyegarkan semua data dari unit-unit
   termuat: rank tertinggi per tabel, grup yang tidak tercakup grup
   lain, dan key yang tidak tercakup grup terpilih. Dokumen CMS per
   slug + tabel ringkas diganti tarikan tabel lengkap sekali, supaya
   meta dokumen tidak hilang tertimpa baris ringkas. */
function canonicalReloadUnits(units: string[]): string[] {
  const tables = new Map<string, string>();
  const slugs: string[] = [];
  const groups: string[] = [];
  const keys: string[] = [];
  for (const unit of units) {
    if (unit.includes("@slug:")) slugs.push(unit);
    else if (isGroupUnit(unit)) groups.push(unit);
    else if (isKeyUnit(unit)) keys.push(unit);
    else {
      const table = unitTable(unit);
      const current = tables.get(table);
      if (!current || unitRank(unit) > unitRank(current)) tables.set(table, unit);
    }
  }
  const cmsUnit = tables.get("ide_bisnis_cms_documents");
  if (slugs.length && cmsUnit === "ide_bisnis_cms_documents@ringkas") {
    tables.set("ide_bisnis_cms_documents", "ide_bisnis_cms_documents");
    slugs.length = 0;
  } else if (cmsUnit === "ide_bisnis_cms_documents") {
    slugs.length = 0;
  }
  const keptGroups: string[] = [];
  const coveredKeys = new Set<string>();
  const sortedGroups = [...groups].sort(
    (a, b) =>
      (groupKeyUnits(b)?.length ?? Number.MAX_SAFE_INTEGER) -
      (groupKeyUnits(a)?.length ?? Number.MAX_SAFE_INTEGER),
  );
  for (const group of sortedGroups) {
    const covered = groupKeyUnits(group);
    if (!covered) {
      keptGroups.push(group);
      continue;
    }
    if (covered.every((k) => coveredKeys.has(k))) continue;
    keptGroups.push(group);
    for (const k of covered) coveredKeys.add(k);
  }
  const keptKeys = keys.filter(
    (k) => !keptGroups.some((g) => keyUnitCoveredByGroup(k, g)),
  );
  return [...tables.values(), ...slugs, ...keptGroups, ...keptKeys];
}

function keyCacheHasValue(
  cache: Map<string, KeyCacheEntry>,
  key: string,
): boolean {
  const entry = cache.get(key);
  return Boolean(entry && !entry.placeholder && "value" in entry.row);
}

function unitAlreadyLoaded(unit: string): boolean {
  if (loadedUnits.has(unit)) return true;
  if (unit.startsWith("site:")) return keyCacheHasValue(siteKeyCache, unit.slice(5));
  if (unit.startsWith("settings:")) {
    return keyCacheHasValue(settingsKeyCache, unit.slice(9));
  }
  if (isGroupUnit(unit)) {
    const covered = groupKeyUnits(unit);
    return Boolean(
      covered && covered.length > 0 && covered.every((k) => unitAlreadyLoaded(k)),
    );
  }
  if (unit.includes("@slug:")) {
    /* Dokumen per slug hanya termuat bila tabel lengkapnya ada
       (baris ringkas tidak membawa meta dokumen). */
    return (tableCache.get(unitTable(unit))?.rank ?? 0) >= 2;
  }
  const entry = tableCache.get(unitTable(unit));
  return Boolean(entry && entry.rank >= unitRank(unit));
}

/* Catat unit yang datanya sudah ada di cache sebagai termuat,
   termasuk unit tersiratnya (key di dalam grup, ringkas di dalam
   lengkap). Tanpa ini gerbang render menu hanya melihat nama unit
   persis dan bisa macet di spinner padahal datanya sudah ada
   (mis. referral_config termuat lewat grup Pengaturan, lalu menu
   Katalog meminta settings:referral_config). */
function recordImpliedLoaded(unit: string): void {
  if (!unitAlreadyLoaded(unit)) return;
  loadedUnits.add(unit);
  const covered = groupKeyUnits(unit);
  if (covered) {
    for (const k of covered) loadedUnits.add(k);
  } else if (!isKeyUnit(unit) && !unit.includes("@slug:") && unitRank(unit) === 2) {
    loadedUnits.add(`${unitTable(unit)}@ringkas`);
  }
}

async function fetchTableUnit(unit: string): Promise<void> {
  const table = unitTable(unit);
  const spec = TABLES.find((t) => t.name === table);
  if (!spec) return;
  const rank = unitRank(unit);
  const existing = tableCache.get(table);
  /* Tarikan ringkas tidak pernah menimpa data lengkap yang sudah
     ada, kotor atau tidak: data lengkap adalah superset ringkas,
     kesegarannya dijaga tarikan lengkapnya sendiri. */
  if (existing && existing.rank > rank) {
    loadedUnits.add(unit);
    dirtyUnits.delete(unit);
    return;
  }
  const select = rank === 1 ? (SLIM_SELECTS[table] ?? spec.select) : spec.select;
  const pathFor = (sel: string) =>
    `/rest/v1/${table}?select=${encodeURIComponent(sel)}${spec.order ? `&order=${encodeURIComponent(spec.order)}` : ""}&limit=${spec.limit}`;
  try {
    let rowsIn: Row[];
    try {
      rowsIn = await getRows(pathFor(select));
    } catch (e) {
      /* Kolom baru belum ada di lingkungan ini (mis. image_url
         sebelum migrasi): baca ulang tanpa kolom itu. Error
         lain tetap dilempar apa adanya. */
      const msg = e instanceof Error ? e.message : "";
      if (!spec.fallbackSelect || rank === 1 || !/image_url|logo_url|price_status_label|card_template|jenis_produk|column|schema cache/i.test(msg)) throw e;
      rowsIn = await getRows(pathFor(spec.fallbackSelect));
    }
    const current = tableCache.get(table);
    if (current && current.rank > rank) {
      /* Balapan antar tarikan: data lengkap mendarat duluan,
         respons ringkas yang lambat dibuang, bukan menimpa. */
    } else {
      let rows = normalize(table, rowsIn);
      if (rank === 1 && current) {
        /* Baris lama bisa membawa kolom lengkap per baris (meta
           dokumen CMS dari tarikan per slug); pertahankan kolom itu
           di bawah nilai ringkas yang baru. */
        const oldByKey = new Map(
          current.rows.map((r) => [String(r.id ?? r.slug ?? ""), r]),
        );
        rows = rows.map((r) => {
          const old = oldByKey.get(String(r.id ?? r.slug ?? ""));
          return old ? { ...old, ...r } : r;
        });
      }
      tableCache.set(table, {
        rows,
        rank: Math.max(rank, current?.rank ?? 0),
        ok: true,
        error: null,
      });
    }
    unitErrors.delete(unit);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Gagal dimuat";
    const current = tableCache.get(table);
    if (current && current.rank > rank) {
      /* Gagalnya tarikan ringkas tidak meracuni data lengkap. */
    } else if (!current) {
      tableCache.set(table, { rows: [], rank, ok: false, error: message });
      unitErrors.set(unit, message);
    } else {
      current.ok = false;
      current.error = message;
      unitErrors.set(unit, message);
    }
  }
  loadedUnits.add(unit);
  if (rank === 2) loadedUnits.add(`${table}@ringkas`);
  dirtyUnits.delete(unit);
  /* Tarikan lengkap menyegarkan ringkas juga; tarikan ringkas
     tidak menyegarkan lengkap, jadi kotor lengkap tidak dihapus. */
  if (rank === 2) dirtyUnits.delete(`${table}@ringkas`);
  lastFetchedAt = new Date().toISOString();
}

/* Satu dokumen CMS berubah (autosave editor): tarik dokumen itu saja
   dan ganti barisnya di cache, bukan seluruh tabel meta. */
async function fetchCmsDocUnit(unit: string): Promise<void> {
  const slug = unit.split("@slug:")[1] ?? "";
  const spec = TABLES.find((t) => t.name === "ide_bisnis_cms_documents")!;
  try {
    const rowsIn = await getRows(
      `/rest/v1/ide_bisnis_cms_documents?select=${encodeURIComponent(spec.select)}&slug=eq.${encodeURIComponent(slug)}&limit=1`,
    );
    const entry = tableCache.get("ide_bisnis_cms_documents");
    if (entry) {
      const rest = entry.rows.filter((r) => String(r.slug ?? "") !== slug);
      entry.rows = rowsIn.length ? [...rest, ...normalize("ide_bisnis_cms_documents", rowsIn)] : rest;
      entry.ok = true;
      entry.error = null;
    }
    unitErrors.delete(unit);
  } catch (e) {
    unitErrors.set(unit, e instanceof Error ? e.message : "Gagal dimuat");
  }
  loadedUnits.add(unit);
  dirtyUnits.delete(unit);
  lastFetchedAt = new Date().toISOString();
}

async function fetchKeyRows(
  table: "site_content" | "settings",
  filter: string,
  limit: number,
): Promise<Row[]> {
  return getRows(
    `/rest/v1/${table}?select=key,value,updated_at&${filter}&limit=${limit}`,
  );
}

async function fetchKeyUnit(unit: string): Promise<void> {
  const isSite = unit.startsWith("site:");
  const table = isSite ? "site_content" : "settings";
  const cache = isSite ? siteKeyCache : settingsKeyCache;
  const key = unit.slice(isSite ? 5 : 9);
  try {
    const rowsIn = await fetchKeyRows(table, `key=eq.${encodeURIComponent(key)}`, 1);
    if (rowsIn.length) {
      cache.set(key, { row: rowsIn[0]!, fetchedAt: Date.now() });
    } else {
      cache.delete(key);
    }
    unitErrors.delete(unit);
  } catch (e) {
    unitErrors.set(unit, e instanceof Error ? e.message : "Gagal dimuat");
  }
  loadedUnits.add(unit);
  dirtyUnits.delete(unit);
  lastFetchedAt = new Date().toISOString();
}

async function fetchGroupUnit(unit: string): Promise<void> {
  const isSite = unit.startsWith("site-group:");
  const name = unit.slice(isSite ? 11 : 15);
  const table = isSite ? "site_content" : "settings";
  const cache = isSite ? siteKeyCache : settingsKeyCache;
  /* Unit key yang nilainya benar-benar ditarik grup ini: dicatat
     termuat + kotornya dibersihkan, supaya menu yang meminta key
     itu sendiri tidak macet dan tidak menarik ulang. */
  let coveredKeyUnits: string[] = [];
  try {
    let rowsIn: Row[];
    if (unit === "site-group:ide-cms-public") {
      /* Terbitan publik semua blueprint: hanya dibutuhkan daftar
         blueprint di Katalog (status, jumlah bab, SEO cadangan). */
      rowsIn = await fetchKeyRows(table, "key=like.ide_bisnis_cms_*", 200);
      coveredKeyUnits = rowsIn.map((r) => `site:${String(r.key ?? "")}`);
    } else if (unit === "site-group:sinkronisasi") {
      /* Status Data: daftar key dulu (ringan), lalu nilai hanya
         untuk koleksi tanpa modul. Blob besar tidak ikut. */
      const keyRows = await getRows(
        "/rest/v1/site_content?select=key,updated_at&limit=200",
      );
      const unknown = keyRows
        .map((r) => String(r.key ?? ""))
        .filter((k) => k && !SITE_KEYS_WITH_MODULE.has(k) && !k.startsWith("ide_bisnis_cms_"));
      rowsIn = unknown.length
        ? await fetchKeyRows(table, `key=in.(${unknown.join(",")})`, 200)
        : [];
      coveredKeyUnits = unknown.map((k) => `site:${k}`);
      /* Key yang sudah punya modul dicatat sebagai placeholder
         tanpa nilai hanya bila belum ada nilai aslinya di cache,
         supaya hitungan koleksi jujur tanpa menimpa nilai yang
         sudah termuat dari menu lain. Placeholder BUKAN termuat:
         unit key-nya tidak dicatat, jadi menu pemilik key itu
         tetap menarik nilai aslinya. */
      for (const r of keyRows) {
        const k = String(r.key ?? "");
        if (!k) continue;
        const current = cache.get(k);
        if (!current || current.placeholder) {
          cache.set(k, {
            row: { key: k, updated_at: r.updated_at },
            fetchedAt: Date.now(),
            placeholder: true,
          });
        }
      }
    } else {
      const keys = (isSite ? SITE_GROUPS[name] : SETTINGS_GROUPS[name]) ?? [];
      rowsIn = keys.length
        ? await fetchKeyRows(table, `key=in.(${keys.join(",")})`, 100)
        : [];
      /* Semua key grup terkonfirmasi: yang ada nilainya masuk
         cache, yang tidak ada memang kosong. */
      coveredKeyUnits = keys.map((k) => `${isSite ? "site" : "settings"}:${k}`);
      /* Key yang tidak ada di database = memang kosong; buang sisa
         cache lama supaya tidak tampil sebagai data hantu. */
      const found = new Set(rowsIn.map((r) => String(r.key ?? "")));
      for (const k of keys) if (!found.has(k)) cache.delete(k);
    }
    for (const row of rowsIn) {
      cache.set(String(row.key ?? ""), { row, fetchedAt: Date.now() });
    }
    for (const keyUnit of coveredKeyUnits) {
      loadedUnits.add(keyUnit);
      dirtyUnits.delete(keyUnit);
    }
    unitErrors.delete(unit);
  } catch (e) {
    unitErrors.set(unit, e instanceof Error ? e.message : "Gagal dimuat");
  }
  loadedUnits.add(unit);
  dirtyUnits.delete(unit);
  lastFetchedAt = new Date().toISOString();
}

function fetchUnit(unit: string): Promise<void> {
  const running = inFlightUnits.get(unit);
  if (running) return running;
  const job = (async () => {
    if (unit.startsWith("site-group:") || unit.startsWith("settings-group:")) {
      await fetchGroupUnit(unit);
    } else if (unit.startsWith("site:") || unit.startsWith("settings:")) {
      await fetchKeyUnit(unit);
    } else if (unit.includes("@slug:")) {
      await fetchCmsDocUnit(unit);
    } else {
      await fetchTableUnit(unit);
    }
  })().finally(() => inFlightUnits.delete(unit));
  inFlightUnits.set(unit, job);
  return job;
}

/* Tarik unit yang diminta (belum termuat / kotor) plus unit kotor
   lain yang sudah pernah termuat (hasil simpan di menu/modal mana
   pun). Unit kotor yang belum pernah termuat tidak ditarik sekarang:
   ia akan ditarik segar saat menunya dibuka.

   Unit kotor diselesaikan ke bentuk yang benar-benar termuat:
   tulisan menandai unit lengkap kotor, tapi bila yang termuat baru
   ringkasnya, ringkasnya yang ditarik ulang (data ringkas ikut
   segar, tidak menunggu menu lengkap dibuka); sebaliknya kotor
   ringkas dengan data lengkap termuat ditarik lengkapnya, supaya
   tarikan ringkas tidak pernah menurunkan data lengkap. Job yang
   sudah tercakup job lain (key di dalam grup, ringkas di dalam
   lengkap, slug di dalam tabel lengkap, grup di dalam grup lain)
   dibuang supaya tidak ada query dobel. */
async function ensureUnits(requested: string[]): Promise<void> {
  for (const unit of requested) recordImpliedLoaded(unit);
  const jobs = new Set<string>();
  const satisfiedDirty = new Set<string>();
  const addJob = (job: string, satisfies?: string): void => {
    jobs.add(job);
    if (satisfies && satisfies !== job) satisfiedDirty.add(satisfies);
  };
  for (const unit of requested) {
    if (unitAlreadyLoaded(unit) && !dirtyUnits.has(unit)) continue;
    if (unit.endsWith("@ringkas") && unitAlreadyLoaded(unitTable(unit))) {
      addJob(unitTable(unit), unit);
    } else {
      addJob(unit);
    }
  }
  for (const unit of [...dirtyUnits]) {
    if (jobs.has(unit) || satisfiedDirty.has(unit)) continue;
    if (unit.includes("@slug:")) {
      if (loadedUnits.has(unit) || tableCache.has(unitTable(unit))) addJob(unit);
    } else if (isKeyUnit(unit) || isGroupUnit(unit)) {
      if (unitAlreadyLoaded(unit)) addJob(unit);
    } else if (unitAlreadyLoaded(unitTable(unit))) {
      addJob(unitTable(unit), unit);
    } else if (unitAlreadyLoaded(`${unitTable(unit)}@ringkas`)) {
      addJob(`${unitTable(unit)}@ringkas`, unit);
    }
  }
  const jobList = [...jobs];
  const deduped = jobList.filter((job) => {
    const coveredByOther = jobList.some((other) => {
      if (other === job) return false;
      if (isKeyUnit(job) && isGroupUnit(other)) {
        return keyUnitCoveredByGroup(job, other);
      }
      if (job.endsWith("@ringkas")) return other === unitTable(job);
      if (job.includes("@slug:")) return other === unitTable(job);
      if (isGroupUnit(job) && isGroupUnit(other)) {
        const covered = groupKeyUnits(job);
        return Boolean(
          covered && covered.every((k) => keyUnitCoveredByGroup(k, other)),
        );
      }
      return false;
    });
    if (coveredByOther) satisfiedDirty.add(job);
    return !coveredByOther;
  });
  await Promise.all(deduped.map(fetchUnit));
  for (const unit of satisfiedDirty) dirtyUnits.delete(unit);
  for (const unit of requested) recordImpliedLoaded(unit);
}

function buildBootstrap(authRequired = false): Bootstrap {
  const data: Record<string, Row[]> = {};
  for (const t of TABLES) data[t.name] = [];
  for (const [table, entry] of tableCache) {
    data[table] = [...entry.rows];
  }
  const keyRows = (cache: Map<string, KeyCacheEntry>): Row[] =>
    [...cache.values()]
      .sort((a, b) => a.fetchedAt - b.fetchedAt)
      .map((e) => e.row);
  data.site_content = keyRows(siteKeyCache);
  /* normalize settings setiap gabung: secret tidak pernah tinggal
     di state browser, termasuk sesudah cache lokal diperbarui dari
     nilai simpan. */
  data.settings = normalize("settings", keyRows(settingsKeyCache));
  /* Turunan kontak dihitung ulang dari baris mentah setiap gabung,
     supaya unit yang termuat belakangan (mis. profil) langsung
     menempel. Baris dikloning dangkal karena fungsi turunan
     mengubah notes/crm_contacts. */
  if (loadedUnits.has("crm_contacts")) {
    data.clients = data.clients!.map((r) => ({ ...r }));
    data.referral_partners = data.referral_partners!.map((r) => ({ ...r }));
    data.crm_contacts = data.crm_contacts!.map((r) => ({ ...r }));
    normalizeContactNames(data);
    attachContactPeople(data);
  }
  data.candidates = data.job_candidates ?? [];
  data.contact_messages = data.contact_inbox_messages ?? [];
  const tables = TABLES.map((t) => {
    if (t.name === "site_content" || t.name === "settings") {
      const loaded = loadedUnits.size > 0 &&
        [...loadedUnits].some((u) =>
          t.name === "site_content"
            ? u.startsWith("site:") || u.startsWith("site-group:")
            : u.startsWith("settings:") || u.startsWith("settings-group:"));
      const error = [...unitErrors.entries()]
        .find(([u]) => t.name === "site_content"
          ? u.startsWith("site:") || u.startsWith("site-group:")
          : u.startsWith("settings:") || u.startsWith("settings-group:"))?.[1] ?? null;
      return {
        name: t.name, label: t.label, loaded,
        ok: loaded && !error, count: data[t.name]!.length, error,
      };
    }
    const entry = tableCache.get(t.name);
    return {
      name: t.name, label: t.label, loaded: Boolean(entry),
      ok: Boolean(entry?.ok), count: data[t.name]!.length,
      error: entry?.error ?? null,
    };
  });
  return {
    ok: !authRequired && !tables.some((t) => t.loaded && !t.ok),
    authRequired,
    projectRef: "hhywrvedlwljawgxzpkq",
    fetchedAt: lastFetchedAt || new Date().toISOString(),
    tables,
    data,
    loadedUnits: [...loadedUnits],
  };
}

async function controlBootstrap(scope = "analitik"): Promise<Bootstrap> {
  try {
    await refreshToken();
  } catch (e) {
    if (e instanceof AuthRequiredError) {
      clearControlCache();
      return buildBootstrap(true);
    }
    throw e;
  }
  await ensureUnits(controlMenuUnits(scope));
  return buildBootstrap();
}

/* Muat unit tertentu sekarang (mis. hasil pencarian global diklik:
   modal produk/kontak butuh unit menu pemiliknya) lalu kembalikan
   data gabungan terbaru. */
export async function ensureControlUnits(units: string[]): Promise<Bootstrap> {
  await refreshToken();
  await ensureUnits(units);
  return buildBootstrap();
}

/* Refresh sesudah simpan: hanya unit terkait yang ditarik ulang.
   Unit yang disebut eksplisit ditandai kotor; tulisan yang sudah
   menandai kotor lewat rest() ikut ditarik. Tanpa unit = hanya
   yang kotor dari tulisan terakhir. */
export async function refreshControlData(
  queryClient: { invalidateQueries: (args: { queryKey: string[] }) => Promise<unknown> },
  units?: string[],
): Promise<void> {
  if (units?.length) markControlDirty(units);
  await queryClient.invalidateQueries({ queryKey: ["control-bootstrap"] });
}

/* Catat tulisan yang berhasil lewat proxy supaya refresh berikutnya
   hanya menarik unit yang berubah. Dipanggil rest() sesudah respons
   sukses; tulisan gagal tidak menandai apa pun. */
function noteControlWrite(
  method: string,
  path: string,
  data: unknown,
  parsed?: unknown,
): void {
  const verb = method.toUpperCase();
  if (verb === "GET" || verb === "HEAD") return;
  /* Respons sukses tapi 0 baris terkena (mis. PATCH CAS yang
     kalah versi): nilai percobaan TIDAK tersimpan, jadi jangan
     ditulis ke cache lokal sebagai kebenaran. Tandai unitnya
     kotor supaya refresh berikutnya menarik nilai server. */
  if (Array.isArray(parsed) && parsed.length === 0) {
    const m = /^\/rest\/v1\/([a-z_]+)/.exec(path);
    const table = m?.[1] ?? "";
    if (table === "site_content" || table === "settings") {
      const queryKey = /[?&]key=eq\.([^&]+)/.exec(path)?.[1];
      const bodyRows = (Array.isArray(data) ? data : [data]) as Row[];
      const key = String(bodyRows[0]?.key ?? (queryKey ? decodeURIComponent(queryKey) : ""));
      if (key) {
        markControlDirty([`${table === "site_content" ? "site" : "settings"}:${key}`]);
        return;
      }
    }
    if (table) markControlDirty([table]);
    return;
  }
  const match = /^\/rest\/v1\/([a-z_]+)/.exec(path);
  if (!match) return;
  const table = match[1]!;
  if (table === "rpc") {
    if (path.includes("/rpc/partner_approve")) {
      markControlDirty([
        "referral_partners", "crm_contacts", "referral_wallets", "license_codes",
      ]);
    }
    return;
  }
  if (table === "site_content" || table === "settings") {
    const isSite = table === "site_content";
    const cache = isSite ? siteKeyCache : settingsKeyCache;
    const queryKey = /[?&]key=eq\.([^&]+)/.exec(path)?.[1];
    const bodyRows = (Array.isArray(data) ? data : [data]) as Row[];
    for (const row of bodyRows) {
      if (!row || typeof row !== "object" || !("value" in row)) continue;
      const key = String(row.key ?? (queryKey ? decodeURIComponent(queryKey) : ""));
      if (!key) continue;
      const unit = `${isSite ? "site" : "settings"}:${key}`;
      /* Key secret digabung+disamarkan server: tarik ulang key itu
         saja, jangan simpan nilai mentah dari form ke cache. */
      if (!isSite && ["ai_providers", "bank_info", "qris_url"].includes(key)) {
        markControlDirty([unit]);
        continue;
      }
      /* Nilai yang baru tersimpan adalah nilai terbaru key itu;
         cache lokal langsung memakainya tanpa tarik ulang. */
      cache.set(key, {
        row: { key, value: row.value, updated_at: new Date().toISOString() },
        fetchedAt: Date.now(),
      });
      loadedUnits.add(unit);
      dirtyUnits.delete(unit);
    }
    return;
  }
  if (table === "ide_bisnis_cms_documents") {
    const bodyRows = (Array.isArray(data) ? data : [data]) as Row[];
    const slug = String(bodyRows[0]?.slug ?? /[?&]slug=eq\.([^&]+)/.exec(path)?.[1] ?? "");
    markControlDirty([
      slug ? `ide_bisnis_cms_documents@slug:${decodeURIComponent(slug)}` : table,
    ]);
    return;
  }
  const units = [table];
  /* View crm_contacts berubah bila tabel sumbernya berubah. */
  if (["clients", "referral_partners", "global_identities", "profiles", "licenses", "app_outlets"].includes(table)) {
    units.push("crm_contacts");
  }
  /* Verifikasi pesanan bisa menggerakkan item/dompet referral. */
  if (table === "ide_bisnis_orders") units.push("referral_items", "referral_wallets");
  markControlDirty(units);
}

/* ---------- CRUD menulis Supabase ---------- */
type CrudArgs = { entity: string; externalId: string; origin: string; data: Row };

const ENTITY_TABLE: Record<string, string> = {
  product: "products",
  license: "licenses",
  promo: "ide_bisnis_promos",
  outreach: "outreach_contacts",
  order: "ide_bisnis_orders",
  code: "license_codes",
  payout: "payout_requests",
  agentDraft: "agent_outputs",
  agentTask: "agent_tasks",
  material: "content_materials",
  employee: "employees",
  jobOpening: "job_openings",
  candidate: "job_candidates",
  inboxMessage: "contact_inbox_messages",
  contentSection: "site_content",
  setting: "settings",
  socialPost: "social_posts",
  finance: "finance_transactions",
  hardwareStock: "hardware_stock",
  hardwareUnit: "hardware_units",
  serviceSchedule: "service_schedules",
  serviceBooking: "service_bookings",
  notification: "admin_notifications",
  syncStatus: "sync_status",
  helpArticle: "help_articles",
};

const READ_ONLY_ENTITIES = new Set(["payout"]);
const DELETE_ENTITIES = new Set([
  "product", "hardware", "service", "promo", "outreach", "code",
  "agentDraft", "agentTask", "material", "employee", "jobOpening",
  "candidate", "inboxMessage", "socialPost", "finance", "hardwareStock",
  "hardwareUnit", "serviceSchedule", "serviceBooking", "notification",
  "syncStatus", "helpArticle", "contact",
]);

const DROP_KEYS = new Set([
  "_crud_origin", "_crud_updated_at", "created_at", "updated_at",
  // Lisensi menempel Akun Kasol dan jumlah perangkat tidak dibatasi.
  // Kolom warisan ini tidak pernah dikirim lagi; perangkat tetap
  // dicatat/dipantau lewat license_devices.
  "max_devices",
  "current_serial_masked", "license_serial_masked", "code_masked",
  "has_proof", "proof_path", "bukti_url",
  "nama", "jabatan", "peran", "no_whatsapp", "tanggal_mulai", "catatan",
  "judul", "lokasi", "tipe", "deskripsi", "syarat", "batas_tanggal", "subjek", "pesan", "sumber",
  "name_status",
]);

function cleanData(entity: string, input: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(input)) {
    if (DROP_KEYS.has(k)) continue;
    if (v === undefined) continue;
    out[k] = v === "" ? null : v;
  }
  if (entity === "employee") {
    out.name = input.nama ?? input.name;
    out.wa = input.no_whatsapp ?? input.wa ?? null;
    out.role = input.peran ?? input.role ?? "operator";
    if (out.role === "pemilik") out.role = "owner";
    if (out.role === "viewer") out.role = "support";
    out.joined_at = input.tanggal_mulai ?? input.joined_at ?? null;
    out.note = input.catatan ?? input.note ?? "";
    if (out.status === "cuti") out.status = "percobaan";
  }
  if (entity === "jobOpening") {
    out.title = input.judul ?? input.title;
    out.location = input.lokasi ?? input.location ?? "";
    out.employment_type = input.tipe ?? input.employment_type ?? "penuh_waktu";
    out.description = input.deskripsi ?? input.description ?? "";
    out.requirements = input.syarat ?? input.requirements ?? "";
    out.posisi = input.posisi ?? "";
    out.departemen = input.departemen ?? "";
    out.gaji_label = input.gaji_label ?? "";
    out.closes_at = input.batas_tanggal
      ? `${String(input.batas_tanggal).slice(0, 10)}T23:59:59+07:00` : null;
    out.role = input.role ?? "operator";
    if (out.status === "dibuka") out.status = "tayang";
  }
  if (entity === "candidate") {
    out.name = input.nama ?? input.name;
    out.wa = input.no_whatsapp ?? input.wa ?? null;
    out.note = input.catatan ?? input.note ?? "";
    out.cover_note = input.posisi ? `Posisi dilamar: ${String(input.posisi)}` : (input.cover_note ?? "");
    delete out.posisi;
  }
  if (entity === "inboxMessage") {
    out.name = input.nama ?? input.name ?? "";
    out.contact = input.no_whatsapp ?? input.email ?? input.contact ?? "";
    out.subject = input.subjek ?? input.subject ?? "";
    out.message = input.pesan ?? input.message;
    const sumber = String(input.sumber ?? input.source ?? "website");
    out.source = ["website", "whatsapp", "email"].includes(sumber) ? sumber : "lainnya";
    if (out.status === "ditindaklanjuti") out.status = "dibalas";
    delete out.email;
  }
  if (entity === "hardware") {
    /* Bentuk site_content.hardware persis yang dibaca Company:
       id angka, category ANDROID/PC/PERIPHERALS, price angka,
       image/gallery URL, desc/review/specs/inBox/weight/
       dimensions/tag. Field tak dikenal dipertahankan apa adanya. */
    if ("price" in input) {
      const price = Number(input.price);
      out.price = Number.isFinite(price) && price > 0 ? price : null;
    }
    if ("category" in input) {
      const category = String(input.category ?? "").trim().toUpperCase();
      if (category && !["ANDROID", "PC", "PERIPHERALS"].includes(category)) {
        throw new Error("Kategori hardware pilih salah satu: POS Android, Desktop PC, Aksesoris.");
      }
      out.category = category || "PERIPHERALS";
    }
    const urlFoto = (value: unknown, label: string): string => {
      const url = String(value ?? "").trim();
      if (!url) return "";
      let parsed: URL;
      try { parsed = new URL(url); } catch {
        throw new Error(`${label} harus alamat foto https yang valid.`);
      }
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        throw new Error(`${label} harus alamat foto https yang valid.`);
      }
      return url;
    };
    if ("image" in input) out.image = urlFoto(input.image, "Foto utama hardware");
    if ("gallery" in input) {
      const items = Array.isArray(input.gallery) ? input.gallery : [];
      out.gallery = [...new Set(items.map((x) => urlFoto(x, "Foto galeri hardware")).filter(Boolean))];
    }
    for (const key of ["name", "desc", "review", "weight", "dimensions", "tag"]) {
      if (key in input) out[key] = String(input[key] ?? "").trim();
    }
    for (const key of ["specs", "inBox"]) {
      if (key in input) {
        out[key] = (Array.isArray(input[key]) ? input[key] : [])
          .map((x) => String(x ?? "").trim()).filter(Boolean);
      }
    }
  }
  if (entity === "product") {
    /* Harga kosong/0 = harga katalog belum ditetapkan, bukan
       gratis dan bukan penentu status jual: simpan null, harga
       coret ikut kosong. Status jual hanya dari status Tayang +
       visible + active di Supabase. Label lain (termasuk "Gratis"
       tertulis) disimpan apa adanya. */
    if ("price_label" in input) {
      const raw = String(input.price_label ?? "").trim();
      const normalized = raw.toLowerCase().replace(/^rp\.?\s*/, "").replace(/[\s.,-]/g, "");
      if (!raw || /^0+$/.test(normalized)) {
        out.price_label = null;
        out.price_before_label = null;
      } else {
        out.price_label = raw;
      }
    }
    /* Status/label harga dari Control (products.price_status_label):
       tampil saat price_label kosong, mis. "Harga per blueprint".
       Kosong = null = tanpa label; jangan dikarang di kode. */
    if ("price_status_label" in input) {
      const label = String(input.price_status_label ?? "").trim();
      if (label.length > 120) throw new Error("Status harga cukup 120 karakter.");
      out.price_status_label = label || null;
    }
    /* Template kartu katalog (products.card_template): pilihan
       yang tersedia hanya standar dan etalase. Kosong mengikuti
       default database standar; nilai lain ditolak agar tampilan
       etalase tidak menerima template yang tidak dikenal. */
    if ("card_template" in input) {
      const template = String(input.card_template ?? "").trim().toLowerCase();
      if (template && template !== "standar" && template !== "etalase") {
        throw new Error("Template kartu pilih salah satu: Standar, Etalase.");
      }
      out.card_template = template || "standar";
    }
    /* Jenis produk katalog (products.jenis_produk): satu tabel
       products untuk aplikasi, hardware, dan layanan/jasa yang
       tampil di katalog mitra. Kosong mengikuti default database
       aplikasi; nilai lain ditolak agar pengelompokan katalog
       tidak menerima jenis yang tidak dikenal. */
    if ("jenis_produk" in input) {
      const jenis = String(input.jenis_produk ?? "").trim().toLowerCase();
      if (jenis && !["aplikasi", "hardware", "layanan"].includes(jenis)) {
        throw new Error("Jenis produk pilih salah satu: Aplikasi, Hardware, Layanan.");
      }
      out.jenis_produk = jenis || "aplikasi";
    }
    /* Kontrak thumbnail satu sumber: image_url + icon + color.
       Gambar diisi lewat URL http/https saja (bukan upload);
       kosong = null = placeholder ikon/warna yang tampil. */
    const imageUrl = "image_url" in input ? String(input.image_url ?? "").trim() : null;
    if (imageUrl) {
      let parsed: URL;
      try {
        parsed = new URL(imageUrl);
      } catch {
        throw new Error("Alamat gambar produk tidak valid. Isi URL gambar yang lengkap.");
      }
      if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || parsed.username || parsed.password) {
        throw new Error("Alamat gambar produk harus berupa URL http atau https tanpa kata sandi.");
      }
      out.image_url = imageUrl;
    } else if (imageUrl !== null) {
      out.image_url = null;
    }
    const logoUrl = "logo_url" in input ? String(input.logo_url ?? "").trim() : null;
    if (logoUrl) {
      let parsed: URL;
      try { parsed = new URL(logoUrl); } catch {
        throw new Error("Alamat logo tidak valid. Isi URL logo yang lengkap.");
      }
      if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || parsed.username || parsed.password) {
        throw new Error("Alamat logo harus berupa URL http atau https tanpa kata sandi.");
      }
      out.logo_url = logoUrl;
    } else if (logoUrl !== null) {
      out.logo_url = null;
    }
    const color = "color" in input ? String(input.color ?? "").trim() : null;
    if (color && !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) {
      throw new Error("Warna placeholder harus berupa kode hex, mis. #F5821F.");
    }
    if (color !== null) out.color = color || null;
    if ("icon" in input) {
      const icon = String(input.icon ?? "").trim();
      if (icon.length > 16) throw new Error("Ikon placeholder cukup satu emoji.");
      out.icon = icon || null;
    }
  }
  if (entity === "promo") {
    for (const k of ["kind", "app_type", "grant_plan", "expires_at", "discount_max_uses", "min_purchase", "notes", "code_masked"]) delete out[k];
    out.code = String(input.code ?? input.name ?? "").toUpperCase();
    delete out.name;
    out.active = input.status === "aktif" || input.active === true;
    delete out.status;
    if (out.discount_type === "nominal") out.discount_type = "fixed";
    if (out.discount_type === "fixed") out.max_discount = null;
    out.description = input.description ?? "";
    out.min_amount = input.min_amount ?? 0;
    out.per_account_limit = input.per_account_limit ?? 1;
    out.blueprint_keys = input.blueprint_keys ?? [];
    out.package_keys = input.package_keys ?? [];
  }
  if (entity === "order") {
    if (out.payment_method === "transfer") out.payment_method = "transfer_bank";
    if (out.status === "batal") out.status = "dibatalkan";
    out.blueprint_key = input.blueprint_key ?? blueprintKeyFromSlug(String(input.blueprint_slug ?? ""));
    out.bundle_app = input.bundle_app ?? null;
  }
  if (entity === "code") {
    for (const k of ["name", "description", "quota", "per_account_limit", "min_amount", "starts_at", "ends_at", "blueprint_keys", "package_keys"]) delete out[k];
    if (input.code_masked && !String(input.code_masked).includes("•")) out.code = input.code_masked;
    if (out.discount_type === "nominal") out.discount_type = "fixed";
    if (out.status === "aktif") out.status = "active";
    if (out.status === "nonaktif") out.status = "inactive";
    if (out.status === "kedaluwarsa") out.status = "expired";
  }
  if (entity === "license") {
    delete out.product_id;
    if (input.product_id) out.product_id = input.product_id;
  }
  return out;
}

function blueprintKeyFromSlug(slug: string): string | null {
  const map: Record<string, string> = {
    "snack-box": "IB-SNACK-BOX",
    "dimsum-frozen": "IB-DIMSUM-FROZEN",
    "kopi-gerobak": "IB-KOPI-GEROBAKAN",
    "kopi-gerobakan": "IB-KOPI-GEROBAKAN",
    "laundry-kiloan": "IB-LAUNDRY-KILOAN",
    "toko-kelontong": "IB-TOKO-KELONTONG",
    "agen-rosok": "IB-AGEN-ROSOK",
  };
  return map[slug] ?? null;
}

const isUuid = (v: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

async function saveSiteArray(key: string, externalId: string, item: Row | null): Promise<void> {
  const rowsIn = await getRows(`/rest/v1/site_content?select=key,value&key=eq.${encodeURIComponent(key)}`);
  const current = Array.isArray(rowsIn[0]?.value) ? (rowsIn[0].value as Row[]) : [];
  const idx = current.findIndex((r) => String(r.id ?? "") === externalId);
  let next: Row[];
  if (item === null) {
    next = current.filter((_, i) => i !== idx);
  } else if (idx >= 0) {
    /* Id lama dipertahankan apa adanya: id hardware di database
       angka dan Company mencocokkan kartu/modal dari angka itu,
       jadi jangan diubah jadi string saat simpan. */
    next = current.map((r, i) => (i === idx ? { ...r, ...item, id: r.id ?? externalId } : r));
  } else if (key === "hardware") {
    const maxId = current.reduce((max, r) => {
      const value = Number(r.id);
      return Number.isFinite(value) && value > max ? value : max;
    }, 0);
    next = [...current, { ...item, id: maxId + 1 }];
  } else {
    next = [...current, { ...item, id: externalId }];
  }
  if (rowsIn.length) {
    await rest("PATCH", `/rest/v1/site_content?key=eq.${encodeURIComponent(key)}`, { value: next });
  } else {
    await rest("POST", "/rest/v1/site_content", [{ key, value: next }]);
  }
}


/* ---------- CRUD Klien & Mitra (hybrid) ----------
   Daftar membaca view crm_contacts (gabungan clients + referral_partners).
   Tulis selalu ke tabel sumbernya lewat proxy login admin; hapus = arsip
   (clients.status='arsip', referral_partners.status='nonaktif') supaya
   lisensi, pesanan, dompet, dan riwayat yang berelasi tidak ikut hilang. */
const digitsOf = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const randCode = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

async function findContact(identityKey: string): Promise<Row | null> {
  if (!identityKey) return null;
  const found = await getRows(
    `/rest/v1/crm_contacts?select=identity_key,nama,wa,kinds,client_id,partner_id,status_klien,status_mitra,global_identity_id&identity_key=eq.${encodeURIComponent(identityKey)}&limit=1`,
  );
  return found[0] ?? null;
}

async function saveContact(args: CrudArgs): Promise<{ ok: true; externalId: string; updatedAt: string }> {
  const input = args.data;
  const nama = String(input.nama ?? "").trim();
  const wa = String(input.wa ?? "").trim();
  const waDigits = digitsOf(wa);
  const kinds = Array.isArray(input.kinds) ? input.kinds.map(String) : [];
  if (!nama) throw new Error("Nama kontak wajib diisi.");
  if (waDigits.length < 9) throw new Error("Nomor WhatsApp belum valid.");
  if (!kinds.includes("klien") && !kinds.includes("mitra")) {
    throw new Error("Pilih minimal satu peran: Klien atau Mitra.");
  }
  const kota = String(input.kota ?? "").trim() || null;
  const provinsi = String(input.provinsi ?? "").trim() || null;
  const appTypes = Array.isArray(input.app_types) ? input.app_types.map(String).filter(Boolean) : [];
  const statusKlien = ["baru", "aktif", "arsip", "batal"].includes(String(input.status_klien))
    ? String(input.status_klien) : "baru";
  const statusMitra = ["pending", "aktif", "ditolak", "nonaktif", "suspend"].includes(String(input.status_mitra))
    ? String(input.status_mitra) : "aktif";
  // Kolom tier lama hanya diisi nilai awal; tier fee dihitung bulanan
  // dari item terverifikasi (skema 13 Des 2026), bukan dari kolom ini.
  const tier = ["bronze", "silver", "gold"].includes(String(input.tier_mitra))
    ? String(input.tier_mitra) : "bronze";

  // Baris sumber yang sudah ada (edit) — dari data form atau identity_key.
  let clientId = String(input.client_id ?? "") || null;
  let partnerId = String(input.partner_id ?? "") || null;
  const isEdit = Boolean(clientId || partnerId);
  if (!isEdit && args.externalId && !args.externalId.startsWith("contact-")) {
    const existing = await findContact(args.externalId);
    if (existing) {
      clientId = String(existing.client_id ?? "") || null;
      partnerId = String(existing.partner_id ?? "") || null;
    }
  }
  if (!clientId && !partnerId) {
    // Tambah baru: cegah duplikat orang yang sama (WA sama).
    const all = await getRows(
      "/rest/v1/crm_contacts?select=identity_key,nama,wa&limit=1000",
    );
    const dup = all.find((c) => digitsOf(c.wa).endsWith(waDigits.slice(-9)));
    if (dup) {
      throw new Error(`Nomor WhatsApp ini sudah tercatat sebagai ${String(dup.nama ?? "kontak lain")}. Ubah dari daftar, jangan tambah duplikat.`);
    }
  }

  const done: string[] = [];
  try {
    const gid = String(input.global_identity_id ?? "").trim();
    if (gid) {
      await rest("PATCH", `/rest/v1/global_identities?id=eq.${encodeURIComponent(gid)}`, { display_name: nama });
    }
    if (kinds.includes("klien")) {
      if (clientId) {
        await rest("PATCH", `/rest/v1/clients?id=eq.${encodeURIComponent(clientId)}`, {
          nama_pemilik: nama, no_whatsapp: wa, kabkota: kota, provinsi,
          status: statusKlien,
          ...(appTypes[0] ? { app_type: appTypes[0] } : {}),
        });
      } else {
        const out = (await rest("POST", "/rest/v1/clients", [{
          unit_id: randCode("CRM"), device_code: randCode("CRM"),
          app_type: appTypes[0] ?? "kaki5",
          nama_usaha: nama, nama_pemilik: nama, no_whatsapp: wa,
          kabkota: kota, provinsi, status: statusKlien, source: "control-manual",
        }], { Prefer: "return=representation" })) as Row[];
        clientId = String(out[0]?.id ?? "") || null;
        if (!clientId) throw new Error("Baris klien tidak terbuat di Supabase.");
      }
      done.push("klien");
    } else if (clientId) {
      // Peran klien dilepas: arsipkan, jangan hapus baris berelasi.
      await rest("PATCH", `/rest/v1/clients?id=eq.${encodeURIComponent(clientId)}`, { status: "arsip" });
      done.push("arsip klien");
    }

    if (kinds.includes("mitra")) {
      const kode = String(input.kode_referral ?? "").trim().toUpperCase();
      if (partnerId) {
        await rest("PATCH", `/rest/v1/referral_partners?id=eq.${encodeURIComponent(partnerId)}`, {
          nama, no_whatsapp: wa, kota, provinsi, status: statusMitra, tier,
          ...(kode ? { code: kode } : {}),
          ...(clientId ? { client_id: clientId } : {}),
        });
      } else {
        const out = (await rest("POST", "/rest/v1/referral_partners", [{
          code: kode || randCode("MKS"), nama, no_whatsapp: wa, kota, provinsi,
          status: statusMitra, tier, registered_via: "control",
          client_id: clientId,
          ...(statusMitra === "aktif" ? { approved_at: new Date().toISOString(), approved_by: "control" } : {}),
        }], { Prefer: "return=representation" })) as Row[];
        partnerId = String(out[0]?.id ?? "") || null;
        if (!partnerId) throw new Error("Baris mitra tidak terbuat di Supabase.");
        const wallets = await getRows(
          `/rest/v1/referral_wallets?select=id&partner_id=eq.${encodeURIComponent(partnerId)}&limit=1`,
        );
        if (!wallets.length) {
          await rest("POST", "/rest/v1/referral_wallets", [{ partner_id: partnerId, app_type: "kaki5" }]);
        }
      }
      done.push("mitra");
    } else if (partnerId) {
      await rest("PATCH", `/rest/v1/referral_partners?id=eq.${encodeURIComponent(partnerId)}`, { status: "nonaktif" });
      done.push("nonaktifkan mitra");
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Gagal menyimpan kontak.";
    throw new Error(done.length
      ? `Sebagian tersimpan (${done.join(", ")}), sisanya gagal: ${msg}`
      : msg);
  }

  // Baca kembali dari view gabungan untuk membuktikan tulisan masuk.
  const identityKey = String(input.global_identity_id ?? "") || `wa:${waDigits}`;
  const check = await findContact(identityKey)
    ?? (await getRows("/rest/v1/crm_contacts?select=identity_key,wa&limit=1000"))
      .find((c) => digitsOf(c.wa).endsWith(waDigits.slice(-9))) ?? null;
  if (!check) throw new Error("Kontak tersimpan tetapi belum terbaca kembali. Muat ulang daftar untuk memeriksa.");
  return { ok: true, externalId: String(check.identity_key ?? identityKey), updatedAt: new Date().toISOString() };
}

async function archiveContact(identityKey: string) {
  const contact = await findContact(identityKey);
  if (!contact) throw new Error("Kontak tidak ditemukan di daftar klien & mitra.");
  const gid = String(contact.global_identity_id ?? "");
  if (gid) {
    await rest("PATCH", `/rest/v1/clients?global_identity_id=eq.${encodeURIComponent(gid)}`, { status: "arsip" });
  } else if (contact.client_id) {
    await rest("PATCH", `/rest/v1/clients?id=eq.${encodeURIComponent(String(contact.client_id))}`, { status: "arsip" });
  }
  if (contact.partner_id) {
    await rest("PATCH", `/rest/v1/referral_partners?id=eq.${encodeURIComponent(String(contact.partner_id))}`, { status: "nonaktif" });
  }
  const check = await findContact(identityKey);
  const kinds = Array.isArray(check?.kinds) ? check.kinds.map(String) : [];
  if (kinds.includes("klien") && check?.status_klien !== "arsip") {
    throw new Error("Arsip klien belum terkonfirmasi terbaca kembali.");
  }
  if (kinds.includes("mitra") && check?.status_mitra !== "nonaktif") {
    throw new Error("Nonaktifkan mitra belum terkonfirmasi terbaca kembali.");
  }
  return { ok: true as const, externalId: identityKey };
}

async function deleteContactPermanent(identityKey: string) {
  const contact = await findContact(identityKey);
  if (!contact) throw new Error("Kontak tidak ditemukan di daftar klien & mitra.");
  const gid = String(contact.global_identity_id ?? "");
  const clientFilter = gid
    ? `global_identity_id=eq.${encodeURIComponent(gid)}`
    : `id=eq.${encodeURIComponent(String(contact.client_id ?? ""))}`;
  const partnerFilter = gid
    ? `global_identity_id=eq.${encodeURIComponent(gid)}`
    : `id=eq.${encodeURIComponent(String(contact.partner_id ?? ""))}`;
  const [clientRows, partnerRows] = await Promise.all([
    contact.client_id || gid
      ? getRows(`/rest/v1/clients?select=id,price_paid&${clientFilter}&limit=100`) : Promise.resolve([]),
    contact.partner_id || gid
      ? getRows(`/rest/v1/referral_partners?select=id,code&${partnerFilter}&limit=100`) : Promise.resolve([]),
  ]);
  if (clientRows.some((x) => Number(x.price_paid ?? 0) > 0)) {
    throw new Error("Kontak ini punya pembayaran tercatat, jadi belum bisa dihapus permanen. Pakai Arsipkan kontak.");
  }
  const partnerIds = partnerRows.map((x) => String(x.id)).filter(Boolean);
  if (partnerIds.length) {
    const inList = `in.(${partnerIds.map(encodeURIComponent).join(",")})`;
    const [wallets, payouts, redemptions] = await Promise.all([
      getRows(`/rest/v1/referral_wallets?select=points_balance,rupiah_balance,withdrawable&partner_id=${inList}&limit=100`),
      getRows(`/rest/v1/payout_requests?select=id&partner_id=${inList}&limit=1`),
      getRows(`/rest/v1/code_redemptions?select=id&referrer_partner_id=${inList}&limit=1`),
    ]);
    if (wallets.some((w) => Number(w.points_balance ?? 0) > 0 || Number(w.rupiah_balance ?? 0) > 0 || Number(w.withdrawable ?? 0) > 0)) {
      throw new Error("Kontak ini masih punya saldo mitra, jadi belum bisa dihapus permanen. Pakai Arsipkan kontak.");
    }
    if (payouts.length || redemptions.length) {
      throw new Error("Kontak ini punya riwayat pencairan atau referral terpakai, jadi belum bisa dihapus permanen. Pakai Arsipkan kontak.");
    }
  }
  try {
    if (partnerIds.length) {
      await rest("DELETE", `/rest/v1/referral_partners?id=in.(${partnerIds.map(encodeURIComponent).join(",")})`);
    }
    const clientIds = clientRows.map((x) => String(x.id)).filter(Boolean);
    if (clientIds.length) {
      await rest("DELETE", `/rest/v1/clients?id=in.(${clientIds.map(encodeURIComponent).join(",")})`);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    throw new Error(/delete_not_allowed|forbidden/i.test(msg)
      ? "Hapus permanen belum diizinkan untuk kontak ini. Pakai Arsipkan kontak."
      : `Kontak belum bisa dihapus permanen dan datanya belum terhapus. ${msg || "Coba lagi sebentar lagi."}`);
  }
  const check = await findContact(identityKey);
  if (check && (check.client_id || check.partner_id)) {
    throw new Error("Kontak belum terhapus seluruhnya. Periksa daftar lalu coba lagi, atau pakai Arsipkan kontak.");
  }
  return { ok: true as const, externalId: identityKey };
}

async function saveCrudRecord(args: CrudArgs): Promise<{ ok: true; externalId: string; updatedAt: string }> {
  const { entity, externalId } = args;
  if (READ_ONLY_ENTITIES.has(entity)) {
    throw new Error("Data ini dikelola dari sumber aslinya dan tidak diubah dari sini.");
  }
  if (entity === "contact") return saveContact(args);
  const data = cleanData(entity, args.data);
  if (entity === "hardware" || entity === "service") {
    await saveSiteArray(entity === "hardware" ? "hardware" : "services", externalId, data);
    return { ok: true, externalId, updatedAt: new Date().toISOString() };
  }
  const table = ENTITY_TABLE[entity];
  if (!table) throw new Error(`Modul ${entity} belum tersambung.`);
  const idField = entity === "contentSection" || entity === "setting" ? "key" : "id";
  const existing = await getRows(
    `/rest/v1/${table}?select=${idField}&${idField}=eq.${encodeURIComponent(externalId)}&limit=1`,
  );
  if (existing.length) {
    const patch = { ...data };
    delete patch[idField];
    await rest("PATCH", `/rest/v1/${table}?${idField}=eq.${encodeURIComponent(externalId)}`, patch);
  } else {
    const insert = { ...data };
    if (idField === "id" && isUuid(externalId)) insert.id = externalId;
    if (idField === "key") insert.key = externalId;
    const out = (await rest("POST", `/rest/v1/${table}`, [insert], {
      Prefer: "return=representation",
    })) as Row[];
    const newId = Array.isArray(out) && out[0]?.id ? String(out[0].id) : externalId;
    return { ok: true, externalId: newId, updatedAt: new Date().toISOString() };
  }
  return { ok: true, externalId, updatedAt: new Date().toISOString() };
}

/* Simpan satu baris settings apa adanya (profil usaha, multi-rekening,
   QRIS). Proxy menormalisasi bank_info/qris_url dan mempertahankan
   nomor rekening lama per id bila nomornya tidak diketik ulang. */
async function saveSettingValue(key: string, value: unknown): Promise<{ ok: true }> {
  const existing = await getRows(
    `/rest/v1/settings?select=key&key=eq.${encodeURIComponent(key)}&limit=1`,
  );
  const out = existing.length
    ? await rest("PATCH", `/rest/v1/settings?key=eq.${encodeURIComponent(key)}`, { value }, {
        Prefer: "return=representation",
      })
    : await rest("POST", "/rest/v1/settings", [{ key, value }], {
        Prefer: "return=representation",
      });
  const savedRow = Array.isArray(out) ? (out[0] as Row | undefined) : undefined;
  if (!savedRow || String(savedRow.key ?? "") !== key) {
    throw new Error("Pengaturan belum terkonfirmasi tersimpan. Muat ulang data untuk memeriksa isi terakhirnya.");
  }
  return { ok: true as const };
}

/* Baca satu baris site_content langsung dari server (tanpa cache
   lokal). Editor koleksi daftar memakai ini tepat sebelum simpan
   supaya simpan dari tab/cache basi tidak menimpa perubahan yang
   lebih baru di item lain (lost update blob JSONB utuh). */
export type SiteContentSnapshot = {
  value: unknown;
  updatedAt: string | null;
  exists: boolean;
};

/* Snapshot + penanda versi baris. updated_at tidak punya trigger
   otomatis di database, jadi simpan berkunci di bawah ikut
   menaikkannya; tanpa itu dua simpan berurutan tidak bisa
   dibedakan versinya. */
async function getSiteContentSnapshot(key: string): Promise<SiteContentSnapshot> {
  const rowsIn = await getRows(
    `/rest/v1/site_content?select=key,value,updated_at&key=eq.${encodeURIComponent(key)}&limit=1`,
  );
  const row = rowsIn[0];
  return {
    value: row?.value ?? null,
    updatedAt: typeof row?.updated_at === "string" ? row.updated_at : null,
    exists: Boolean(row),
  };
}

/* Simpan hanya bila baris belum berubah sejak snapshot dibaca
   (compare-and-swap pada updated_at). Baris yang berubah di
   tengah jalan ditolak dengan error spesifik, bukan ditimpa
   diam-diam — ini menutup jeda baca-segar → simpan. */
async function saveSiteContentValueIfUnchanged(
  key: string,
  value: unknown,
  snapshot: SiteContentSnapshot,
): Promise<{ ok: true }> {
  const updated_at = new Date().toISOString();
  if (!snapshot.exists) {
    const out = await rest("POST", "/rest/v1/site_content", [{ key, value, updated_at }], {
      Prefer: "return=representation",
    }).catch((e: unknown) => {
      const status = (e as { status?: number } | null)?.status;
      const msg = e instanceof Error ? e.message : "";
      if (status === 409 || /duplicate|already exists|23505/i.test(msg)) {
        throw new Error(
          "Data ini baru saja dibuat/diubah di tempat lain. Muat ulang halaman lalu edit lagi supaya tidak ada yang tertimpa.",
          { cause: e },
        );
      }
      throw e;
    });
    const savedRow = Array.isArray(out) ? (out[0] as Row | undefined) : undefined;
    if (!savedRow || String(savedRow.key ?? "") !== key) {
      throw new Error("Konten belum terkonfirmasi tersimpan. Muat ulang data untuk memeriksa isi terakhirnya.");
    }
    return { ok: true as const };
  }
  const versionFilter = snapshot.updatedAt
    ? `&updated_at=eq.${encodeURIComponent(snapshot.updatedAt)}`
    : "&updated_at=is.null";
  const out = await rest(
    "PATCH",
    `/rest/v1/site_content?key=eq.${encodeURIComponent(key)}${versionFilter}`,
    { value, updated_at },
    { Prefer: "return=representation" },
  );
  const savedRow = Array.isArray(out) ? (out[0] as Row | undefined) : undefined;
  if (!savedRow) {
    throw new Error(
      "Data ini baru saja berubah di tempat lain. Muat ulang halaman lalu edit lagi supaya perubahan terakhir tidak tertimpa.",
    );
  }
  if (String(savedRow.key ?? "") !== key) {
    throw new Error("Konten belum terkonfirmasi tersimpan. Muat ulang data untuk memeriksa isi terakhirnya.");
  }
  return { ok: true as const };
}

/* Simpan satu baris site_content (mis. visiMisi Company) utuh;
   baris belum ada dibuat, sudah ada diperbarui, balikan diverifikasi. */
async function saveSiteContentValue(key: string, value: unknown): Promise<{ ok: true }> {
  const existing = await getRows(
    `/rest/v1/site_content?select=key&key=eq.${encodeURIComponent(key)}&limit=1`,
  );
  const out = existing.length
    ? await rest("PATCH", `/rest/v1/site_content?key=eq.${encodeURIComponent(key)}`, { value }, {
        Prefer: "return=representation",
      })
    : await rest("POST", "/rest/v1/site_content", [{ key, value }], {
        Prefer: "return=representation",
      });
  const savedRow = Array.isArray(out) ? (out[0] as Row | undefined) : undefined;
  if (!savedRow || String(savedRow.key ?? "") !== key) {
    throw new Error("Konten belum terkonfirmasi tersimpan. Muat ulang data untuk memeriksa isi terakhirnya.");
  }
  return { ok: true as const };
}

/* ---------- Cloudinary (gambar publik; docs/17-cloudinary.md) ----------
   Status + tanda tangan dari server sendiri (/api/cloudinary-sign,
   ter-gate sesi admin); secret tidak pernah ke browser. Env masih
   kosong = belum siap, pemanggil memakai jalur lama apa adanya. */
async function cloudinaryStatus(): Promise<CloudinaryStatus> {
  await refreshToken();
  const call = () => fetch("/api/cloudinary-sign", {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "x-session-key": token },
  });
  let r = await call();
  if (r.status === 401) {
    await refreshToken(true);
    r = await call();
    if (r.status === 401) throw new AuthRequiredError();
  }
  const body = (await r.json().catch(() => null)) as Row | null;
  if (!r.ok || !body) throw new Error("Status Cloudinary belum bisa dibaca.");
  return {
    ok: body.ok === true,
    ready: body.ready === true,
    signedReady: body.signedReady === true,
    unsignedReady: body.unsignedReady === true,
    missing: Array.isArray(body.missing) ? body.missing.map(String) : [],
    cloudName: String(body.cloudName ?? ""),
    uploadPreset: String(body.uploadPreset ?? ""),
    folderBase: String(body.folderBase ?? "control"),
    projectFolder: String(body.projectFolder ?? body.folderBase ?? "control"),
    projectFolders: Array.isArray(body.projectFolders)
      ? body.projectFolders.map(String)
      : [...CLOUDINARY_PROJECT_FOLDERS],
  };
}

/** Unggah lewat Cloudinary (signed dulu, gagal coba unsigned).
 *  Mengembalikan null bila Cloudinary belum diatur di server —
 *  pemanggil lanjut jalur lama. Gagal unggah saat sudah diatur
 *  diteruskan sebagai error, tidak diam-diam pindah jalur. */
/* Cloud name + preset unsigned bukan rahasia (docs/17-cloudinary.md);
   bawaan ini sama dengan server (_cloudinary-core.js) agar unggah gambar
   publik tetap jalan sebelum env server diisi. */
const CLOUDINARY_DEFAULT_CLOUD_NAME = "khljyz4o";
const CLOUDINARY_DEFAULT_UPLOAD_PRESET = "kasol-unsigned";

async function uploadViaCloudinaryResult(
  file: File,
  folder: CloudinaryFolder,
  options: CloudinaryUploadOptions = {},
): Promise<CloudinaryUploadResult | null> {
  const status = await cloudinaryStatus();
  await refreshToken();
  return uploadCloudinary(
    {
      cloudName: status.cloudName || CLOUDINARY_DEFAULT_CLOUD_NAME,
      uploadPreset: status.uploadPreset || CLOUDINARY_DEFAULT_UPLOAD_PRESET,
      signEndpoint: "/api/cloudinary-sign",
      headers: { "x-session-key": token },
      folderBase: status.folderBase,
      signedReady: status.signedReady,
    },
    file,
    folder,
    options,
  );
}

async function uploadViaCloudinary(
  file: File,
  folder: CloudinaryFolder,
  options: CloudinaryUploadOptions = {},
): Promise<string | null> {
  const result = await uploadViaCloudinaryResult(file, folder, options);
  return result?.secureUrl ?? null;
}

/** Tes unggah dari kartu Pengaturan: membuktikan jalur Cloudinary
 *  jalan tanpa menyimpan URL ke pengaturan mana pun. Folder tujuan
 *  <proyek>/tes; proyek dipilih pemilik di kartu (bawaan control). */
async function testCloudinaryUpload(
  file: File,
  project: string = "control",
): Promise<{ ok: true; url: string; folder: string }> {
  if (!(CLOUDINARY_PROJECT_FOLDERS as readonly string[]).includes(project)) {
    throw new Error("Folder proyek tes unggah tidak dikenal.");
  }
  const folder = cloudinaryProjectFolder(project as CloudinaryProject, "tes");
  const url = await uploadViaCloudinary(file, folder);
  if (!url) throw new Error("Tes unggah belum berhasil. Coba lagi sebentar lagi.");
  return { ok: true as const, url, folder };
}

/** Logo perusahaan lewat Cloudinary (control/logo); null = belum diatur, pakai jalur lama. */
async function uploadLogoImage(file: File): Promise<string | null> {
  return uploadViaCloudinary(file, cloudinaryProjectFolder("control", "logo"));
}

const OWNER_PHOTO_SLUG = "foto-owner-kasir-solo";
const OWNER_PHOTO_FOLDER = cloudinaryProjectFolder("company", "avatar");

/**
 * Siapkan foto sebelum upload sesuai aturan SEO Cloudinary: nama
 * berkas deskriptif, WebP ringan, EXIF dibuang oleh canvas. Aspek
 * asli dipertahankan; pemotongan tampil dilakukan object-fit.
 */
async function prepareSeoWebp(
  file: File,
  opts: { slug: string; label: string; widths: number[]; maxHeightRatio: number; targetBytes: number },
): Promise<File> {
  if (!/^image\/(?:png|jpe?g|webp)$/i.test(file.type)) {
    throw new Error(`${opts.label} harus PNG, JPG, atau WebP.`);
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error(`${opts.label} terlalu besar. Pilih foto maksimal 10 MB.`);
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`${opts.label} belum bisa dibaca.`));
      img.src = objectUrl;
    });
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error(`${opts.label} belum bisa dibaca.`);
    }
    let smallest: Blob | null = null;
    for (const maxWidth of opts.widths) {
      const scale = Math.min(
        1,
        maxWidth / image.naturalWidth,
        (maxWidth * opts.maxHeightRatio) / image.naturalHeight,
      );
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error(`${opts.label} belum bisa disiapkan.`);
      context.drawImage(image, 0, 0, width, height);
      for (const quality of [0.86, 0.78, 0.7, 0.62]) {
        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, "image/webp", quality);
        });
        if (!blob || blob.type !== "image/webp") continue;
        if (!smallest || blob.size < smallest.size) smallest = blob;
        if (blob.size <= opts.targetBytes) {
          return new File([blob], `${opts.slug}.webp`, {
            type: "image/webp",
            lastModified: Date.now(),
          });
        }
      }
    }
    if (!smallest) throw new Error(`${opts.label} belum bisa disiapkan sebagai WebP ringan.`);
    return new File([smallest], `${opts.slug}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/* Cermin foto owner ke about.founder.portrait (+en): sumber kebenaran
   tetap settings.owner_photo; founder.portrait hanya cermin agar modul
   Tentang Company membaca foto yang sama. Gagal cermin tidak membatalkan
   simpan utama. */
async function syncOwnerPortraitMirror(url: string): Promise<void> {
  try {
    const rows = await getRows("/rest/v1/site_content?select=key,value&key=eq.about&limit=1");
    const current = (rows[0]?.value ?? null) as Row | null;
    if (!current || typeof current !== "object") return;
    const founder = { ...((current.founder as Row) ?? {}), portrait: url };
    const en = { ...((current.en as Row) ?? {}) };
    en.founder = { ...((en.founder as Row) ?? {}), portrait: url };
    await saveSiteContentValue("about", { ...current, founder, en });
  } catch { /* cermin gagal: sumber utama sudah tersimpan */ }
}

/**
 * Foto owner untuk halaman Tentang Company. URL publik + alt/judul +
 * public_id disimpan satu sumber di settings.owner_photo; Company
 * membaca field url. Tidak ada jalur data URL: foto publik memang
 * harus berupa URL publik Cloudinary company/avatar.
 */
async function uploadOwnerPhoto(
  file: File,
  companyName: string,
): Promise<{ ok: true; url: string; alt: string; title: string; public_id: string }> {
  const name = companyName.trim() || "PT Mesin Kasir Solo";
  const alt = `Foto owner ${name}`;
  const title = `Owner ${name}`;
  // Slug SEO + penanda unik per unggahan: jalur unsigned tidak boleh
  // menimpa aset lama, jadi nama tetap akan bentrok saat foto diganti
  // kedua kali. URL hasil tetap disimpan utuh di settings.owner_photo.
  const slug = `${OWNER_PHOTO_SLUG}-${Date.now().toString(36)}`;
  const prepared = await prepareSeoWebp(file, {
    slug, label: "Foto owner",
    widths: [900, 768, 640], maxHeightRatio: 4 / 3, targetBytes: 300 * 1024,
  });
  const result = await uploadViaCloudinaryResult(prepared, OWNER_PHOTO_FOLDER, {
    publicId: slug,
    altText: alt,
    title,
    overwrite: true,
  });
  if (!result) {
    throw new Error("Foto owner belum bisa diunggah. Coba lagi sebentar lagi.");
  }
  if (result.publicId !== `${OWNER_PHOTO_FOLDER}/${slug}`) {
    throw new Error("Foto terunggah ke folder Cloudinary yang tidak sesuai, jadi belum disimpan.");
  }
  const saved = {
    url: result.secureUrl,
    alt,
    title,
    public_id: result.publicId,
  };
  await saveSettingValue("owner_photo", saved);
  await syncOwnerPortraitMirror(saved.url);
  return { ok: true as const, ...saved };
}

/** Hapus foto owner dari pengaturan; Company kembali ke placeholder/fallback. */
async function deleteOwnerPhoto(): Promise<{ ok: true }> {
  await saveSettingValue("owner_photo", { url: "" });
  await syncOwnerPortraitMirror("");
  return { ok: true as const };
}

const HERO_PHOTO_SLUG = "foto-hero-beranda-kasir-solo";
const HERO_PHOTO_FOLDER = cloudinaryProjectFolder("company", "hero");

/**
 * Foto hero beranda Company — pengaturan TERPISAH dari foto owner:
 * disimpan di settings.hero_photo {url, alt, title, public_id} dan
 * TIDAK dicerminkan ke about.founder.portrait. Mengganti/menghapus
 * foto hero tidak menyentuh foto owner, begitu pula sebaliknya.
 */
async function uploadHeroPhoto(
  file: File,
  companyName: string,
): Promise<{ ok: true; url: string; alt: string; title: string; public_id: string }> {
  const name = companyName.trim() || "PT Mesin Kasir Solo";
  const alt = `Foto hero beranda ${name}`;
  const title = `Hero beranda ${name}`;
  const slug = `${HERO_PHOTO_SLUG}-${Date.now().toString(36)}`;
  const prepared = await prepareSeoWebp(file, {
    slug, label: "Foto hero beranda",
    widths: [1600, 1280, 960], maxHeightRatio: 3 / 4, targetBytes: 450 * 1024,
  });
  const result = await uploadViaCloudinaryResult(prepared, HERO_PHOTO_FOLDER, {
    publicId: slug,
    altText: alt,
    title,
    overwrite: true,
  });
  if (!result) {
    throw new Error("Foto hero beranda belum bisa diunggah. Coba lagi sebentar lagi.");
  }
  if (result.publicId !== `${HERO_PHOTO_FOLDER}/${slug}`) {
    throw new Error("Foto terunggah ke folder Cloudinary yang tidak sesuai, jadi belum disimpan.");
  }
  const saved = {
    url: result.secureUrl,
    alt,
    title,
    public_id: result.publicId,
  };
  await saveSettingValue("hero_photo", saved);
  return { ok: true as const, ...saved };
}

/** Hapus foto hero beranda saja; foto owner/portrait tidak disentuh. */
async function deleteHeroPhoto(): Promise<{ ok: true }> {
  await saveSettingValue("hero_photo", { url: "" });
  return { ok: true as const };
}

const PROJECT_GALLERY_FOLDER = cloudinaryProjectFolder("company", "portofolio");

const seoSlug = (value: string): string =>
  value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 72)
    .replace(/-+$/g, "") || "proyek";

/**
 * Foto galeri proyek portofolio Company: unggah ke Cloudinary
 * company/portofolio dengan nama SEO dari judul/klien proyek, lalu
 * pemanggil menyimpan {url, alt, title, public_id} ke field
 * gallery proyek itu di site_content.projects. Tanpa jalur data
 * URL — alamat foto publik memang URL Cloudinary di database.
 */
async function uploadProjectGalleryPhoto(
  file: File,
  projectLabel: string,
  urutan: number,
): Promise<{ ok: true; url: string; alt: string; title: string; public_id: string }> {
  const label = projectLabel.trim() || "Proyek Kasir Solo";
  const alt = `${label} — foto ${Math.max(1, Math.round(urutan))}`;
  const title = alt;
  const slug = `portofolio-${seoSlug(label)}-${Date.now().toString(36)}`;
  const prepared = await prepareSeoWebp(file, {
    slug, label: "Foto galeri proyek",
    widths: [1600, 1280, 1024], maxHeightRatio: 3 / 4, targetBytes: 500 * 1024,
  });
  const result = await uploadViaCloudinaryResult(prepared, PROJECT_GALLERY_FOLDER, {
    publicId: slug,
    altText: alt,
    title,
  });
  if (!result) {
    throw new Error("Foto galeri belum bisa diunggah. Coba lagi, atau tempel tautan foto Cloudinary yang sudah ada.");
  }
  if (result.publicId !== `${PROJECT_GALLERY_FOLDER}/${slug}`) {
    throw new Error("Foto terunggah ke folder Cloudinary yang tidak sesuai, jadi belum disimpan.");
  }
  return {
    ok: true as const,
    url: result.secureUrl,
    alt,
    title,
    public_id: result.publicId,
  };
}

const HARDWARE_PHOTO_FOLDER = cloudinaryProjectFolder("company", "produk");

/**
 * Foto hardware Company: unggah ke Cloudinary company/produk
 * dengan nama SEO dari nama hardware, lalu pemanggil menyimpan
 * URL-nya ke field image/gallery item itu di site_content.hardware
 * (galeri hardware berupa daftar URL, beda dari galeri portofolio).
 */
async function uploadHardwarePhoto(
  file: File,
  hardwareLabel: string,
  urutan: number,
): Promise<{ ok: true; url: string; alt: string; title: string; public_id: string }> {
  const label = hardwareLabel.trim() || "Hardware Kasir Solo";
  const alt = `${label} — foto ${Math.max(1, Math.round(urutan))}`;
  const slug = `hardware-${seoSlug(label)}-${Date.now().toString(36)}`;
  const prepared = await prepareSeoWebp(file, {
    slug, label: "Foto hardware",
    widths: [1600, 1280, 1024], maxHeightRatio: 3 / 4, targetBytes: 500 * 1024,
  });
  const result = await uploadViaCloudinaryResult(prepared, HARDWARE_PHOTO_FOLDER, {
    publicId: slug,
    altText: alt,
    title: alt,
  });
  if (!result) {
    throw new Error("Foto hardware belum bisa diunggah. Coba lagi, atau tempel tautan foto Cloudinary yang sudah ada.");
  }
  if (result.publicId !== `${HARDWARE_PHOTO_FOLDER}/${slug}`) {
    throw new Error("Foto terunggah ke folder Cloudinary yang tidak sesuai, jadi belum disimpan.");
  }
  return { ok: true as const, url: result.secureUrl, alt, title: alt, public_id: result.publicId };
}

const ARTICLE_COVER_FOLDER = cloudinaryProjectFolder("company", "artikel");

/**
 * Sampul artikel Wawasan Company: unggah ke Cloudinary
 * company/artikel dengan nama SEO dari judul artikel, lalu pemanggil
 * menyimpan URL + alt/judul + public_id ke item artikel itu di
 * site_content.artikel. Tanpa jalur data URL.
 */
async function uploadArticlePhoto(
  file: File,
  articleTitle: string,
): Promise<{ ok: true; url: string; alt: string; title: string; public_id: string }> {
  const title = articleTitle.trim() || "Artikel Kasir Solo";
  const alt = title.slice(0, 240);
  const slug = `artikel-${seoSlug(title)}-${Date.now().toString(36)}`;
  const prepared = await prepareSeoWebp(file, {
    slug, label: "Sampul artikel",
    widths: [1600, 1280, 1024], maxHeightRatio: 3 / 4, targetBytes: 500 * 1024,
  });
  const result = await uploadViaCloudinaryResult(prepared, ARTICLE_COVER_FOLDER, {
    publicId: slug,
    altText: alt,
    title: alt,
  });
  if (!result) {
    throw new Error("Sampul artikel belum bisa diunggah. Coba lagi, atau tempel tautan foto Cloudinary yang sudah ada.");
  }
  if (result.publicId !== `${ARTICLE_COVER_FOLDER}/${slug}`) {
    throw new Error("Foto terunggah ke folder Cloudinary yang tidak sesuai, jadi belum disimpan.");
  }
  return { ok: true as const, url: result.secureUrl, alt, title: alt, public_id: result.publicId };
}

/* Unggah gambar QRIS merchant: Cloudinary bila sudah diatur di
   server, selain itu jalur lama lewat proxy (bucket qris, nama
   merchant-qris.*). URL publiknya disimpan ke settings.qris_url;
   cache-buster jalur lama supaya gambar baru langsung tampil walau
   nama berkasnya sama. */
async function uploadQrisImage(file: File): Promise<{ ok: true; url: string }> {
  if (!/^image\/(?:png|jpe?g|webp)$/i.test(file.type)) {
    throw new Error("Gambar QRIS harus PNG, JPG, atau WebP.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Gambar QRIS terlalu besar. Pilih gambar maksimal 5 MB.");
  }
  const cloudinaryUrl = await uploadViaCloudinary(file, cloudinaryProjectFolder("control", "qris"));
  if (cloudinaryUrl) {
    await saveSettingValue("qris_url", { url: cloudinaryUrl });
    return { ok: true as const, url: cloudinaryUrl };
  }
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("Gambar QRIS belum bisa dibaca."));
    reader.readAsDataURL(file);
  });
  await refreshToken();
  const call = () =>
    fetch("/api/rest", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "x-session-key": token },
      body: JSON.stringify({
        storage: true,
        bucket: "qris",
        filename: `merchant-qris.${ext}`,
        contentType: file.type,
        data,
      }),
    });
  let r = await call();
  if (r.status === 401) {
    await refreshToken(true);
    r = await call();
    if (r.status === 401) throw new AuthRequiredError();
  }
  const body = (await r.json().catch(() => null)) as Row | null;
  if (!r.ok || !body?.publicUrl) {
    throw new Error("Gambar QRIS belum bisa diunggah. Coba lagi sebentar lagi.");
  }
  const url = `${String(body.publicUrl)}?v=${Date.now()}`;
  await saveSettingValue("qris_url", { url });
  return { ok: true as const, url };
}

/* Status tindak lanjut request katalog mitra — nilai persis check
   constraint public.product_requests (docs/product-requests.migration.sql).
   Label tampilan ada di App.tsx; "selesai" adalah status akhir
   disetujui/selesai, tidak ada nilai "disetujui" di database. */
const PRODUCT_REQUEST_STATUSES = new Set([
  "baru", "ditinjau", "dihubungi", "selesai", "ditolak", "spam",
]);

async function setProductRequestStatus(args: { id: string; status: string }): Promise<{ ok: true; status: string }> {
  const id = String(args.id || "").trim();
  const status = String(args.status || "").trim().toLowerCase();
  if (!id) throw new Error("Request ini belum punya kode data, jadi statusnya belum bisa diubah.");
  if (!PRODUCT_REQUEST_STATUSES.has(status)) {
    throw new Error("Status request tidak dikenal. Muat ulang data lalu coba lagi.");
  }
  const out = (await rest(
    "PATCH",
    `/rest/v1/product_requests?id=eq.${encodeURIComponent(id)}`,
    { status },
    { Prefer: "return=representation" },
  )) as Row[];
  const row = Array.isArray(out) ? out[0] : null;
  if (!row || String(row.status || "") !== status) {
    throw new Error("Status request belum terkonfirmasi tersimpan. Muat ulang data untuk memeriksa status terakhirnya.");
  }
  return { ok: true as const, status };
}

/* Penanda eksekusi pencari kerja Grow Up — upsert per link postingan
   ke grow_up_job_seeker_status. marked_via membedakan tanda manual
   dan otomatis saat link postingan dibuka; menyalin saran balasan
   tidak menandai entri (keputusan pemilik 2026-12-14). Batalkan
   tanda menulis status belum + marked_* kosong (constraint
   konsistensi tabel). Hasil dibaca ulang dari representasi balikan. */
const GROW_UP_MARKED_VIA = new Set(["manual", "otomatis_buka_link"]);

async function setGrowUpSeekerStatus(args: {
  link: string;
  status: "belum" | "sudah_dibalas";
  markedVia?: string;
}): Promise<{ ok: true; status: string }> {
  const link = String(args.link || "").trim();
  if (!/^https?:\/\/\S+$/.test(link) || link.length > 2048) {
    throw new Error("Link postingan ini tidak dikenal, jadi penandanya belum bisa disimpan.");
  }
  const done = args.status === "sudah_dibalas";
  const markedVia = done ? String(args.markedVia || "manual") : null;
  if (done && !GROW_UP_MARKED_VIA.has(markedVia as string)) {
    throw new Error("Cara penanda tidak dikenal. Muat ulang data lalu coba lagi.");
  }
  const now = new Date().toISOString();
  const out = (await rest(
    "POST",
    "/rest/v1/grow_up_job_seeker_status?on_conflict=link",
    {
      link,
      status: done ? "sudah_dibalas" : "belum",
      marked_via: markedVia,
      marked_at: done ? now : null,
      updated_at: now,
    },
    { Prefer: "resolution=merge-duplicates,return=representation" },
  )) as Row[];
  const row = Array.isArray(out) ? out[0] : null;
  if (!row || String(row.status || "") !== (done ? "sudah_dibalas" : "belum")) {
    throw new Error("Penanda belum terkonfirmasi tersimpan. Muat ulang data untuk memeriksa status terakhirnya.");
  }
  return { ok: true as const, status: String(row.status) };
}

/* Tandai notifikasi admin sudah dibaca — PATCH admin_notifications
   is_read=true + read_at=now(), hasil diverifikasi dari representasi
   balikan agar badge tidak berkurang sebelum tersimpan. Tanpa ids =
   semua yang belum dibaca. Tabel sudah ada di Supabase (RLS tanpa
   policy publik, akses lewat proxy admin). */
async function markAdminNotificationsRead(args: { ids?: string[] }): Promise<{ ok: true; count: number }> {
  const ids = (args.ids ?? []).map((x) => String(x || "").trim()).filter(Boolean);
  const filter = ids.length > 0
    ? `id=in.(${ids.map((id) => encodeURIComponent(id)).join(",")})`
    : "is_read=eq.false";
  const out = (await rest(
    "PATCH",
    `/rest/v1/admin_notifications?${filter}`,
    { is_read: true, read_at: new Date().toISOString() },
    { Prefer: "return=representation" },
  )) as Row[];
  const updated = Array.isArray(out) ? out : [];
  if (ids.length > 0 && updated.length !== ids.length) {
    throw new Error("Notifikasi belum terkonfirmasi tersimpan sebagai sudah dibaca. Muat ulang data untuk memeriksa status terakhirnya.");
  }
  if (updated.some((r) => r.is_read !== true)) {
    throw new Error("Notifikasi belum terkonfirmasi tersimpan sebagai sudah dibaca. Muat ulang data untuk memeriksa status terakhirnya.");
  }
  return { ok: true as const, count: updated.length };
}

async function deleteCrudRecord(args: { entity: string; externalId: string; origin: string }) {
  const { entity, externalId } = args;
  if (!DELETE_ENTITIES.has(entity)) {
    throw new Error("Data ini tidak dihapus dari Control demi menjaga riwayat.");
  }
  if (entity === "contact") return archiveContact(externalId);
  if (entity === "hardware" || entity === "service") {
    await saveSiteArray(entity === "hardware" ? "hardware" : "services", externalId, null);
    return { ok: true as const, externalId };
  }
  const table = ENTITY_TABLE[entity];
  if (!table) throw new Error(`Modul ${entity} belum tersambung.`);
  await rest("DELETE", `/rest/v1/${table}?id=eq.${encodeURIComponent(externalId)}`);
  return { ok: true as const, externalId };
}

/* ---------- CMS blueprint Ide Bisnis (privat, tayang diterbitkan) ----------
   Satu editor untuk semua blueprint: dokumen di
   ide_bisnis_cms_documents per slug (termasuk draf di luar katalog
   jualan). Status Draf/Tayang di editor menentukan status kartu dan,
   untuk blueprint yang sudah masuk katalog, status/visible entri
   katalognya. Tayang menerbitkan salinan ke site_content
   ide_bisnis_cms_<slug>; kembali ke Draf menarik terbitan itu. */
const cmsPublicKey = blueprintPublicKey;

export type BlueprintCmsResult = {
  exists: boolean;
  slug: string;
  title: string;
  status: "draf" | "tayang" | "belum";
  content: import("./cms/types").CmsContent | null;
  updatedAt: string | null;
};

/* Status editor HANYA dari baris ide_bisnis_cms_documents.
   Tanpa baris dokumen statusnya "belum" — tidak ada fallback
   draf/tayang dari katalog jualan atau terbitan site_content. */
async function getBlueprintCms(args: { slug: string; title?: string }): Promise<BlueprintCmsResult> {
  const slug = args.slug.trim();
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,title,status,content,meta,created_at,updated_at&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const row = docs[0];
  if (!row) {
    return {
      exists: false, slug, title: args.title ?? slug,
      status: "belum", content: null, updatedAt: null,
    };
  }
  const raw = row.content as Row | null;
  const content = ((raw?.content ?? raw) ?? null) as import("./cms/types").CmsContent | null;
  const docStatus = String(row.status ?? "").toLowerCase();
  return {
    exists: true, slug,
    title: String(row.title ?? args.title ?? slug),
    status: docStatus === "published" ? "tayang" : docStatus === "draft" ? "draf" : "belum",
    content,
    updatedAt: (row.updated_at as string) ?? null,
  };
}

async function saveBlueprintCms(args: {
  slug: string; title: string; status: string; content: unknown;
}) {
  const slug = args.slug.trim();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error("Alamat blueprint tidak valid.");
  if (args.status !== "tayang" && args.status !== "draf") {
    throw new Error("Pilih status Draf atau Tayang dulu sebelum menyimpan.");
  }
  const tayang = args.status === "tayang";
  const status = tayang ? "published" : "draft";
  const now = new Date().toISOString();
  const publicKey = cmsPublicKey(slug);
  if (tayang) {
    const contentError = publishableContentError(args.content);
    if (contentError) throw new Error(contentError);
  }
  const existing = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,meta&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const oldMeta = (existing[0]?.meta ?? {}) as Row;
  const catalogRows = await getRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  const catalog = Array.isArray(catalogRows[0]?.value) ? catalogRows[0].value : [];
  /* Revisi optimasi bukan blueprint baru. Bila blueprint utamanya
     ada, revisi hanya boleh disimpan Draf; menerbitkannya terpisah
     membuat katalog/terbitan dobel (kasus Es Teh Jumbo). Data revisi
     tidak dihapus — terapkan isinya ke blueprint utama di editor. */
  const baseSlug = revisionBaseSlug(slug);
  if (tayang && baseSlug) {
    const baseDocs = await getRows(
      `/rest/v1/ide_bisnis_cms_documents?select=slug&slug=eq.${encodeURIComponent(baseSlug)}&limit=1`,
    );
    const baseInCatalog = catalog.some(
      (entry) => String((entry as Row)?.slug ?? "").toLowerCase() === baseSlug,
    );
    if (baseDocs.length || baseInCatalog) {
      throw new Error(
        `Ini revisi dari blueprint ${baseSlug}, bukan blueprint baru. ` +
        "Simpan sebagai Draf, lalu terapkan isinya ke blueprint utama sebelum Tayang.",
      );
    }
  }
  await rest(
    "POST",
    "/rest/v1/ide_bisnis_cms_documents?on_conflict=slug",
    [{
      slug,
      title: args.title.trim() || slug,
      status,
      content: args.content,
      meta: {
        ...oldMeta,
        public_key: publicKey,
        ...(tayang ? { published_at: now } : { unpublished_at: now }),
      },
      updated_at: now,
    }],
    { Prefer: "resolution=merge-duplicates,return=representation" },
  );
  // Terbitan publik mengikuti tombol Draf/Tayang.
  const imageUrl = blueprintImageUrl(oldMeta);
  const category = blueprintCategory(oldMeta);
  const estimate = blueprintEstimate(oldMeta);
  const startTime = blueprintStartTime(oldMeta);
  const pubs = await getRows(`/rest/v1/site_content?select=key,value&key=eq.${publicKey}`);
  /* SEO per blueprint tidak boleh hilang saat simpan CMS membangun
     ulang terbitan publik: meta.seo menang, terbitan lama fallback. */
  const seo = blueprintSeo(oldMeta, (pubs[0]?.value ?? {}) as Row);
  if (tayang) {
    const value = withBlueprintSeo(withBlueprintStartTime(withBlueprintEstimate(withBlueprintCategory(withBlueprintImage(
      { status: "tayang", slug, title: args.title, content: args.content, updatedAt: now },
      imageUrl,
    ), category), estimate), startTime), seo);
    if (pubs.length) await rest("PATCH", `/rest/v1/site_content?key=eq.${publicKey}`, { value });
    else await rest("POST", "/rest/v1/site_content", [{ key: publicKey, value }]);
  } else if (pubs.length) {
    const old = (pubs[0]?.value ?? {}) as Row;
    await rest("PATCH", `/rest/v1/site_content?key=eq.${publicKey}`, {
      value: withBlueprintSeo(withBlueprintStartTime(withBlueprintEstimate(withBlueprintCategory(
        withBlueprintImage({ ...old, status: "draf", updatedAt: now }, imageUrl || blueprintImageUrl(old)),
        category || blueprintCategory(old),
      ), blueprintEstimate(oldMeta, old)), startTime || blueprintStartTime(old)), seo),
    });
  }
  /* Entri katalog jualan mengikuti status editor. Web Ide Bisnis
     membaca daftar jualan dari ide_bisnis_catalog, BUKAN dari
     dokumen CMS — jadi Tayang untuk blueprint baru (belum ada
     entri katalog) wajib MEMBUAT entri katalognya dari
     meta.pricing, kalau tidak blueprint tayang di Control tapi
     tidak pernah nongol di web. Entri yang sudah ada: status/
     visible mengikuti editor. Paket katalog menang atas meta.pricing
     termasuk saklar free (gratis hanya free:true, harga kosong saja
     bukan gratis); meta hanya mengisi paket yang belum ada. */
  const pricing = (oldMeta.pricing ?? {}) as Row;
  const pricingPackages = (pricing.packages ?? {}) as Record<string, Row>;
  const counts = (oldMeta.counts ?? {}) as Row;
  const contentRow = (args.content ?? {}) as Row;
  const nestedRow = (contentRow.content ?? {}) as Row;
  const chapterCount = Array.isArray(contentRow.chapters)
    ? contentRow.chapters.length
    : Array.isArray(nestedRow.chapters)
      ? nestedRow.chapters.length
      : Number(oldMeta.chapterCount ?? counts.chapters ?? 0) || 0;
  const catalogKey = String(oldMeta.key ?? "") || `IB-${slug.toUpperCase()}`;
  /* Entri dobel slug/key sama tidak dihapus: satu entri utama
     mengikuti editor, sisanya disembunyikan berpenanda duplicateOf. */
  const { catalog: next, changed } = syncCatalogEntries({
    catalog,
    slug,
    key: catalogKey,
    tayang,
    now,
    patchPrimary: (e) => {
      const oldPkgs = (e.packages ?? {}) as Record<string, Row>;
      /* Paket yang sengaja dihapus tidak dihidupkan lagi dari
         meta.pricing maupun sisa entri katalog lama. */
      const deleted = normalizeDeletedBlueprintPackages(e, oldMeta);
      /* Label kanonis per kunci (template SOP vs aplikasi+template
         tidak dobel lagi); harga/free apa adanya. */
      const packages: Record<string, Row> = withCanonicalBlueprintPackageLabels({
        ...withoutDeletedBlueprintPackages(oldPkgs, deleted),
      }, e.bundleApp || pricing.bundleApp || oldMeta.bundleApp);
      for (const [pkgKey, metaPkg] of Object.entries(pricingPackages)) {
        if (!Object.prototype.hasOwnProperty.call(packages, pkgKey)
          && !deleted.some((d) => d.key === pkgKey)) {
          packages[pkgKey] = withCanonicalBlueprintPackageLabels({
            [pkgKey]: { ...metaPkg, price: metaPkg.price ?? null },
          }, e.bundleApp || pricing.bundleApp || oldMeta.bundleApp)[pkgKey]!;
        }
      }
      const { duplicateOf: _duplicateOf, ...restEntry } = e;
      return withDeletedBlueprintPackages(withBlueprintStartTime(withBlueprintEstimate(withBlueprintCategory(withBlueprintImage({
        ...restEntry,
        key: String(e.key ?? "") || catalogKey,
        name: args.title.trim() || e.name || slug,
        bundleApp: e.bundleApp || pricing.bundleApp || oldMeta.bundleApp || "",
        chapterCount: chapterCount || e.chapterCount || 0,
        packages,
      }, imageUrl || blueprintImageUrl(e)), category || blueprintCategory(e)), blueprintEstimate(oldMeta, e)),
      startTime || blueprintStartTime(e)),
      deleted.filter((d) => !Object.prototype.hasOwnProperty.call(packages, d.key)));
    },
    createPrimary: () => {
      const maxOrder = catalog.reduce(
        (m, e) => Math.max(m, Number((e as Row)?.orderIndex ?? 0) || 0), 0,
      );
      const deleted = normalizeDeletedBlueprintPackages(oldMeta);
      return withDeletedBlueprintPackages(withBlueprintSeo(withBlueprintStartTime(withBlueprintEstimate(withBlueprintCategory(withBlueprintImage({
        key: catalogKey,
        slug,
        name: args.title.trim() || slug,
        description: String(oldMeta.description ?? oldMeta.tagline ?? ""),
        bundleApp: String(pricing.bundleApp ?? oldMeta.bundleApp ?? ""),
        chapterCount,
        packages: withCanonicalBlueprintPackageLabels(
          withoutDeletedBlueprintPackages(pricingPackages, deleted),
          pricing.bundleApp || oldMeta.bundleApp,
        ),
        orderIndex: maxOrder + 1,
      }, imageUrl), category), estimate), startTime), seo), deleted);
    },
  });
  /* Entri katalog revisi optimasi blueprint ini juga disembunyikan:
     revisi bukan blueprint jualan terpisah, entri tampilnya yang
     membuat katalog dobel dan badge sinkron tidak hilang. Datanya
     tidak dihapus, hanya draft + tidak visible + duplicateOf. */
  let catalogChanged = changed;
  const finalCatalog = next.map((entry) => {
    const entrySlug = String(entry.slug ?? "").toLowerCase();
    if (revisionBaseSlug(entrySlug) !== slug) return entry;
    if (entry.status === "draft" && entry.visible === false && entry.duplicateOf === slug) return entry;
    catalogChanged = true;
    return { ...entry, status: "draft", visible: false, duplicateOf: slug, updatedAt: now };
  });
  if (catalogChanged) {
    if (catalogRows.length) {
      await rest("PATCH", "/rest/v1/site_content?key=eq.ide_bisnis_catalog", { value: finalCatalog });
    } else {
      await rest("POST", "/rest/v1/site_content", [{ key: "ide_bisnis_catalog", value: finalCatalog }]);
    }
  }
  return { ok: true as const, updatedAt: now };
}

/** Sinkronkan blueprint yang sudah ada tanpa mengubah isinya:
    status editor diteruskan ke katalog jualan + terbitan publik.
    Untuk data lama yang published tapi katalog/terbitannya tertinggal
    (atau katalog tampil padahal editor Draf). Tidak menghapus apa pun. */
async function syncBlueprintPublication(args: { slug: string }) {
  const slug = args.slug.trim();
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,title,status,content&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const doc = docs[0];
  if (!doc) throw new Error("Dokumen blueprint belum ada di editor.");
  const docStatus = String(doc.status ?? "").toLowerCase();
  if (docStatus !== "published" && docStatus !== "draft") {
    throw new Error("Status blueprint belum jelas. Buka editor lalu pilih Draf atau Tayang.");
  }
  await saveBlueprintCms({
    slug,
    title: String(doc.title ?? slug),
    status: docStatus === "published" ? "tayang" : "draf",
    content: doc.content,
  });
  /* Baca kembali hasil sinkron dari Supabase dan laporkan sisa
     masalahnya apa adanya — UI tidak boleh bilang berhasil bila
     badge "Perlu sinkron" sebenarnya masih ada. */
  const [freshDocs, catalogRows, publicRows] = await Promise.all([
    getRows("/rest/v1/ide_bisnis_cms_documents?select=slug,status&order=updated_at.desc"),
    getRows("/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog"),
    getRows(`/rest/v1/site_content?select=key,value&key=eq.${cmsPublicKey(slug)}`),
  ]);
  const catalog = Array.isArray(catalogRows[0]?.value) ? (catalogRows[0].value as Row[]) : [];
  const mine = catalog.filter((e) => String(e?.slug ?? "").toLowerCase() === slug);
  const revisionEntries = catalog.filter(
    (e) => revisionBaseSlug(String(e?.slug ?? "").toLowerCase()) === slug,
  );
  const primary = mine.find((e) => e.visible === true || String(e.status ?? "").toLowerCase() === "tampil") ?? mine[0];
  const publicValue = (publicRows[0]?.value ?? {}) as Row;
  const issues = blueprintSyncIssues({
    status: docStatus === "published" ? "tayang" : "draf",
    inCatalog: mine.length > 0,
    catalogStatus: String(primary?.status ?? "").toLowerCase(),
    catalogVisible: primary?.visible === true,
    catalogDuplicates: activeCatalogDuplicateCount([...mine.filter((e) => e !== primary), ...revisionEntries]),
    publicStatus: String(publicValue.status ?? "").toLowerCase(),
    publicChapters: publicChapterCount(publicValue),
    publishedRevisions: freshDocs.filter(
      (d) => revisionBaseSlug(String(d.slug ?? "").toLowerCase()) === slug
        && String(d.status ?? "").toLowerCase() === "published",
    ).length,
  });
  return {
    ok: issues.length === 0,
    remainingIssues: issues.map((issue) => BLUEPRINT_SYNC_ISSUE_LABEL[issue]),
  };
}

/** Ganti status blueprint dari modal detail (tombol Draft /
    Tayangkan di footer) tanpa membuka editor: isi dokumen yang
    sudah tersimpan diteruskan apa adanya ke saveBlueprintCms,
    jadi katalog jualan + terbitan publik ikut status barunya
    dan isi kosong tetap ditolak saat Tayang. Tanpa dokumen
    editor belum bisa diganti statusnya — buat dulu di editor. */
async function setBlueprintStatus(args: { slug: string; status: "draf" | "tayang" }) {
  const slug = args.slug.trim();
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,title,status,content&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const doc = docs[0];
  if (!doc) throw new Error("Dokumen blueprint belum ada. Buka editor konten dulu untuk membuatnya.");
  await saveBlueprintCms({
    slug,
    title: String(doc.title ?? slug),
    status: args.status,
    content: doc.content,
  });
  return { ok: true as const, status: args.status };
}

/** Harga paket blueprint tinggal di konten blueprint (entri katalog
    per blueprint), bukan di kartu produk Ide Bisnis. */
async function saveBlueprintPrices(args: {
  slug: string;
  name?: string;
  key?: string;
  chapterCount?: number;
  bundleApp?: string;
  tayang?: boolean;
  packages: Record<string, { label?: string; price: number | null; priceBefore: number | null; free?: boolean }>;
  /* Paket yang sengaja dihapus; daftar paket di atas adalah daftar
     akhir, paket yang tidak ada di dalamnya ikut terhapus dari
     katalog + meta.pricing dan ditandai di sini supaya tidak
     dihidupkan lagi saat sinkron. Paket yang ditambah kembali
     (ada di packages) otomatis lepas dari daftar ini. */
  deletedPackages?: DeletedBlueprintPackage[];
}) {
  const rowsIn = await getRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  const catalog = Array.isArray(rowsIn[0]?.value) ? rowsIn[0].value : [];
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,meta&slug=eq.${encodeURIComponent(args.slug)}`,
  );
  const imageUrl = blueprintImageUrl((docs[0]?.meta ?? {}) as Row);
  const category = blueprintCategory((docs[0]?.meta ?? {}) as Row);
  const estimate = blueprintEstimate((docs[0]?.meta ?? {}) as Row);
  const startTime = blueprintStartTime((docs[0]?.meta ?? {}) as Row);
  const now = new Date().toISOString();
  /* Gerbang terakhir anti-dobel: kunci/label dobel ditolak, label
     kanonis per kunci, free eksplisit dipertahankan semua kunci
     (katalog + meta.pricing menulis hasil normalisasi yang sama).
     bundleApp efektif dari argumen/katalog/meta menentukan slot
     template salah kunci dipindah atau tetap paket aplikasi. */
  const catalogEntry = catalog.find((entry) => {
    const e = (entry ?? {}) as Row;
    return String(e.slug ?? "").toLowerCase() === args.slug.toLowerCase();
  }) as Row | undefined;
  const metaPricing = ((docs[0]?.meta ?? {}) as Row).pricing as Row | undefined;
  const normalizedPackages = normalizeBlueprintPackagesForSave(
    Object.entries(args.packages),
    args.bundleApp || catalogEntry?.bundleApp || metaPricing?.bundleApp,
  );
  const packages: Record<string, Row> = { ...normalizedPackages };
  const catalogKey = args.key || `IB-${args.slug.toUpperCase()}`;
  const deletedPackages = normalizeDeletedBlueprintPackages(
    { deletedPackages: args.deletedPackages ?? [] },
    (docs[0]?.meta ?? {}) as Row,
    ...catalog.filter((entry) => {
      const e = (entry ?? {}) as Row;
      return String(e.slug ?? "").toLowerCase() === args.slug.toLowerCase()
        || String(e.key ?? "").toUpperCase() === catalogKey.toUpperCase();
    }),
  ).filter((d) => !Object.prototype.hasOwnProperty.call(normalizedPackages, d.key));
  /* Satu entri utama per slug/key; entri dobel disembunyikan
     berpenanda duplicateOf, tidak dihapus. Blueprint di luar katalog:
     simpan harga membuat entri katalognya (draft tetap tidak tampil). */
  const { catalog: next } = syncCatalogEntries({
    catalog,
    slug: args.slug,
    key: args.key || `IB-${args.slug.toUpperCase()}`,
    tayang: Boolean(args.tayang),
    createWhenDraft: true,
    now,
    patchPrimary: (e) => {
      const oldPkgs = (e.packages ?? {}) as Record<string, Row>;
      /* Daftar paket dari UI adalah daftar akhir: paket lama yang
         tidak dikirim lagi berarti dihapus, bukan dipertahankan. */
      const merged: Record<string, Row> = {};
      for (const [key, pkg] of Object.entries(normalizedPackages)) {
        merged[key] = {
          ...(oldPkgs[key] ?? {}),
          label: pkg.label,
          price: pkg.price,
          priceBefore: pkg.priceBefore,
          free: pkg.free,
        };
      }
      const { duplicateOf: _duplicateOf, ...restEntry } = e;
      return withDeletedBlueprintPackages(withBlueprintStartTime(withBlueprintEstimate(withBlueprintCategory(withBlueprintImage({
        ...restEntry,
        key: String(e.key ?? "") || args.key || `IB-${args.slug.toUpperCase()}`,
        name: args.name || e.name || args.slug,
        bundleApp: args.bundleApp || e.bundleApp || "",
        chapterCount: args.chapterCount || e.chapterCount || 0,
        packages: merged,
      }, imageUrl || blueprintImageUrl(e)), category || blueprintCategory(e)), blueprintEstimate(estimate, e)),
      startTime || blueprintStartTime(e)),
      deletedPackages);
    },
    createPrimary: () => {
      const maxOrder = catalog.reduce(
        (m, e) => Math.max(m, Number((e as Row)?.orderIndex ?? 0) || 0), 0,
      );
      return withDeletedBlueprintPackages(withBlueprintStartTime(withBlueprintEstimate(withBlueprintCategory(withBlueprintImage({
        key: args.key || `IB-${args.slug.toUpperCase()}`,
        slug: args.slug,
        name: args.name || args.slug,
        description: "",
        bundleApp: args.bundleApp || "",
        chapterCount: args.chapterCount ?? 0,
        packages,
        orderIndex: maxOrder + 1,
      }, imageUrl), category), estimate), startTime), deletedPackages);
    },
  });
  if (rowsIn.length) {
    await rest("PATCH", "/rest/v1/site_content?key=eq.ide_bisnis_catalog", { value: next });
  } else {
    await rest("POST", "/rest/v1/site_content", [{ key: "ide_bisnis_catalog", value: next }]);
  }
  /* Samakan meta.pricing dokumen CMS dengan harga yang baru disimpan
     supaya editor Draft Blueprint selalu membaca harga yang sama dari
     meta.pricing. Hanya kolom meta yang disentuh — status dokumen
     (draft/published) tetap apa adanya. */
  if (docs.length) {
    const oldMeta = (docs[0]?.meta ?? {}) as Row;
    const oldPricing = (oldMeta.pricing ?? {}) as Row;
    const oldPricingPackages = (oldPricing.packages ?? {}) as Record<string, Row>;
    const pricingPackages: Record<string, Row> = {};
    for (const [key, pkg] of Object.entries(normalizedPackages)) {
      pricingPackages[key] = {
        ...(oldPricingPackages[key] ?? {}),
        label: pkg.label,
        price: pkg.price,
        priceBefore: pkg.priceBefore,
        free: pkg.free,
      };
    }
    const {
      deletedPackages: _oldDeleted, deletedPackageKeys: _oldDeletedKeys,
      ...restPricing
    } = oldPricing;
    await rest(
      "PATCH",
      `/rest/v1/ide_bisnis_cms_documents?slug=eq.${encodeURIComponent(args.slug)}`,
      {
        meta: {
          ...oldMeta,
          pricing: {
            ...restPricing,
            bundleApp: args.bundleApp
              || String(oldPricing.bundleApp ?? oldMeta.bundleApp ?? ""),
            packages: pricingPackages,
            ...(deletedPackages.length > 0 ? { deletedPackages } : {}),
          },
        },
        updated_at: now,
      },
    );
  }
  return { ok: true as const, updatedAt: now };
}

/** Gambar blueprint: kanonis di meta.image_url dokumen CMS,
    disalin ke image_url + imageUrl entri katalog dan terbitan web
    supaya Control, katalog jualan, dan web membaca nilai yang sama.
    Kosong menghapus gambar dari ketiganya. Status tayang/draft dan
    isi blueprint tidak disentuh. */
async function saveBlueprintImage(args: {
  slug: string;
  key?: string;
  imageUrl: string;
}) {
  const slug = args.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error("Alamat blueprint tidak valid.");
  const imageUrl = args.imageUrl.trim();
  if (imageUrl) {
    let parsed: URL;
    try {
      parsed = new URL(imageUrl);
    } catch {
      throw new Error("Alamat gambar tidak valid. Isi URL gambar yang lengkap.");
    }
    if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || parsed.username || parsed.password) {
      throw new Error("Alamat gambar harus berupa URL http atau https tanpa kata sandi.");
    }
  }
  const now = new Date().toISOString();
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,meta&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const catalogRows = await getRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  const catalog = Array.isArray(catalogRows[0]?.value) ? catalogRows[0].value : [];
  const key = String(args.key ?? "").trim().toUpperCase();
  const matchesCatalog = (entry: unknown) => {
    const e = (entry ?? {}) as Row;
    return String(e.slug ?? "").toLowerCase() === slug
      || (key !== "" && String(e.key ?? "").toUpperCase() === key);
  };
  if (!docs.length && !catalog.some(matchesCatalog)) {
    throw new Error("Blueprint tidak ditemukan. Muat ulang data lalu coba lagi.");
  }
  if (docs.length) {
    const oldMeta = (docs[0]?.meta ?? {}) as Row;
    const meta = { ...oldMeta } as Row;
    if (imageUrl) meta.image_url = imageUrl;
    else delete meta.image_url;
    await rest(
      "PATCH",
      `/rest/v1/ide_bisnis_cms_documents?slug=eq.${encodeURIComponent(slug)}`,
      { meta, updated_at: now },
    );
  }
  if (catalog.some(matchesCatalog)) {
    const next = catalog.map((entry) => matchesCatalog(entry)
      ? { ...withBlueprintImage((entry ?? {}) as Row, imageUrl), updatedAt: now }
      : entry);
    await rest("PATCH", "/rest/v1/site_content?key=eq.ide_bisnis_catalog", { value: next });
  }
  const publicKey = cmsPublicKey(slug);
  const pubs = await getRows(`/rest/v1/site_content?select=key,value&key=eq.${publicKey}`);
  if (pubs.length) {
    const old = (pubs[0]?.value ?? {}) as Row;
    await rest("PATCH", `/rest/v1/site_content?key=eq.${publicKey}`, {
      value: { ...withBlueprintImage(old, imageUrl), updatedAt: now },
    });
  }
  return { ok: true as const, imageUrl, updatedAt: now };
}

/** Kategori blueprint: kanonis di meta.category dokumen CMS,
    disalin ke category + kategori entri katalog dan terbitan web
    supaya Control, filter katalog web, dan terbitan membaca nilai
    yang sama. Kosong menghapus kategori dari ketiganya. Status
    tayang/draft dan isi blueprint tidak disentuh. */
async function saveBlueprintCategory(args: {
  slug: string;
  key?: string;
  category: string;
}) {
  const slug = args.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error("Alamat blueprint tidak valid.");
  const category = args.category.trim().replace(/\s+/g, " ");
  if (category.length > 60) throw new Error("Kategori terlalu panjang. Maksimal 60 karakter.");
  const now = new Date().toISOString();
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,meta&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const catalogRows = await getRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  const catalog = Array.isArray(catalogRows[0]?.value) ? catalogRows[0].value : [];
  const key = String(args.key ?? "").trim().toUpperCase();
  const matchesCatalog = (entry: unknown) => {
    const e = (entry ?? {}) as Row;
    return String(e.slug ?? "").toLowerCase() === slug
      || (key !== "" && String(e.key ?? "").toUpperCase() === key);
  };
  if (!docs.length && !catalog.some(matchesCatalog)) {
    throw new Error("Blueprint tidak ditemukan. Muat ulang data lalu coba lagi.");
  }
  if (docs.length) {
    const oldMeta = (docs[0]?.meta ?? {}) as Row;
    const meta = { ...oldMeta } as Row;
    if (category) meta.category = category;
    else delete meta.category;
    delete meta.kategori;
    await rest(
      "PATCH",
      `/rest/v1/ide_bisnis_cms_documents?slug=eq.${encodeURIComponent(slug)}`,
      { meta, updated_at: now },
    );
  }
  if (catalog.some(matchesCatalog)) {
    const next = catalog.map((entry) => matchesCatalog(entry)
      ? { ...withBlueprintCategory((entry ?? {}) as Row, category), updatedAt: now }
      : entry);
    await rest("PATCH", "/rest/v1/site_content?key=eq.ide_bisnis_catalog", { value: next });
  }
  const publicKey = cmsPublicKey(slug);
  const pubs = await getRows(`/rest/v1/site_content?select=key,value&key=eq.${publicKey}`);
  if (pubs.length) {
    const old = (pubs[0]?.value ?? {}) as Row;
    await rest("PATCH", `/rest/v1/site_content?key=eq.${publicKey}`, {
      value: { ...withBlueprintCategory(old, category), updatedAt: now },
    });
  }
  return { ok: true as const, category, updatedAt: now };
}

/** Waktu mulai blueprint: kanonis di meta.waktuMulai dokumen CMS,
    disalin ke waktuMulai + waktu_mulai entri katalog dan terbitan
    web supaya Control dan kartu web ("Mulai 1–2 minggu") membaca
    nilai yang sama. Kosong menghapusnya dari ketiganya. Status
    tayang/draft dan isi blueprint tidak disentuh. */
async function saveBlueprintStartTime(args: {
  slug: string;
  key?: string;
  startTime: string;
}) {
  const slug = args.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error("Alamat blueprint tidak valid.");
  const startTime = args.startTime.trim().replace(/\s+/g, " ");
  if (startTime.length > 60) throw new Error("Waktu mulai terlalu panjang. Maksimal 60 karakter.");
  const now = new Date().toISOString();
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,meta&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const catalogRows = await getRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  const catalog = Array.isArray(catalogRows[0]?.value) ? catalogRows[0].value : [];
  const key = String(args.key ?? "").trim().toUpperCase();
  const matchesCatalog = (entry: unknown) => {
    const e = (entry ?? {}) as Row;
    return String(e.slug ?? "").toLowerCase() === slug
      || (key !== "" && String(e.key ?? "").toUpperCase() === key);
  };
  if (!docs.length && !catalog.some(matchesCatalog)) {
    throw new Error("Blueprint tidak ditemukan. Muat ulang data lalu coba lagi.");
  }
  if (docs.length) {
    const oldMeta = (docs[0]?.meta ?? {}) as Row;
    const meta = { ...oldMeta } as Row;
    if (startTime) meta.waktuMulai = startTime;
    else delete meta.waktuMulai;
    delete meta.waktu_mulai;
    delete meta.startTime;
    delete meta.start_time;
    delete meta.mulai;
    await rest(
      "PATCH",
      `/rest/v1/ide_bisnis_cms_documents?slug=eq.${encodeURIComponent(slug)}`,
      { meta, updated_at: now },
    );
  }
  if (catalog.some(matchesCatalog)) {
    const next = catalog.map((entry) => matchesCatalog(entry)
      ? { ...withBlueprintStartTime((entry ?? {}) as Row, startTime), updatedAt: now }
      : entry);
    await rest("PATCH", "/rest/v1/site_content?key=eq.ide_bisnis_catalog", { value: next });
  }
  const publicKey = cmsPublicKey(slug);
  const pubs = await getRows(`/rest/v1/site_content?select=key,value&key=eq.${publicKey}`);
  if (pubs.length) {
    const old = (pubs[0]?.value ?? {}) as Row;
    await rest("PATCH", `/rest/v1/site_content?key=eq.${publicKey}`, {
      value: { ...withBlueprintStartTime(old, startTime), updatedAt: now },
    });
  }
  return { ok: true as const, startTime, updatedAt: now };
}

/** SEO blueprint: kanonis di meta.seo dokumen CMS, disalin ke
    `seo` entri katalog dan terbitan publik (yang dibaca web:
    title/description/keywords/faq). Harga/paket/status tidak
    disentuh. Semua kosong menghapus seo dari ketiganya. */
async function saveBlueprintSeo(args: {
  slug: string;
  key?: string;
  seo: BlueprintSeo;
}) {
  const slug = args.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error("Alamat blueprint tidak valid.");
  const seo = normalizeBlueprintSeo(args.seo);
  if (seo.title.length > 120) throw new Error("Judul SEO terlalu panjang. Maksimal 120 karakter.");
  if (seo.description.length > 320) throw new Error("Deskripsi SEO terlalu panjang. Maksimal 320 karakter.");
  if (seo.faq.some((f) => !f.q || !f.a)) {
    throw new Error("FAQ SEO belum lengkap: tiap FAQ wajib pertanyaan dan jawaban.");
  }
  const now = new Date().toISOString();
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,meta&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const catalogRows = await getRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  const catalog = Array.isArray(catalogRows[0]?.value) ? catalogRows[0].value : [];
  const key = String(args.key ?? "").trim().toUpperCase();
  const matchesCatalog = (entry: unknown) => {
    const e = (entry ?? {}) as Row;
    return String(e.slug ?? "").toLowerCase() === slug
      || (key !== "" && String(e.key ?? "").toUpperCase() === key);
  };
  if (!docs.length && !catalog.some(matchesCatalog)) {
    throw new Error("Blueprint tidak ditemukan. Muat ulang data lalu coba lagi.");
  }
  if (docs.length) {
    const oldMeta = (docs[0]?.meta ?? {}) as Row;
    const meta = withBlueprintSeo({ ...oldMeta }, seo);
    await rest(
      "PATCH",
      `/rest/v1/ide_bisnis_cms_documents?slug=eq.${encodeURIComponent(slug)}`,
      { meta, updated_at: now },
    );
  }
  if (catalog.some(matchesCatalog)) {
    const next = catalog.map((entry) => matchesCatalog(entry)
      ? { ...withBlueprintSeo((entry ?? {}) as Row, seo), updatedAt: now }
      : entry);
    await rest("PATCH", "/rest/v1/site_content?key=eq.ide_bisnis_catalog", { value: next });
  }
  const publicKey = cmsPublicKey(slug);
  const pubs = await getRows(`/rest/v1/site_content?select=key,value&key=eq.${publicKey}`);
  if (pubs.length) {
    const old = (pubs[0]?.value ?? {}) as Row;
    await rest("PATCH", `/rest/v1/site_content?key=eq.${publicKey}`, {
      value: { ...withBlueprintSeo(old, seo), updatedAt: now },
    });
  }
  return { ok: true as const, seo, updatedAt: now };
}

/** Estimasi blueprint: kanonis di meta.estimate dokumen CMS,
    disalin ke estimate entri katalog dan terbitan web. Semua field
    kosong menghapus estimasi dari ketiganya. Status/isi tidak disentuh. */
async function saveBlueprintEstimate(args: {
  slug: string;
  key?: string;
  estimate: BlueprintEstimate;
}) {
  const slug = args.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error("Alamat blueprint tidak valid.");
  const estimate = blueprintEstimate(args.estimate);
  for (const v of Object.values(estimate)) {
    if (v && v.length > 60) throw new Error("Estimasi terlalu panjang. Maksimal 60 karakter per field.");
  }
  const now = new Date().toISOString();
  const docs = await getRows(
    `/rest/v1/ide_bisnis_cms_documents?select=slug,meta&slug=eq.${encodeURIComponent(slug)}&order=updated_at.desc`,
  );
  const catalogRows = await getRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  const catalog = Array.isArray(catalogRows[0]?.value) ? catalogRows[0].value : [];
  const key = String(args.key ?? "").trim().toUpperCase();
  const matchesCatalog = (entry: unknown) => {
    const e = (entry ?? {}) as Row;
    return String(e.slug ?? "").toLowerCase() === slug
      || (key !== "" && String(e.key ?? "").toUpperCase() === key);
  };
  if (!docs.length && !catalog.some(matchesCatalog)) {
    throw new Error("Blueprint tidak ditemukan. Muat ulang data lalu coba lagi.");
  }
  if (docs.length) {
    const oldMeta = (docs[0]?.meta ?? {}) as Row;
    const meta = { ...oldMeta } as Row;
    const has = Boolean(estimate.modal || estimate.margin || estimate.bep || estimate.balikModal);
    if (has) {
      meta.estimate = estimate;
      const detailed = (oldMeta.estimates ?? {}) as Row;
      meta.estimates = {
        ...detailed,
        modalLabel: estimate.modal ?? detailed.modalLabel ?? null,
        margin: estimate.margin ?? detailed.margin ?? null,
        bep: estimate.bep ?? detailed.bep ?? null,
        balikModal: estimate.balikModal ?? detailed.balikModal ?? null,
      };
      meta.modalEstimate = estimate.modal;
      meta.marginEstimate = estimate.margin;
      meta.bepEstimate = estimate.bep;
      meta.balikModalEstimate = estimate.balikModal;
    } else {
      /* Hapus juga alias lama, kalau tidak estimasi yang sudah
         dikosongkan hidup lagi dari modalEstimate dkk saat dibaca. */
      delete meta.estimate; delete meta.estimates;
      delete meta.modalEstimate; delete meta.marginEstimate;
      delete meta.bepEstimate; delete meta.balikModalEstimate;
      delete meta.modalLabel;
    }
    delete meta.estimasi;
    await rest(
      "PATCH",
      `/rest/v1/ide_bisnis_cms_documents?slug=eq.${encodeURIComponent(slug)}`,
      { meta, updated_at: now },
    );
  }
  if (catalog.some(matchesCatalog)) {
    const next = catalog.map((entry) => matchesCatalog(entry)
      ? { ...withBlueprintEstimate((entry ?? {}) as Row, estimate), updatedAt: now }
      : entry);
    await rest("PATCH", "/rest/v1/site_content?key=eq.ide_bisnis_catalog", { value: next });
  }
  const publicKey = cmsPublicKey(slug);
  const pubs = await getRows(`/rest/v1/site_content?select=key,value&key=eq.${publicKey}`);
  if (pubs.length) {
    const old = (pubs[0]?.value ?? {}) as Row;
    await rest("PATCH", `/rest/v1/site_content?key=eq.${publicKey}`, {
      value: { ...withBlueprintEstimate(old, estimate), updatedAt: now },
    });
  }
  return { ok: true as const, estimate, updatedAt: now };
}


/** Kartu Pilihan blueprint: daftar slug terurut adalah daftar akhir
    pilihan pemilik. Kanonis di meta.featured/meta.featuredOrder
    dokumen CMS, salinan persis featured/featuredOrder di entri
    katalog jualan yang dibaca web Ide Bisnis. Hanya blueprint
    tayang (dokumen published) yang tampil di katalog
    (status tampil + visible) boleh dipilih — divalidasi ulang dari
    data segar sebelum menulis. Entri dobel/revisi dibersihkan dari
    featured. Urutan dinormalisasi 1..N tanpa celah. updatedAt entri
    katalog dan updated_at dokumen sengaja tidak diubah supaya
    urutan "terbaru" katalog web tidak bergeser. */
async function saveBlueprintFeatured(args: { slugs: string[] }) {
  const slugs = args.slugs.map((slug) => slug.trim().toLowerCase()).filter(Boolean);
  if (new Set(slugs).size !== slugs.length) {
    throw new Error("Kartu Pilihan tidak boleh dobel.");
  }
  for (const slug of slugs) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
      throw new Error("Alamat blueprint tidak valid.");
    }
  }
  const [docs, catalogRows] = await Promise.all([
    getRows("/rest/v1/ide_bisnis_cms_documents?select=slug,status,meta&order=updated_at.desc"),
    getRows("/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog"),
  ]);
  const catalog = (Array.isArray(catalogRows[0]?.value)
    ? catalogRows[0].value : []) as Row[];
  const docBySlug = new Map<string, Row>();
  for (const doc of docs) {
    const slug = String(doc.slug ?? "").toLowerCase();
    if (slug && !docBySlug.has(slug)) docBySlug.set(slug, doc);
  }
  const entrySlug = (entry: Row) => String(entry.slug ?? "").toLowerCase();
  /* Entri utama per slug: yang tampil di katalog menang, entri
     dobel berpenanda duplicateOf tidak pernah jadi utama. */
  const primaryBySlug = new Map<string, Row>();
  for (const entry of catalog) {
    const slug = entrySlug(entry);
    if (!slug || entry.duplicateOf) continue;
    const current = primaryBySlug.get(slug);
    const score = (e: Row) =>
      (String(e.status ?? "").toLowerCase() === "tampil" ? 2 : 0)
      + (e.visible === true ? 1 : 0);
    if (!current || score(entry) > score(current)) primaryBySlug.set(slug, entry);
  }
  for (const slug of slugs) {
    const doc = docBySlug.get(slug);
    const entry = primaryBySlug.get(slug);
    const tayang = String(doc?.status ?? "").toLowerCase() === "published";
    const tampil = entry !== undefined
      && String(entry.status ?? "").toLowerCase() === "tampil"
      && entry.visible === true;
    if (!tayang || !tampil) {
      throw new Error(
        `Blueprint ${slug} belum tayang dan tampil di katalog, ` +
        "jadi belum bisa jadi Kartu Pilihan. Muat ulang data lalu coba lagi.",
      );
    }
  }
  const orderBySlug = new Map(slugs.map((slug, i) => [slug, i + 1]));
  /* Meta CMS: pilihan ditulis, yang dilepas dihapus field-nya
     (tidak ada field = bukan pilihan). */
  for (const doc of docBySlug.values()) {
    const slug = String(doc.slug ?? "").toLowerCase();
    const oldMeta = (doc.meta ?? {}) as Row;
    const order = orderBySlug.get(slug) ?? null;
    const meta = { ...oldMeta } as Row;
    if (order !== null) {
      meta.featured = true;
      meta.featuredOrder = order;
    } else {
      delete meta.featured;
      delete meta.featuredOrder;
    }
    if (JSON.stringify(meta) === JSON.stringify(oldMeta)) continue;
    await rest(
      "PATCH",
      `/rest/v1/ide_bisnis_cms_documents?slug=eq.${encodeURIComponent(slug)}`,
      { meta },
    );
  }
  const nextCatalog = catalog.map((entry) => {
    const slug = entrySlug(entry);
    const order = primaryBySlug.get(slug) === entry
      ? orderBySlug.get(slug) ?? null
      : null;
    return withBlueprintFeatured(entry, order);
  });
  if (catalogRows.length) {
    await rest("PATCH", "/rest/v1/site_content?key=eq.ide_bisnis_catalog", { value: nextCatalog });
  } else if (slugs.length > 0) {
    throw new Error("Katalog Ide Bisnis belum ada. Muat ulang data lalu coba lagi.");
  }
  /* Baca ulang katalog: pilihan yang tersimpan harus persis daftar
     yang diminta, urut featuredOrder. */
  const freshRows = await getRows(
    "/rest/v1/site_content?select=key,value&key=eq.ide_bisnis_catalog",
  );
  const fresh = (Array.isArray(freshRows[0]?.value)
    ? freshRows[0].value : []) as Row[];
  const saved = fresh
    .filter((entry) => entry.featured === true)
    .sort((a, b) => Number(a.featuredOrder ?? 99) - Number(b.featuredOrder ?? 99))
    .map(entrySlug);
  if (JSON.stringify(saved) !== JSON.stringify(slugs)) {
    throw new Error("Kartu Pilihan belum tersimpan persis. Muat ulang data lalu coba lagi.");
  }
  return { ok: true as const, featured: slugs };
}

/* Bukti pembayaran pesanan Ide Bisnis: gambar privat di bucket
   `bukti` dibuka lewat signed URL berumur pendek dari /api/rest
   (storageSign). Yang tampil di kartu thumbnail terkompres
   (thumbnailUrl); gambar asli (url) hanya untuk preview saat diklik.
   Berlaku semua status pesanan, termasuk yang sudah terverifikasi.
   Path-nya hanya lewat sesaat, tidak dirender/disimpan. */
async function orderPaymentProof(args: { orderId: string }): Promise<{
  hasProof: boolean;
  uploadedAt: string | null;
  url: string | null;
  thumbnailUrl: string | null;
}> {
  const rowsIn = await getRows(
    `/rest/v1/ide_bisnis_orders?id=eq.${encodeURIComponent(args.orderId)}` +
      `&select=id,status,proof_path,proof_uploaded_at&limit=1`,
  );
  const order = rowsIn[0];
  if (!order) {
    throw new Error(
      "Pesanan tidak ditemukan. Muat ulang daftar pesanan lalu coba lagi.",
    );
  }
  const uploadedAt =
    typeof order.proof_uploaded_at === "string" && order.proof_uploaded_at
      ? order.proof_uploaded_at
      : null;
  const proofPath =
    typeof order.proof_path === "string" ? order.proof_path.trim() : "";
  if (!proofPath) return { hasProof: false, uploadedAt, url: null, thumbnailUrl: null };
  await refreshToken();
  const call = () =>
    fetch("/api/rest", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "x-session-key": token },
      body: JSON.stringify({
        storageSign: true,
        bucket: "bukti",
        path: proofPath,
        orderId: args.orderId,
        unitId: "",
      }),
    });
  let r = await call();
  if (r.status === 401) {
    await refreshToken(true);
    r = await call();
    if (r.status === 401) throw new AuthRequiredError();
  }
  const body = (await r.json().catch(() => null)) as Row | null;
  const url = body && typeof body.url === "string" ? body.url : "";
  if (!r.ok || !url.startsWith("https://")) {
    throw new Error("Bukti pembayaran belum bisa dibuka. Coba lagi sebentar lagi.");
  }
  const thumbnailUrl =
    body && typeof body.thumbnailUrl === "string" && body.thumbnailUrl.startsWith("https://")
      ? body.thumbnailUrl
      : null;
  return { hasProof: true, uploadedAt, url, thumbnailUrl };
}

/* Foto bukti pembayaran aplikasi klien: gambar privat di bucket
   `bukti` (clients.bukti_url) dibuka lewat signed URL berumur pendek
   dari /api/rest (storageSign, kepemilikan unit divalidasi server).
   Yang tampil di kartu thumbnail terkompres (thumbnailUrl); gambar
   asli (url) hanya untuk preview saat diklik. Berlaku semua status
   klien. Path hanya lewat sesaat. */
async function clientPaymentProof(args: { clientId: string }): Promise<{
  hasProof: boolean;
  uploadedAt: string | null;
  url: string | null;
  thumbnailUrl: string | null;
}> {
  const rowsIn = await getRows(
    `/rest/v1/clients?id=eq.${encodeURIComponent(args.clientId)}` +
      `&select=id,unit_id,status,bukti_url&limit=1`,
  );
  const client = rowsIn[0];
  if (!client) {
    throw new Error(
      "Klien tidak ditemukan. Muat ulang daftar klien lalu coba lagi.",
    );
  }
  const proofPath =
    typeof client.bukti_url === "string" ? client.bukti_url.trim() : "";
  if (!proofPath) return { hasProof: false, uploadedAt: null, url: null, thumbnailUrl: null };
  const unitId =
    typeof client.unit_id === "string" ? client.unit_id.trim() : "";
  if (!unitId) {
    throw new Error(
      "Bukti pembayaran belum bisa dibuka karena unit klien belum tercatat.",
    );
  }
  await refreshToken();
  const call = () =>
    fetch("/api/rest", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "x-session-key": token },
      body: JSON.stringify({
        storageSign: true,
        bucket: "bukti",
        path: proofPath,
        orderId: "",
        unitId,
      }),
    });
  let r = await call();
  if (r.status === 401) {
    await refreshToken(true);
    r = await call();
    if (r.status === 401) throw new AuthRequiredError();
  }
  const body = (await r.json().catch(() => null)) as Row | null;
  const url = body && typeof body.url === "string" ? body.url : "";
  if (!r.ok || !url.startsWith("https://")) {
    throw new Error("Bukti pembayaran belum bisa dibuka. Coba lagi sebentar lagi.");
  }
  const thumbnailUrl =
    body && typeof body.thumbnailUrl === "string" && body.thumbnailUrl.startsWith("https://")
      ? body.thumbnailUrl
      : null;
  return { hasProof: true, uploadedAt: null, url, thumbnailUrl };
}

/* Uji koneksi layanan AI: key tersimpan dipakai server-side lewat
   providerId (diikat ke alamat tersimpan), tidak pernah ke browser. */
async function testAiProvider(args: {
  providerId: string;
  baseUrl: string;
  model?: string;
  /* Key yang baru diketik di form (belum tersimpan); kosong = pakai
     key tersimpan server-side lewat providerId. */
  apiKey?: string;
  apiKeys?: string[];
}): Promise<{ ok: boolean; ms: number; models: string[]; detail: string; reply: string; attempts: Row[]; keyMasked: string }> {
  await refreshToken();
  const call = () =>
    fetch("/api/rest", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "x-session-key": token },
      body: JSON.stringify({
        aiTest: true,
        providerId: args.providerId,
        baseUrl: args.baseUrl,
        model: args.model ?? "",
        ...(args.apiKey ? { apiKey: args.apiKey } : {}),
        ...(args.apiKeys?.length ? { apiKeys: args.apiKeys } : {}),
      }),
    });
  let r = await call();
  if (r.status === 401) {
    await refreshToken(true);
    r = await call();
    if (r.status === 401) throw new AuthRequiredError();
  }
  const body = (await r.json().catch(() => null)) as Row | null;
  if (!r.ok || !body) throw new Error("Uji koneksi belum bisa dijalankan. Coba lagi sebentar lagi.");
  return {
    ok: body.ok === true,
    ms: Number(body.ms ?? 0),
    models: Array.isArray(body.models) ? body.models.map(String) : [],
    detail: String(body.detail ?? (body.status ? `HTTP ${body.status}` : "")),
    reply: String(body.reply ?? ""),
    attempts: Array.isArray(body.attempts) ? body.attempts as Row[] : [],
    keyMasked: String(body.keyMasked ?? ""),
  };
}

/* Asisten AI: pertanyaan dijawab server lewat gateway Otak AI Global;
   API key provider tidak pernah sampai ke browser. */
async function askAiAssistant(args: { question: string; assistant?: "mitra" | "ide_bisnis"; persona?: string; knowledge?: string; context?: string }): Promise<{
  ok: boolean; answer: string; detail: string; ms: number;
}> {
  await refreshToken();
  const call = () =>
    fetch("/api/rest", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "x-session-key": token },
      body: JSON.stringify({ aiChat: true, question: args.question, assistant: args.assistant, persona: args.persona, knowledge: args.knowledge, context: args.context }),
    });
  let r = await call();
  if (r.status === 401) {
    await refreshToken(true);
    r = await call();
    if (r.status === 401) throw new AuthRequiredError();
  }
  const body = (await r.json().catch(() => null)) as Row | null;
  if (!body) throw new Error("Asisten AI belum bisa dihubungi. Coba lagi sebentar lagi.");
  return {
    ok: body.ok === true,
    answer: String(body.answer ?? ""),
    detail: String(body.detail ?? body.error ?? ""),
    ms: Number(body.ms ?? 0),
  };
}

/* ---------- analitik perilaku Ide Bisnis (kontrak Astro) ----------
   Tracking Astro menulis ide_bisnis_analytics_events; Control
   hanya membaca ringkasan RPC ide_bisnis_analytics_summary lewat
   proxy admin (service_role). Tabel event tidak dibuka ke browser.
   Kontrak: idebisnis-astro/docs/sql/ide-bisnis-analytics.sql +
   docs/ide-bisnis-analytics-summary.migration.sql. */
export type IdeBisnisAnalyticsSummary = {
  totalEvents: number;
  sessions: number;
  visitors: number;
  byEvent: { event: string; n: number }[];
  byCampaign: {
    utmSource: string; utmMedium: string; utmCampaign: string;
    sessions: number; pageViews: number; orders: number;
  }[];
  funnel: {
    pageViewSessions: number; cardClickSessions: number;
    previewSessions: number; checkoutSessions: number;
    orderSessions: number;
  };
  topBlueprints: { slug: string; n: number }[];
  topSearches: { term: string; n: number }[];
  dwellByPageType: {
    pageType: string; n: number;
    avgActiveMs: number; avgMaxScrollPct: number;
  }[];
  scrollDepth: { depth: number; n: number }[];
};

async function ideBisnisAnalyticsSummary(args: {
  days: 7 | 30 | 90 | 0;
}): Promise<IdeBisnisAnalyticsSummary> {
  const to = new Date();
  const from = args.days === 0
    ? new Date("2020-01-01T00:00:00.000Z")
    : new Date(to.getTime() - args.days * 864e5);
  const out = await rest("POST", "/rest/v1/rpc/ide_bisnis_analytics_summary", {
    p_from: from.toISOString(),
    p_to: to.toISOString(),
    p_include_test: false,
  });
  const r = (out && typeof out === "object" ? out : {}) as Row;
  const numOf = (v: unknown) => {
    const x = Number(v);
    return Number.isFinite(x) ? x : 0;
  };
  const list = (v: unknown): Row[] =>
    Array.isArray(v) ? (v as Row[]) : [];
  const funnel = (r.funnel && typeof r.funnel === "object"
    ? r.funnel : {}) as Row;
  return {
    totalEvents: numOf(r.total_events),
    sessions: numOf(r.sessions),
    visitors: numOf(r.visitors),
    byEvent: list(r.by_event).map((x) => ({
      event: String(x.event ?? ""), n: numOf(x.n),
    })).filter((x) => x.event),
    byCampaign: list(r.by_campaign).map((x) => ({
      utmSource: String(x.utm_source ?? ""),
      utmMedium: String(x.utm_medium ?? ""),
      utmCampaign: String(x.utm_campaign ?? ""),
      sessions: numOf(x.sessions),
      pageViews: numOf(x.page_views),
      orders: numOf(x.orders),
    })),
    funnel: {
      pageViewSessions: numOf(funnel.page_view_sessions),
      cardClickSessions: numOf(funnel.card_click_sessions),
      previewSessions: numOf(funnel.preview_sessions),
      checkoutSessions: numOf(funnel.checkout_sessions),
      orderSessions: numOf(funnel.order_sessions),
    },
    topBlueprints: list(r.top_blueprints).map((x) => ({
      slug: String(x.slug ?? ""), n: numOf(x.n),
    })).filter((x) => x.slug),
    topSearches: list(r.top_searches).map((x) => ({
      term: String(x.term ?? ""), n: numOf(x.n),
    })).filter((x) => x.term),
    dwellByPageType: list(r.dwell_by_page_type).map((x) => ({
      pageType: String(x.page_type ?? ""), n: numOf(x.n),
      avgActiveMs: numOf(x.avg_active_ms),
      avgMaxScrollPct: numOf(x.avg_max_scroll_pct),
    })),
    scrollDepth: list(r.scroll_depth).map((x) => ({
      depth: numOf(x.depth), n: numOf(x.n),
    })).filter((x) => x.depth > 0),
  };
}

/* Mesin otak AI artikel: config/status/generate/run lewat endpoint
   server /api/ai-artikel (Otak AI Global, key tidak ke browser). */
async function mesinArtikelCall(path: string, body: Row): Promise<Row> {
  await refreshToken();
  const call = () => fetch(path, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", "x-session-key": token },
    body: JSON.stringify(body),
  });
  let r = await call();
  if (r.status === 401) {
    await refreshToken(true);
    r = await call();
    if (r.status === 401) throw new AuthRequiredError();
  }
  const data = (await r.json().catch(() => null)) as Row | null;
  if (!data) throw new Error(`Mesin Artikel belum bisa dihubungi (HTTP ${r.status}).`);
  if (!r.ok && data.ok !== true && !data.config) {
    throw new Error(String(data.message || data.error || `Mesin Artikel gagal (HTTP ${r.status}).`));
  }
  /* Mesin Artikel menulis site_content.artikel di server; tandai
     key itu kotor supaya refresh berikutnya menariknya saja. */
  if (path === "/api/ai-artikel" && ["run", "update-article"].includes(String(body.action ?? ""))) {
    markControlDirty(["site:artikel"]);
  }
  return data;
}


/* Saklar buka/tutup lowongan: tulis status job_openings langsung
   (tayang/ditutup) ke Supabase — Company membacanya dinamis,
   tampilan website berubah tanpa deploy. */
async function setJobOpeningStatus(args: {
  id: string; status: "tayang" | "ditutup";
}): Promise<{ ok: true; status: string }> {
  const id = String(args.id || "").trim();
  if (!id) throw new Error("Lowongan ini tidak dikenal. Muat ulang data lalu coba lagi.");
  const rows = await rest("PATCH",
    `/rest/v1/job_openings?id=eq.${encodeURIComponent(id)}`,
    { status: args.status }) as Row[];
  if (!Array.isArray(rows) || rows.length === 0 || rows[0].status !== args.status) {
    throw new Error("Status lowongan belum tersimpan. Periksa koneksi lalu coba lagi.");
  }
  return { ok: true as const, status: args.status };
}


/* Tab Demo di Katalog: tabel demo_projects dimuat malas hanya saat
   tab dibuka (tidak ikut bootstrap, hemat egress). Setiap query
   memfilter project_id='kasol'. Migrasi: docs/demo-projects.migration.sql;
   kontrak galeri: docs/19-demo-kasol.md. */
async function getDemoProjects(): Promise<Row[]> {
  return getRows(
    "/rest/v1/demo_projects?select=*&project_id=eq.kasol&order=urutan.asc,created_at.asc&limit=200",
  );
}

async function saveDemoProject(row: Row, id: string): Promise<Row> {
  const out = id
    ? await rest(
        "PATCH",
        `/rest/v1/demo_projects?id=eq.${encodeURIComponent(id)}&project_id=eq.kasol`,
        row,
        { Prefer: "return=representation" },
      )
    : await rest("POST", "/rest/v1/demo_projects", [row], {
        Prefer: "return=representation",
      });
  const saved = Array.isArray(out) ? (out[0] as Row | undefined) : undefined;
  if (!saved || String(saved.slug ?? "") !== String(row.slug ?? "")) {
    throw new Error("Demo belum terkonfirmasi tersimpan. Muat ulang daftar demo untuk memeriksa isi terakhirnya.");
  }
  return saved;
}

async function deleteDemoProject(id: string): Promise<{ ok: true }> {
  if (!id) throw new Error("Demo ini tidak dikenal. Muat ulang daftar demo lalu coba lagi.");
  const out = await rest(
    "DELETE",
    `/rest/v1/demo_projects?id=eq.${encodeURIComponent(id)}&project_id=eq.kasol`,
    undefined,
    { Prefer: "return=representation" },
  );
  if (!Array.isArray(out) || out.length === 0) {
    throw new Error("Demo belum terkonfirmasi terhapus. Muat ulang daftar demo untuk memeriksa.");
  }
  return { ok: true as const };
}

export const api = {
  controlBootstrap: (scope: string) => controlBootstrap(scope),
  getDemoProjects,
  saveDemoProject,
  deleteDemoProject,
  testAiProvider,
  askAiAssistant,
  ideBisnisAnalyticsSummary,
  orderPaymentProof,
  clientPaymentProof,
  controlLogin,
  controlLogout,
  saveContact: (args: SaveContactInput) => saveContactWrite(rest, args),
  setContactArchived: (args: { clientId: string | null; partnerId: string | null; archived: boolean }) =>
    setContactArchivedWrite(rest, args),
  deleteContact: (args: {
    clientId: string | null;
    partnerId: string | null;
    identityId?: string | null;
    force?: boolean;
  }) => deleteContactWrite(rest, args),
  saveOutreach: (args: SaveOutreachInput) => saveOutreachWrite(rest, args),
  deleteOutreach: (args: { id: string }) => deleteOutreachWrite(rest, args.id),
  saveCrudRecord,
  setProductRequestStatus,
  setGrowUpSeekerStatus,
  setJobOpeningStatus,
  markAdminNotificationsRead,
  saveSettingValue,
  saveSiteContentValue,
  getSiteContentSnapshot,
  saveSiteContentValueIfUnchanged,
  cloudinaryStatus,
  testCloudinaryUpload,
  uploadLogoImage,
  uploadOwnerPhoto,
  deleteOwnerPhoto,
  uploadHeroPhoto,
  deleteHeroPhoto,
  uploadProjectGalleryPhoto,
  uploadHardwarePhoto,
  uploadArticlePhoto,
  uploadQrisImage,
  deleteCrudRecord,
  deleteContactPermanent,
  getBlueprintCms,
  saveBlueprintCms,
  syncBlueprintPublication,
  setBlueprintStatus,
  saveBlueprintPrices,
  saveBlueprintImage,
  saveBlueprintCategory,
  saveBlueprintStartTime,
  saveBlueprintSeo,
  saveBlueprintEstimate,
  saveBlueprintFeatured,
  saveLegalDocuments,
  mesinArtikel: (body: Row) => mesinArtikelCall('/api/ai-artikel', body),
  seoData: async (): Promise<Row> => {
    const [backlinkRows, catatan] = await Promise.all([
      getRows('/rest/v1/settings?select=value&key=eq.seo_backlink&limit=1').catch(() => []),
      getRows('/rest/v1/catatan_situs_ringkasan?select=jenis,nilai,path,jumlah,terakhir&order=jumlah.desc&limit=200').catch(() => []),
    ]);
    return { backlink: (backlinkRows[0] as Row | undefined)?.value ?? {}, catatan };
  },
  hardwareOrders: (body: Row) => mesinArtikelCall('/api/hardware-orders', body),
  jobApplications: (body: Row) => mesinArtikelCall('/api/job-applications', body),
  employeeModule: (body: Row) => mesinArtikelCall('/api/employee-module', body),
  licenseOrders: (body: Row) => mesinArtikelCall('/api/license-orders', body),
  adminLogout,
};

export type ApiResponse<T, K extends keyof T> = T[K] extends (...args: never[]) => unknown ? Awaited<ReturnType<T[K]>> : never;

/* ---------- editor legal (Pengaturan → Legal) ----------
   Hasil edit disimpan sebagai satu dokumen di site_content
   key legal_documents; halaman legal membaca salinan ini bila ada,
   teks kanonis docs/legal/ jadi isi awalnya. */
async function saveLegalDocuments(args: {
  docs: Record<string, string>;
}): Promise<{ ok: true; updatedAt: string }> {
  const updatedAt = new Date().toISOString();
  const value = { docs: args.docs, updated_at: updatedAt };
  const existing = await getRows(
    "/rest/v1/site_content?select=key&key=eq.legal_documents",
  );
  if (existing.length) {
    await rest("PATCH", "/rest/v1/site_content?key=eq.legal_documents", { value });
  } else {
    await rest("POST", "/rest/v1/site_content", [{ key: "legal_documents", value }]);
  }
  return { ok: true as const, updatedAt };
}
