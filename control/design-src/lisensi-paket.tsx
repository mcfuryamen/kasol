/* Paket lisensi: harga numerik tahunan/seumur hidup langsung
   di products (license_price_annual/license_price_lifetime).
   Kosong = belum ditawarkan. Satu template semua software. */
import { useState } from "react";
import { api } from "./api";
import { CustomNumberInput } from "./controls";
import { pushToast } from "./toast";
type Row=Record<string,unknown>;
const s=(v:unknown)=>v==null?"":String(v);
const rp=(v:string)=>v===""?"Belum ditawarkan":`Rp${Math.round(Number(v)).toLocaleString("id-ID")}`;
export function LisensiPaketCard({product,onRefresh}:{product:Row;onRefresh:()=>Promise<void>}){
 const [annual,setAnnual]=useState(product.license_price_annual==null?"":s(product.license_price_annual));
 const [lifetime,setLifetime]=useState(product.license_price_lifetime==null?"":s(product.license_price_lifetime));
 const [busy,setBusy]=useState(false);
 const sold=[annual,lifetime].filter(v=>Number(v)>0).length;
 const parse=(v:string,label:string)=>{const t=v.trim();if(t==="")return null;const n=Number(t);if(!Number.isFinite(n)||n<=0)throw new Error(`Harga ${label} harus angka rupiah di atas 0, atau kosongkan bila belum ditawarkan.`);return Math.round(n);};
 const save=async()=>{setBusy(true);try{
  await api.saveCrudRecord({entity:"product",externalId:s(product.id),origin:"control",data:{license_price_annual:parse(annual,"tahunan"),license_price_lifetime:parse(lifetime,"seumur hidup")}});
  pushToast("success","Harga paket lisensi tersimpan.");await onRefresh();
 }catch(e){pushToast("error",e instanceof Error?e.message:"Harga paket belum bisa disimpan.");}finally{setBusy(false);}};
 const row=(label:string,sub:string,value:string,set:(v:string)=>void)=>(
  <div className="lp-row">
   <div className="lp-row-head"><div className="lp-row-title"><b>{label}</b><span>{sub}</span></div>
   <span className={`chip ${Number(value)>0?"green":"grey"}`}>{Number(value)>0?"Dijual":"Belum ditawarkan"}</span></div>
   <div className="lp-price"><span className="lp-price-now">{rp(value)}</span>
   <label className="field lp-field"><span>Harga (Rp)</span>
   <CustomNumberInput ariaLabel={`Harga ${label}`} value={value} placeholder="Kosong = belum ditawarkan" onChange={set}/></label></div>
  </div>);
 return <section className="card pa-card lp-card"><div className="card-head"><div><h2>Paket lisensi</h2>
 <div className="card-sub">Harga jual Beli Lisensi Mitra dari data produk ini. Kosong berarti belum ditawarkan.</div></div>
 <span className={`chip ${sold>0?"green":"grey"}`}>{sold} paket dijual</span></div>
 <div className="lp-list">{row("Tahunan","1 tahun",annual,setAnnual)}{row("Seumur Hidup","Sekali bayar",lifetime,setLifetime)}</div>
 <div className="lp-add"><button type="button" className="btn primary small" disabled={busy} onClick={()=>void save()}>{busy?"Menyimpan…":"Simpan harga paket"}</button></div></section>;
}
