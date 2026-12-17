import assert from "node:assert";
import {
  decideEntitlement, isFreeBlueprint, isFreePackage, freePackages, catalogIsPublic,
  normalizeContent, isFullContent, pruneSopToSample, structureFromContent,
} from "./entitlement.ts";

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
// paket aplikasi gratis membuka materi, SOP tetap contoh
const freeApp = { ...paid, packages:{ blueprint:{price:79000}, blueprint_app:{price:null, free:true} } };
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:freeApp, verifiedPackages:[]});
assert.equal(d.materi,true); assert.equal(d.sopFull,false);
// harga kosong tanpa free di paket mana pun bukan gratis
const unset = { ...paid, packages:{ blueprint:{price:null}, blueprint_app_template:{price:null} } };
assert.deepEqual(freePackages(unset), []);
d = decideEntitlement({authenticated:true, contentPublished:true, catalogEntry:unset, verifiedPackages:[]});
assert.equal(d.materi,false);
// free=true tapi harga masih terisi = belum gratis (saklar Control mengosongkan harga)
assert.equal(isFreePackage({ ...paid, packages:{ blueprint:{price:15000, free:true} } }, "blueprint"), false);
console.log("ENTITLEMENT HARNESS: 38 assertions OK");
