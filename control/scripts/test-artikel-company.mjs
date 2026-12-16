import assert from 'node:assert';
import {
  artikelContentText,
  artikelMatchesSearch,
  artikelPublished,
  newArtikelItem,
  parseArtikelContent,
  patchArtikelItem,
  slugifyArtikel,
  uniqueArtikelSlug,
  validArtikelDate,
  validArtikelImageUrl,
} from '../design-src/artikel-company.ts';

// Bentuk objek kanonis + field tak dikenal dipertahankan.
const parsed = parseArtikelContent({
  heroTitle: 'Wawasan',
  custom: { tetap: true },
  articles: [{ title: 'Lama', status: 'draft', extra: 1 }],
});
assert.equal(parsed.heroTitle, 'Wawasan');
assert.deepEqual(parsed.custom, { tetap: true });
assert.equal(parsed.items.length, 1);
assert.equal(parsed.articles, undefined);
assert.equal(artikelPublished(parsed.items[0]), false);

// Bentuk array langsung tetap terbaca.
assert.equal(parseArtikelContent([{ judul: 'Satu' }]).items[0].judul, 'Satu');
assert.deepEqual(parseArtikelContent(undefined), { items: [] });

// Slug SEO + unik.
assert.equal(slugifyArtikel('Cara Memilih Mesin Kasir!'), 'cara-memilih-mesin-kasir');
assert.equal(
  uniqueArtikelSlug('Panduan Kasir', [{ slug: 'panduan-kasir' }, { slug: 'panduan-kasir-2' }]),
  'panduan-kasir-3',
);
assert.equal(
  uniqueArtikelSlug('Panduan Kasir', [{ slug: 'panduan-kasir' }], 0),
  'panduan-kasir',
);

// Artikel baru default draft aman, slug unik, tanggal terisi.
const created = newArtikelItem(
  { title: 'Panduan Kasir', category: 'Panduan', date: '2026-12-16' },
  [{ slug: 'panduan-kasir' }],
  new Date('2026-12-16T00:00:00Z'),
);
assert.equal(created.slug, 'panduan-kasir-2');
assert.equal(created.status, 'draft');
assert.equal(created.published, false);
assert.ok(created.id);

// Patch kanonis membuang alias lama dan menyinkronkan status.
const patched = patchArtikelItem(
  { judul: 'Lama', desc: 'Ringkas lama', foto: 'https://x.test/a.webp', isi: 'Isi lama', extra: 'tetap' },
  { title: 'Baru', excerpt: 'Ringkas baru', image: '', content: 'Isi baru', status: 'published' },
);
assert.equal(patched.title, 'Baru');
assert.equal(patched.judul, undefined);
assert.equal(patched.desc, undefined);
assert.equal(patched.foto, undefined);
assert.equal(patched.isi, undefined);
assert.equal(patched.extra, 'tetap');
assert.equal(patched.published, true);
assert.equal(artikelPublished(patched), true);
assert.equal(patchArtikelItem(patched, { published: false }).status, 'draft');

// Isi blok lama menjadi format teks editor yang sama dengan Company.
assert.equal(
  artikelContentText({
    content: [
      { heading: 'Mulai', body: 'Paragraf satu.', list: ['Satu', 'Dua'] },
      '## Lanjut\n\nParagraf dua.',
    ],
  }),
  '## Mulai\n\nParagraf satu.\n\n- Satu\n- Dua\n\n## Lanjut\n\nParagraf dua.',
);

// Validasi + pencarian.
assert.equal(validArtikelDate('2026-02-29'), false);
assert.equal(validArtikelDate('2024-02-29'), true);
assert.equal(validArtikelDate(''), true);
assert.equal(validArtikelImageUrl('https://res.cloudinary.com/demo/image/upload/a.webp'), true);
assert.equal(validArtikelImageUrl('javascript:alert(1)'), false);
assert.equal(artikelMatchesSearch(
  { title: 'Panduan Mesin Kasir', category: 'Panduan', tags: ['warung'], status: 'draft' },
  'kasir draft',
), true);
assert.equal(artikelMatchesSearch({ title: 'Panduan Mesin Kasir' }, 'rosok'), false);

console.log('test-artikel-company: OK');
