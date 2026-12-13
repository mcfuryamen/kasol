// Footer modal sungguhan: tombol aksi yang state-nya tinggal di dalam
// komponen isi modal (form CRUD, form kontak, detail kontak, editor CMS)
// dirender lewat portal ke .sheet-foot di dasar sheet, bukan sebagai bar
// di dalam .sheet-body yang scroll. Dengan begitu footer selalu nempel
// di dasar modal dan tidak ketarik ke atas mengikuti isi.

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Elemen .sheet-foot milik modal yang sedang menampung komponen ini. */
export const SheetFooterSlotContext = createContext<HTMLElement | null>(null);

/** Render tombol aksi ke footer modal (dasar sheet, di luar area scroll). */
export function SheetFooter({ children }: { children: ReactNode }) {
  const slot = useContext(SheetFooterSlotContext);
  if (!slot) return null;
  return createPortal(children, slot);
}
