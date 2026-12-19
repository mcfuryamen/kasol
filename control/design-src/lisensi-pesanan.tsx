/* Pesanan lisensi menunggu verifikasi (Modul Beli Lisensi).
   Semua data dinamis dari Supabase lewat /api/license-orders
   (server Control, service role). Tabel/RPC belum ada -> pesan
   jujur dari server ditampilkan apa adanya. Setujui/Tolak memanggil
   RPC admin_verify_license_order lewat server, bukan dari browser. */
import { useEffect, useState } from "react";
import { api } from "./api";
import { CustomTextArea } from "./controls";
import { pushToast } from "./toast";

type Row = Record<string, unknown>;
const s = (v: unknown): string => (v == null ? "" : String(v));
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const rp = (v: unknown): string => `Rp${Math.round(num(v)).toLocaleString("id-ID")}`;
const fmtDateTime = (v: unknown): string => {
  const d = new Date(s(v));
  return Number.isNaN(d.getTime())
    ? s(v)
    : d.toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
const methodLabel = (v: unknown): string =>
  s(v) === "transfer_manual" ? "Transfer manual" : s(v) === "saldo_fee" ? "Saldo fee" : s(v) || "Metode belum tercatat";
const durationLabel = (v: unknown): string =>
  v == null || s(v) === "" ? "seumur hidup" : `${num(v)} bulan`;

export function LisensiPesananCard() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [openId, setOpenId] = useState("");
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = async () => {
    try {
      const out = await api.licenseOrders({ action: "list" }) as Row;
      setRows(Array.isArray(out.rows) ? out.rows as Row[] : []);
      setError("");
    } catch (e) {
      setRows([]);
      setError(e instanceof Error ? e.message : "Pesanan lisensi belum bisa dimuat dari Supabase.");
    } finally { setLoaded(true); }
  };
  useEffect(() => { void load(); }, []);

  const verify = async (row: Row, approve: boolean) => {
    if (!approve && !note.trim()) {
      pushToast("error", "Penolakan wajib disertai alasan, supaya pembeli tahu kenapa transfernya ditolak.");
      return;
    }
    setBusyId(s(row.id));
    try {
      await api.licenseOrders({
        action: "verify", order_id: s(row.id), approve, note: note.trim(),
      });
      pushToast("success", approve
        ? `Pesanan ${s(row.product_name) || "lisensi"} disetujui, lisensi diaktifkan server.`
        : `Pesanan ${s(row.product_name) || "lisensi"} ditolak.`);
      setOpenId("");
      setNote("");
      await load();
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Verifikasi belum bisa diproses server.");
    } finally { setBusyId(""); }
  };

  return (
    <section className="card" style={{ borderColor: "var(--amber)" }}>
      <div className="card-head">
        <div>
          <h2>Verifikasi pesanan lisensi ({rows.length})</h2>
          <div className="card-sub">
            Pembelian lisensi aplikasi yang transfernya menunggu verifikasi.
            Setujui hanya sesudah nominal dan bukti transfer cocok.
          </div>
        </div>
        <button type="button" className="btn ghost small" onClick={() => void load()}>
          Muat ulang
        </button>
      </div>

      {!loaded ? (
        <div className="card-sub">Memuat pesanan lisensi dari Supabase…</div>
      ) : error ? (
        <div className="card-sub" role="alert">{error}</div>
      ) : rows.length === 0 ? (
        <div className="card-sub">Tidak ada pesanan lisensi yang menunggu verifikasi.</div>
      ) : (
        <div className="km-grid">
          {rows.map((o) => {
            const open = openId === s(o.id);
            const busy = busyId === s(o.id);
            return (
              <div key={s(o.id)} className="km-card" style={{ cursor: "default" }}>
                <span className="km-card-top">
                  <span className="km-card-name">{s(o.buyer_name) || "Pembeli"}</span>
                  <span className="chip amber">Menunggu verifikasi</span>
                </span>
                <span className="km-card-meta">
                  {s(o.product_name) || s(o.app_type)} · {durationLabel(o.license_months)}
                  {s(o.buyer_phone) ? ` · ${s(o.buyer_phone)}` : ""}
                </span>
                <span className="km-card-meta">
                  {methodLabel(o.method)} · {fmtDateTime(o.created_at)}
                  {num(o.unique_code) > 0 ? ` · kode unik ${num(o.unique_code)}` : ""}
                  {num(o.discount_amount) > 0 ? ` · diskon ${rp(o.discount_amount)}` : ""}
                </span>
                <span className="km-card-foot">
                  <b>{rp(o.payable_amount)}</b>
                  {s(o.bukti_signed_url) ? (
                    <a className="chip green" href={s(o.bukti_signed_url)} target="_blank" rel="noreferrer">
                      Lihat bukti transfer
                    </a>
                  ) : (
                    <span className="chip grey">Bukti belum terbaca</span>
                  )}
                </span>
                {!open ? (
                  <span className="km-card-foot">
                    <button
                      type="button" className="btn primary small"
                      onClick={() => { setOpenId(s(o.id)); setNote(""); }}
                    >
                      Periksa &amp; putuskan
                    </button>
                  </span>
                ) : (
                  <>
                    <label className="field">
                      <span>Catatan (wajib bila menolak)</span>
                      <CustomTextArea
                        value={note}
                        rows={2}
                        placeholder="mis. nominal tidak cocok dengan bukti transfer"
                        onChange={(e) => setNote(e.target.value)}
                      />
                    </label>
                    <span className="km-card-foot">
                      <button
                        type="button" className="btn primary small" disabled={busy}
                        onClick={() => void verify(o, true)}
                      >
                        {busy ? "Memproses…" : "Setujui & aktifkan lisensi"}
                      </button>
                      <button
                        type="button" className="btn danger small" disabled={busy}
                        onClick={() => void verify(o, false)}
                      >
                        Tolak
                      </button>
                      <button
                        type="button" className="btn ghost small" disabled={busy}
                        onClick={() => { setOpenId(""); setNote(""); }}
                      >
                        Batal
                      </button>
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
