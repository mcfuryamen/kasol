import assert from "node:assert";
import {
  decideEntitlement, isFreeBlueprint, isFreePackage, freePackages, catalogIsPublic,
  normalizeContent, normalizeContentDetailed, CONTENT_LIMITS,
  isFullContent, pruneSopToSample, structureFromContent,
  checklistPrerequisite,
} from "./entitlement.ts";
import { BUNDLED_CONTENT } from "./bundled-content.ts";
import { BLUEPRINT_ALIASES, WEBSITE_SLUG_TO_KEY } from "../_shared/blueprint-alias.ts";
import { readFileSync } from "node:fs";

const paid = { key:"IB-X", slug:"x", status:"tampil", visible:true, active:true,
  packages:{ blueprint:{price:79000, free:false}, blueprint_app_template:{price:289000} } };
const free = { ...paid, packages:{ blueprint:{price:null, free:true}, blueprint_app_template:{price:25000} } };
const freeZero = { ...paid, packages:{ blueprint:{price:0, free:true} } };
const draftCatalog = { ...free, status:"draft", visible:false, active:false };

// anon ditolak (termasuk gratis + pemilik sekalipun tanpa JWT)
assert.equal(decideEntitlement({authenticated:false, contentPublished:true, catalogEntry:free, verifiedPackages:[]}).materi, false);
assert.equal(decideEntitlement({authenticated:false, contentPublished:true, catalogEntry:paid, verifiedPackages:["blueprint_app_template"]}).reason, "not_signed_in");
// belum bayar ditolak
assert.deepEqual(
  (({materi,sopFull,reason})=>({materi,sopFull,reason}))(decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:paid, verifiedPackages:[]})),
  {materi:false,sopFull:false,reason:"not_owned"});
// pesanan belum terverifikasi tidak masuk verifiedPackages -> sama seperti belum bayar (server hanya query status terverifikasi)
// terverifikasi Blueprint Saja: materi lolos, SOP lengkap ditolak
let d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:paid, verifiedPackages:["blueprint"]});
assert.equal(d.materi,true); assert.equal(d.sopFull,false);
// terverifikasi +Template: semua lolos
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:paid, verifiedPackages:["blueprint","blueprint_app_template"]});
assert.equal(d.materi,true); assert.equal(d.sopFull,true); assert.equal(d.ownedPackage,"blueprint_app_template");
// gratis (harga kosong/0, katalog tampil): materi lolos, SOP lengkap ditolak
for (const entry of [free, freeZero]) {
  d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:entry, verifiedPackages:[]});
  assert.equal(d.materi,true); assert.equal(d.sopFull,false); assert.equal(d.free,true);
}
// harga kosong tapi katalog draft BUKAN gratis
assert.equal(isFreeBlueprint(draftCatalog), false);
assert.equal(catalogIsPublic(draftCatalog), false);
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:draftCatalog, verifiedPackages:[]});
assert.equal(d.materi,false);
// draft konten ditolak untuk semua, termasuk pemilik +Template
d = decideEntitlement({authenticated:true, contentPublished:false, catalogEntry:paid, verifiedPackages:["blueprint_app_template"]});
assert.equal(d.materi,false); assert.equal(d.sopFull,false); assert.equal(d.reason,"content_not_published");

// normalisasi dinamis: worksheet objek + templates alias
const content = normalizeContent({
  chapters:[1,2,3].map(i=>({title:`Bab ${i}`,subtitle:"s",summary:"r",
    sections:[{heading:"h",paragraphs:["isi"]}],documents:[],checklist:["a","b"]})),
  worksheet:{ "0":[{checklistIndex:0,fields:[{key:"nama_usaha",label:"Nama",type:"text",placeholder:"",required:true}]}],
              "2":[{checklistIndex:1,fields:[{key:"hpp_total",label:"HPP",type:"number",placeholder:"",required:true}]}] },
  templates:[{id:"sop-satu",title:"Satu",sections:[{heading:"h",items:["x"]}]},
             {id:"sop-dua",title:"Dua",sections:[{heading:"h",items:["rahasia"]}]}],
});
assert.ok(content); assert.equal(isFullContent(content), true);
const structure = structureFromContent(content,(c,i)=>`v2-bab${c+1}-${i+1}`);
assert.deepEqual(structure.checklistCounts,[2,2,2]);
assert.equal(structure.fieldChapter.get("hpp_total"),2);
assert.deepEqual(structure.requiredByItem.get("2-1"),["hpp_total"]);
assert.equal(structure.requiredFieldItem.get("hpp_total"),"v2-bab3-2");
// salinan publik terpangkas bukan isi lengkap; SOP contoh terpangkas
const pruned = normalizeContent({ chapters: content.chapters.map((c,i)=> i<2?c:{...c,sections:[],checklist:[],checklistCount:2}),
  worksheet:[], sop: pruneSopToSample(content.sop) });
assert.equal(isFullContent(pruned), false);
assert.equal(pruned.sop[0].sections.length,1);
assert.equal(pruned.sop[1].sections.length,0);
// blueprint_template (tanpa aplikasi, Donat/Nasi Box/Les): SOP penuh lolos
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:paid, verifiedPackages:["blueprint_template"]});
assert.equal(d.materi,true); assert.equal(d.sopFull,true); assert.equal(d.ownedPackage,"blueprint_template");
// free=false tegas + harga kosong = harga belum diatur, bukan gratis
const notFree = { ...paid, packages:{ blueprint:{price:null, free:false} } };
assert.equal(isFreeBlueprint(notFree), false);
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:notFree, verifiedPackages:[]});
assert.equal(d.materi,false);
// free=true eksplisit = gratis
assert.equal(isFreeBlueprint({ ...paid, packages:{ blueprint:{price:null, free:true} } }), true);
// fallback transisi dicabut: free kosong + harga kosong BUKAN gratis
assert.equal(isFreeBlueprint({ ...paid, packages:{ blueprint:{price:null} } }), false);
// active/visible kosong menggugurkan tiga status walau status tampil
assert.equal(catalogIsPublic({ ...paid, active:undefined }), false);
assert.equal(catalogIsPublic({ ...paid, visible:undefined }), false);
assert.equal(catalogIsPublic({ ...paid, active:false }), false);
assert.equal(isFreeBlueprint({ ...free, active:undefined }), false);
// saklar Gratis per paket: template gratis membuka materi + SOP penuh
const freeTemplate = { ...paid, packages:{ blueprint:{price:79000, free:false}, blueprint_template:{price:null, free:true} } };
assert.equal(isFreeBlueprint(freeTemplate), false);
assert.equal(isFreePackage(freeTemplate, "blueprint_template"), true);
assert.deepEqual(freePackages(freeTemplate), ["blueprint_template"]);
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:freeTemplate, verifiedPackages:[]});
assert.equal(d.materi,true); assert.equal(d.sopFull,true); assert.equal(d.reason,"ok_free");
// warisan blueprint_app gratis TIDAK membuka apa pun (hanya
// pesanan lama), walau bundleApp terisi
const freeApp = { ...paid, bundleApp:"kaki5", packages:{ blueprint:{price:79000}, blueprint_app:{price:null, free:true} } };
assert.equal(isFreePackage(freeApp, "blueprint_app"), false);
assert.deepEqual(freePackages(freeApp), []);
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:freeApp, verifiedPackages:[]});
assert.equal(d.materi,false); assert.equal(d.sopFull,false);
// pesanan lama blueprint_app tetap berhak materi (SOP contoh)
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:paid, verifiedPackages:["blueprint_app"]});
assert.equal(d.materi,true); assert.equal(d.sopFull,false); assert.equal(d.ownedPackage,"blueprint_app");
// katalog dimatikan: pemilik terverifikasi tetap jalan, gratis tertutup
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:draftCatalog, verifiedPackages:["blueprint_template"]});
assert.equal(d.materi,true); assert.equal(d.sopFull,true);
// harga kosong tanpa free di paket mana pun bukan gratis
const unset = { ...paid, packages:{ blueprint:{price:null}, blueprint_app_template:{price:null} } };
assert.deepEqual(freePackages(unset), []);
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:unset, verifiedPackages:[]});
assert.equal(d.materi,false);
// free=true tapi harga masih terisi = belum gratis (saklar Control mengosongkan harga)
assert.equal(isFreePackage({ ...paid, packages:{ blueprint:{price:15000, free:true} } }, "blueprint"), false);
// --- Batas bentuk konten: longgar, tidak memotong diam-diam ---
let extra = 0;
const eqx = (a,b,msg)=>{ assert.deepEqual(a,b,msg); extra+=1; };
const okx = (v,msg)=>{ assert.ok(v,msg); extra+=1; };
const mkBab = (n, sections=1, checklist=1) => Array.from({length:n},(_,i)=>({
  title:`Bab ${i+1}`, subtitle:"s", summary:"r",
  sections:Array.from({length:sections},()=>({heading:"h",paragraphs:["isi"]})),
  documents:[], checklist:Array.from({length:checklist},(_,j)=>`item ${j}`)}));
// 31 bab (di atas batas lama 30) dan SOP 41 (di atas batas lama 40) utuh.
let big = normalizeContentDetailed({ chapters: mkBab(31, 41, 31), worksheet:[],
  sop: Array.from({length:41},(_,i)=>({id:`sop-${i}`,title:`SOP ${i}`,sections:[]})) });
okx(big.content, "31 bab/41 SOP lolos"); eqx(big.content.chapters.length,31);
eqx(big.content.sop.length,41); eqx(big.content.chapters[0].sections.length,41);
eqx(big.content.chapters[0].checklist.length,31); eqx(big.issues,[]);
// Lewat batas longgar = ditolak utuh + issue, bukan dipotong.
let over = normalizeContentDetailed({ chapters: mkBab(CONTENT_LIMITS.chapters+1), worksheet:[], sop:[] });
eqx(over.content,null); okx(over.issues[0].startsWith("chapters_over_limit"));
over = normalizeContentDetailed({ chapters: mkBab(3), worksheet:[],
  sop: Array.from({length:CONTENT_LIMITS.sopDocuments+1},(_,i)=>({id:`sop-${i}`,title:"x"})) });
eqx(over.content,null); okx(over.issues[0].startsWith("sop_over_limit"));
over = normalizeContentDetailed({ chapters: mkBab(3, CONTENT_LIMITS.sectionsPerChapter+1), worksheet:[], sop:[] });
eqx(over.content,null); okx(over.issues[0].includes("sections_over_limit"));
// Entri SOP rusak dibuang TAPI tercatat issue (tidak diam-diam).
const dropped = normalizeContentDetailed({ chapters: mkBab(3), worksheet:[],
  sop:[{id:"sop-sah",title:"Sah"},{id:"ID RUSAK",title:"Rusak"}] });
eqx(dropped.content.sop.length,1);
eqx(dropped.issues,["sop_1_dropped_invalid_id_or_title"]);
// Bundled sisa hanya blueprint yang CMS-nya belum lengkap (2026-12-18).
eqx(Object.keys(BUNDLED_CONTENT).sort(), ["es-teh-jumbo","kopi-gerobak"]);
// Alias satu sumber bersama; ghost entitlement tidak dimunculkan.
eqx(BLUEPRINT_ALIASES.length,8);
eqx(WEBSITE_SLUG_TO_KEY["kopi-gerobak"],"IB-KOPI-GEROBAKAN");
const learningIndex = readFileSync(new URL("./index.ts", import.meta.url), "utf8");
okx(!learningIndex.includes("KNOWN_BLUEPRINTS"), "ghost KNOWN_BLUEPRINTS hilang");
okx(learningIndex.includes("../_shared/blueprint-alias.ts"), "alias modul bersama");

// --- Paket 3 gratis wajib bundleApp (seragam semua server) ---
const freePaket3NoBundle = { ...paid, packages:{
  blueprint:{price:79000}, blueprint_app_template:{price:null, free:true} } };
eqx(isFreePackage(freePaket3NoBundle, "blueprint_app_template"), false,
  "paket3 gratis tanpa bundle bukan gratis");
eqx(freePackages(freePaket3NoBundle), []);
d = decideEntitlement({authenticated:true, contentPublished:true,
  catalogEntry:freePaket3NoBundle, verifiedPackages:[]});
eqx([d.materi, d.sopFull, d.free], [false, false, false],
  "tanpa bundle tidak membuka materi/SOP diam-diam");
const freePaket3 = { ...freePaket3NoBundle, bundleApp:"kaki5" };
eqx(isFreePackage(freePaket3, "blueprint_app_template"), true);
eqx(freePackages(freePaket3), ["blueprint_app_template"]);
d = decideEntitlement({authenticated:true, contentPublished:true,
  catalogEntry:freePaket3, verifiedPackages:[]});
eqx([d.materi, d.sopFull, d.reason], [true, true, "ok_free"]);
for (const badBundle of ["", "  ", "ada spasi!", 42, null]) {
  eqx(isFreePackage({ ...freePaket3, bundleApp:badBundle },
    "blueprint_app_template"), false, `bundle tidak sah ${badBundle}`);
}
// --- pruneSopToSample whitelist field contoh saja ---
const sopDocs = [
  { id:"sop-satu", title:"Satu", purpose:"Tujuan contoh",
    useWhen:"Saat contoh", content:"ISI RAHASIA 1", body:"RAHASIA",
    worksheetKeys:["kunci_rahasia"], internalNote:"catatan",
    sections:[{ heading:"Langkah", items:["a","b"], note:"rahasia",
                itemsDetail:["x"] }] },
  { id:"sop-dua", title:"Dua", purpose:"P".repeat(500),
    useWhen:"Kapan pun rahasia", content:"ISI RAHASIA 2",
    sections:[{ heading:"H", items:["rahasia"] }] },
  { id:"sop-tiga", title:"Tiga", sections:[{heading:"H",items:["y"]}],
    extra:{ nested:"rahasia" } },
];
const sample = pruneSopToSample(sopDocs);
eqx(Object.keys(sample[0]).sort(),
  ["id","purpose","sections","title","useWhen"]);
eqx(sample[0].sections, [{ heading:"Langkah", items:["a","b"] }]);
eqx(Object.keys(sample[1]).sort(), ["id","purpose","sections","title"]);
eqx(sample[1].purpose.length, 240, "purpose terkunci terpangkas");
eqx(sample[1].sections, []);
eqx(Object.keys(sample[2]).sort(), ["id","sections","title"]);
okx(!JSON.stringify(sample).includes("RAHASIA"), "isi lain tidak bocor");
okx(!JSON.stringify(sample).includes("rahasia"), "field isi tidak bocor");
// --- Gerbang berurutan poin checklist dalam bab (verify_checklist) ---
eqx(structure.fieldItem.get("nama_usaha"), { chapter:0, item:0 });
eqx(structure.fieldItem.get("hpp_total"), { chapter:2, item:1 });
{
  const counts = [3,2];
  const gate = (verified) => {
    const set = new Set(verified);
    return (c,j) => checklistPrerequisite(counts,(cc,jj)=>set.has(`${cc}-${jj}`),c,j);
  };
  // poin pertama terbuka; poin dalam bab terkunci poin sebelumnya
  eqx(gate([])(0,0), null);
  eqx(gate([])(0,1), { chapter:0, item:0 });
  eqx(gate([])(0,2), { chapter:0, item:0 });
  eqx(gate(["0-0"])(0,1), null);
  eqx(gate(["0-0"])(0,2), { chapter:0, item:1 });
  eqx(gate(["0-0","0-1"])(0,2), null);
  // lintas bab: prasyarat poin belum terverifikasi paling awal
  eqx(gate(["0-0","0-1"])(1,0), { chapter:0, item:2 });
  eqx(gate(["0-0","0-1","0-2"])(1,0), null);
  eqx(gate(["0-0","0-1","0-2"])(1,1), { chapter:1, item:0 });
  // bab tanpa checklist tidak mengunci
  eqx(checklistPrerequisite([1,0,2],(c,j)=>c===0&&j===0,2,0), null);
  // index.ts menegakkan gerbang per poin di verify + save worksheet
  okx(learningIndex.includes("prerequisitePoint(b, state, chapter, item)"),
    "verify_checklist gerbang per poin");
  okx(learningIndex.includes("prerequisite_item"),
    "409 checklist_locked membawa prerequisite_item");
  okx(learningIndex.includes("fieldItem.get(e.field)"),
    "save_worksheet gerbang per poin");
}
console.log(`ENTITLEMENT HARNESS: ${45+extra} assertions OK`);
