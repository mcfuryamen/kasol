import assert from 'node:assert';
import {
  CLOUDINARY_PROJECT_FOLDERS,
  cloudinaryStatus,
  mintCloudinarySignature,
  signCloudinaryParams,
} from '../api/_cloudinary-core.js';

// Vektor dikenal: SHA1("folder=idebisnis/blueprint&timestamp=1700000000" + secret)
const sig = signCloudinaryParams({ timestamp: 1700000000, folder: 'idebisnis/blueprint' }, 'test-secret');
assert.match(sig, /^[0-9a-f]{40}$/);
assert.equal(sig, signCloudinaryParams({ folder: 'idebisnis/blueprint', timestamp: 1700000000 }, 'test-secret'));

const env = { CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: 'key', CLOUDINARY_API_SECRET: 'test-secret' };
const ok = mintCloudinarySignature({ folder: 'idebisnis/blueprint' }, env, 1700000000);
assert.equal(ok.ok, true);
assert.equal(ok.signature, sig);
assert.ok(!JSON.stringify(ok).includes('test-secret'), 'secret tidak boleh ikut ke klien');

assert.equal(mintCloudinarySignature({ folder: 'bebas/apa-saja' }, env).ok, false);
assert.equal(mintCloudinarySignature({ folder: 'idebisnis/blueprint' }, {}).error, 'cloudinary_not_configured');

// Status: env kosong tetap siap unsigned dari bawaan publik (cloud name +
// preset bukan rahasia), signed belum siap dan missing hanya kredensialnya.
const empty = cloudinaryStatus({});
assert.equal(empty.ready, true);
assert.equal(empty.unsignedReady, true);
assert.equal(empty.signedReady, false);
assert.equal(empty.cloudName, 'khljyz4o');
assert.equal(empty.uploadPreset, 'kasol-unsigned');
assert.deepEqual(empty.missing, ['CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']);
const full = cloudinaryStatus({ ...env, CLOUDINARY_UPLOAD_PRESET: 'preset' });
assert.equal(full.ready, true);
assert.equal(full.signedReady, true);
assert.equal(full.unsignedReady, true);
assert.ok(!JSON.stringify(full).includes('test-secret'), 'status tidak boleh memuat secret');

// Folder per nama proyek: contoh pemilik wajib ada, tanpa awalan kasol/.
for (const project of ['idebisnis', 'control', 'mitra', 'rosok', 'kaki5']) {
  assert.ok(CLOUDINARY_PROJECT_FOLDERS.includes(project), `folder proyek ${project} harus ada`);
  const minted = mintCloudinarySignature({ purpose: project }, env, 1700000000);
  assert.equal(minted.ok, true);
  assert.equal(minted.folder, project);
}
assert.equal(full.folderBase, 'control');
assert.equal(full.projectFolder, 'control');
assert.deepEqual(full.projectFolders, [...CLOUDINARY_PROJECT_FOLDERS]);

// Purpose/folder bebas, pola lama kasol/*, dan nama berstrip ditolak.
assert.equal(mintCloudinarySignature({ purpose: 'bebas' }, env).ok, false);
assert.equal(mintCloudinarySignature({ purpose: 'ide-bisnis' }, env).ok, false);
assert.equal(mintCloudinarySignature({ purpose: 'produk' }, env).ok, false);
assert.equal(mintCloudinarySignature({ folder: 'kasol/control' }, env).ok, false);
assert.equal(mintCloudinarySignature({ folder: 'kasol' }, env).ok, false);
assert.equal(mintCloudinarySignature({ folder: 'mitra/bebas' }, env).ok, false);
assert.equal(mintCloudinarySignature({ folder: 'mitra/avatar' }, env, 1700000000).folder, 'mitra/avatar');
// Subfolder keperluan permukaan Control + tes per proyek (sama preview).
for (const folder of ['control/qris', 'control/logo', 'idebisnis/tes', 'kaki5/tes', 'company/portofolio', 'company/artikel']) {
  assert.equal(mintCloudinarySignature({ folder }, env, 1700000000).folder, folder);
}

// Foto owner: slug SEO + context alt/caption + overwrite ikut
// ditandatangani; slug/context bebas ditolak.
const ownerContext = 'alt=Foto owner PT Mesin Kasir Solo|caption=Owner PT Mesin Kasir Solo';
const owner = mintCloudinarySignature({
  folder: 'company/avatar',
  public_id: 'foto-owner-kasir-solo',
  context: ownerContext,
  overwrite: true,
  invalidate: true,
}, env, 1700000000);
assert.equal(owner.ok, true);
assert.equal(owner.public_id, 'foto-owner-kasir-solo');
assert.equal(owner.context, ownerContext);
assert.equal(owner.overwrite, true);
assert.equal(owner.invalidate, true);
assert.equal(owner.signature, signCloudinaryParams({
  context: ownerContext,
  folder: 'company/avatar',
  invalidate: 'true',
  overwrite: 'true',
  public_id: 'foto-owner-kasir-solo',
  timestamp: 1700000000,
}, 'test-secret'));
assert.ok(!JSON.stringify(owner).includes('test-secret'));
assert.equal(mintCloudinarySignature({ folder: 'company/avatar', public_id: '../bebas' }, env).ok, false);
assert.equal(mintCloudinarySignature({ folder: 'company/avatar', public_id: 'Foto Owner' }, env).ok, false);
assert.equal(mintCloudinarySignature({ folder: 'company/avatar', context: 'bebas=apa-saja' }, env).ok, false);
assert.equal(mintCloudinarySignature({ folder: 'company/avatar', overwrite: 'true' }, env).ok, false);

// Env folder dasar lama tidak mengubah folder proyek.
assert.equal(
  mintCloudinarySignature({ purpose: 'rosok' }, { ...env, CLOUDINARY_FOLDER: 'kasol' }, 1700000000).folder,
  'rosok',
);

console.log('test-cloudinary-sign: OK');
