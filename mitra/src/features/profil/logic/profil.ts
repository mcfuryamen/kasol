/**
 * Logic Profil — render field dari data Supabase + handler simpan/foto/PIN.
 * Tidak ada markup di sini (visual/ProfilPanel.astro) dan tidak ada panggilan
 * Supabase langsung (data/profil.ts). Keadaan profil dimiliki halaman akun
 * dan diakses lewat deps, supaya dashboard lain tetap membaca data yang sama.
 */
import {
  profil,
  gantiProfil,
  gantiPin,
  unggahFotoProfil,
  hapusFotoProfil,
  lengkapiWa,
  type ProfilAkun,
} from '../data/profil';

export interface DepsKontrolProfil {
  ambilData: () => ProfilAkun | null;
  simpanData: (data: ProfilAkun) => void;
  setMsg: (id: string, pesan: string, ok?: boolean) => void;
}

export function buatKontrolProfil(deps: DepsKontrolProfil) {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
    document.getElementById(id) as T | null;

  function render() {
    const profilData = deps.ambilData();
    if (!profilData) {
      deps.setMsg('profilMsg', 'Data profil belum terbaca dari server. Muat ulang halaman lalu coba lagi ya.');
      return;
    }
    const nama = profilData.nama || 'Mitra Kasir Solo';
    $('idNama')!.textContent = nama;
    $('idWa')!.textContent = profilData.wa || 'WhatsApp belum dilengkapi';
    const inisial = nama.trim().slice(0, 1).toUpperCase() || 'A';
    $('avaInisial')!.textContent = inisial;
    $('fotoInisial')!.textContent = inisial;
    for (const [imgId, spanId] of [['avaFoto', 'avaInisial'], ['fotoImg', 'fotoInisial']] as const) {
      const img = $<HTMLImageElement>(imgId)!;
      if (profilData.avatarUrl) {
        img.src = profilData.avatarUrl;
        img.hidden = false;
        $(spanId)!.hidden = true;
      } else {
        img.hidden = true;
        $(spanId)!.hidden = false;
      }
    }
    $('btnHapusFoto')!.hidden = !profilData.avatarUrl;
    // Semua field dari Supabase: nama/WA/foto + alamat kanonis akun.
    ($('profilNama') as HTMLInputElement).value = profilData.nama || '';
    const inputWa = $('profilWa') as HTMLInputElement;
    inputWa.value = profilData.wa || '';
    // Akun Google: WA dilengkapi belakangan di sini. Sudah ada nomor =
    // terkunci (ganti nomor lewat admin, bukan edit bebas).
    inputWa.disabled = Boolean(profilData.wa);
    const helpWa = $('profilWaHelp');
    if (helpWa) helpWa.textContent = profilData.wa
      ? 'Nomor WhatsApp adalah identitas masukmu.'
      : 'Belum ada nomor. Isi di sini + PIN 6 digit di Keamanan, lalu Simpan perubahan — sesudah itu bisa masuk pakai WhatsApp + PIN juga.';
    ($('profilProvinsi') as HTMLInputElement).value = profilData.alamat.provinsi || '';
    ($('profilKota') as HTMLInputElement).value = profilData.alamat.kabkota || '';
    ($('profilKecamatan') as HTMLInputElement).value = profilData.alamat.kecamatan || '';
    ($('profilDesa') as HTMLInputElement).value = profilData.alamat.desa || '';
    ($('profilAlamat') as HTMLTextAreaElement).value = profilData.alamat.alamatDetail || '';
  }

  function pasang() {
    $('btnSimpanProfil')?.addEventListener('click', async () => {
      const btn = $('btnSimpanProfil') as HTMLButtonElement;
      if (!deps.ambilData()) {
        deps.setMsg('profilMsg', 'Data profil belum terbaca dari server. Muat ulang halaman lalu coba lagi ya.');
        return;
      }
      const dikirim = {
        nama: ($('profilNama') as HTMLInputElement).value.trim(),
        provinsi: ($('profilProvinsi') as HTMLInputElement).value.trim(),
        kota: ($('profilKota') as HTMLInputElement).value.trim(),
        kecamatan: ($('profilKecamatan') as HTMLInputElement).value.trim(),
        desa: ($('profilDesa') as HTMLInputElement).value.trim(),
        alamat_detail: ($('profilAlamat') as HTMLTextAreaElement).value.trim(),
      };
      if (dikirim.nama.length < 2) {
        deps.setMsg('profilMsg', 'Nama lengkap wajib diisi, minimal 2 huruf.');
        return;
      }
      btn.disabled = true;
      deps.setMsg('profilMsg', '');
      // Lengkapi WA belakangan (akun Google) sebelum simpan profil.
      const waBaru = ($('profilWa') as HTMLInputElement).value.trim();
      if (!deps.ambilData()?.wa && waBaru) {
        const pin = ($('pinBaru') as HTMLInputElement).value.trim();
        const pin2 = ($('pinBaru2') as HTMLInputElement).value.trim();
        if (pin && pin !== pin2) {
          btn.disabled = false;
          deps.setMsg('profilMsg', 'PIN baru dan ulangannya belum sama.');
          return;
        }
        const lengkap = await lengkapiWa(waBaru, pin || undefined);
        if (!lengkap.ok) {
          btn.disabled = false;
          deps.setMsg('profilMsg', lengkap.reason || 'Nomor WhatsApp gagal dilengkapi.');
          return;
        }
        if (pin && !lengkap.waLogin) {
          deps.setMsg('profilMsg', 'Nomor tersimpan, tapi login WhatsApp + PIN belum jadi. Coba simpan lagi ya.');
        }
      }
      const hasil = await gantiProfil(dikirim);
      if (!hasil.ok) {
        btn.disabled = false;
        deps.setMsg('profilMsg', hasil.reason || 'Profil gagal disimpan.');
        return;
      }
      // Baca ulang dari Supabase: sukses hanya bila nilai tersimpan cocok
      // persis dengan yang dikirim (termasuk field alamat yang dikosongkan).
      const terbaca = await profil();
      btn.disabled = false;
      const cocok = terbaca
        && (!waBaru || Boolean(terbaca.wa))
        && (terbaca.nama || '') === dikirim.nama
        && (terbaca.alamat.provinsi || '') === dikirim.provinsi
        && (terbaca.alamat.kabkota || '') === dikirim.kota
        && (terbaca.alamat.kecamatan || '') === dikirim.kecamatan
        && (terbaca.alamat.desa || '') === dikirim.desa
        && (terbaca.alamat.alamatDetail || '') === dikirim.alamat_detail;
      if (!cocok) {
        deps.setMsg('profilMsg', 'Profil belum terkonfirmasi tersimpan di server. Coba simpan lagi ya.');
        return;
      }
      deps.simpanData(terbaca);
      render();
      deps.setMsg('profilMsg', 'Profil tersimpan.', true);
    });

    $('btnPilihFoto')?.addEventListener('click', () => $('fileFoto')?.click());
    $('fileFoto')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      deps.setMsg('fotoMsg', '');
      const hasil = await unggahFotoProfil(file, deps.ambilData()?.avatarUrl);
      if (!hasil.ok) {
        deps.setMsg('fotoMsg', hasil.reason || 'Foto gagal diunggah.');
        return;
      }
      const terbaca = await profil();
      if (terbaca) deps.simpanData(terbaca);
      render();
      deps.setMsg('fotoMsg', 'Foto profil tersimpan.', true);
    });
    $('btnHapusFoto')?.addEventListener('click', async () => {
      const hasil = await hapusFotoProfil(deps.ambilData()?.avatarUrl);
      if (!hasil.ok) {
        deps.setMsg('fotoMsg', hasil.reason || 'Foto gagal dihapus.');
        return;
      }
      const terbaca = await profil();
      if (terbaca) deps.simpanData(terbaca);
      render();
      deps.setMsg('fotoMsg', 'Foto profil dihapus.', true);
    });

    $('btnGantiPin')?.addEventListener('click', async () => {
      const pin = ($('pinBaru') as HTMLInputElement).value;
      const pin2 = ($('pinBaru2') as HTMLInputElement).value;
      if (pin !== pin2) {
        deps.setMsg('pinMsg', 'PIN baru dan ulangannya belum sama.');
        return;
      }
      const btn = $('btnGantiPin') as HTMLButtonElement;
      btn.disabled = true;
      deps.setMsg('pinMsg', '');
      const hasil = await gantiPin(pin);
      btn.disabled = false;
      if (!hasil.ok) {
        deps.setMsg('pinMsg', hasil.reason || 'PIN gagal diganti.');
        return;
      }
      ($('pinBaru') as HTMLInputElement).value = '';
      ($('pinBaru2') as HTMLInputElement).value = '';
      deps.setMsg('pinMsg', 'PIN baru tersimpan.', true);
    });
  }

  return { render, pasang };
}
