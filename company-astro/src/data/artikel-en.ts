/**
 * artikel-en.ts — lapisan DATA versi bahasa Inggris artikel.
 * Sumber utama tetap Supabase site_content.artikel: bila artikel di
 * database membawa field `en` ({ title, excerpt, category, tags,
 * content }), loader data/portfolio.ts memakainya. Peta di bawah
 * hanya cadangan untuk artikel yang versi Inggrisnya belum diisi
 * di Control, supaya tampil saat bahasa Inggris dipilih.
 * Bentuk isi sama persis artikel aslinya (paragraf dipisah baris
 * kosong, baris "## " subjudul, baris "- " daftar, tautan
 * [teks](/artikel/slug)) dan urutan blok/paragraf/daftarnya harus
 * sejajar dengan versi Indonesia — halaman menukar teks per elemen
 * tanpa mengubah struktur, paginasi, dan daftar isi.
 */
export interface ArtikelEnMentah {
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  content: string;
}

export const artikelEnCadangan: Record<string, ArtikelEnMentah> = {
  'sop-kasir-anti-maling': {
    title: 'Anti-Theft Cashier SOP: Closing the Gaps Employees Use to Steal',
    excerpt:
      'An anti-theft cashier SOP from the bitter experience of being played by my own employees: the cashier fraud loopholes used most often, shift opening and closing rules, how to govern voids and refunds, stock counts, and the role of a cashier app in closing the gaps.',
    category: 'Management',
    tags: [
      'cashier SOP',
      'employee fraud',
      'anti-theft cashier',
      'cash discrepancy',
      'store management',
    ],
    content: `I have been played by my own employees. It stings: the store looked busy, stock looked like it was moving, but the cash in the drawer kept coming up a little short, bit by bit. Not short by enough to notice right away, but short by small amounts, routinely — and those small amounts are exactly the hardest to trace when your cashier SOP has holes in it.

I wrote this article from that bitter experience: a realistic anti-theft cashier SOP for small food stalls (warung), grocery shops, cafés, and small retail stores — the employee fraud loopholes used most often, the register rules for every shift, and the role of a cashier app in locking the gaps shut. The goal is not suspicion, but a tidy system where honest people feel comfortable and dishonest people have no room to move.

## Why Cashier Fraud Often Goes Undetected

Cashier fraud rarely looks like grabbing a fistful of cash and running. What usually happens is a small leak disguised as an ordinary mistake: extra change handed to a friend, a transaction never entered, a receipt voided after the customer leaves, goods walking out unrecorded. The amounts are small and spread out, so owners often only realize months later.

It gets worse when records are still manual. Without a record of who logged in, which transactions were voided, and how big the cash discrepancy was at each shift close, you cannot tell a human error from a pattern of fraud. The principle of a good cashier SOP is simple: everything that happens at the register is recorded and can be traced back.

## The Employee Fraud Loopholes Used Most Often

Before making rules, you have to know where the holes are. These are the patterns I run into most often in the field:

The pattern is clear: almost every loophole exploits the absence of records, division of duties, and routine checks. An anti-theft cashier SOP closes those three things. If the leak is already running and you want to trace it, read [retail financial forensics](/artikel/forensik-keuangan-ritel) too.

- Transactions never entered: the customer pays cash, the goods are handed over, the money goes into a pocket, and there is no record at all.
- Fake voids and refunds: a transaction is voided or refunded in the system after the customer goes home, and the money is taken.
- Friend pricing: goods are entered at a lower price, and the difference is split with a customer who is in on it.
- Played change: a customer in a hurry does not count their change, the difference sits in the drawer, then gets taken at closing.
- Goods out without a receipt: passed to a friend, bagged as if already paid, stock drops but no sale is recorded.
- Cash discrepancies covered up: today's shortage is patched with tomorrow's surplus, so the report always looks fine even though it never truly balances.

## Basic Cash Register Rules That Must Run

First rule: one person, one account, one responsibility. Every cashier logs in with their own account, not a shared account whose PIN everyone knows. If there is a discrepancy, you know whose shift to check. A shared account lets everyone pass the blame around.

Second rule: the cash drawer opens only through a transaction. Every drawer opening outside a transaction — say, to exchange money — must have a reason and be recorded. The habit of opening the drawer for no reason is the easiest door for leaks to walk through.

Third rule: personal money does not mix in the cashier area. Wallets and bags stay in a designated place, far from the drawer — removing temptation while protecting honest employees from accusations.

Fourth rule: every customer must receive a receipt, and the receipt must be printed or sent digitally. A receipt is proof the transaction really entered the system. If a cashier starts claiming the printer has been broken for days, that is a sign to investigate, not something to keep excusing.

## Opening and Closing Shifts Without Mystery Shortages

Cash discrepancies are most often born in sloppy shift handovers. Make this sequence a daily habit:

The key words are "as it is". A small discrepancy recorded honestly is far healthier than a report that always balances because it was engineered. If a discrepancy shows up once in a while in a reasonable amount, that is human. If it shows up in a pattern on the same person's shift, you have data to act on — not just a gut feeling.

- Start of shift: the cashier counts the opening float in the drawer, matches it against the previous shift's record, then logs in with their own account.
- During the shift: every sale, void, and refund goes into the system; no transaction happens outside the cashier app for any reason.
- End of shift: the cashier counts the physical cash, compares it with the total cash sales in the report, and records the discrepancy as it is.
- Handover: the next cashier witnesses the count of the float they receive, instead of just accepting it.

## Voids, Refunds, and Discounts: The Three Most Dangerous Buttons

In any cashier app, these three features are the most abused: voiding a transaction, refunding money, and manual price cuts. That does not mean the features should be turned off — customers do sometimes buy the wrong thing, and promos do need to run. What you need to govern is who is allowed to press them.

Set clear authority limits. A cashier may void an unpaid item entered by mistake, but a refund after payment is complete needs owner or supervisor approval. Manual discounts outside the promos already set up in the system are the same: there must be a reason and an approval. Every void and refund must leave a trail in the report — who, when, which transaction, and why.

Check the void and refund report regularly, say once a week, to look for patterns. Once or twice is normal; a dozen times on the same shift is something you must ask about.

## Stock Counts: The Cashier SOP's Mandatory Partner

A strict cashier SOP is useless if stock is never reconciled. Goods leaving without a receipt do not show up in the sales report; they only show up when physical stock is counted. That is why regular stock counts (stok opname) are its mandatory partner.

You do not have to count everything every day. Count your best-selling and most expensive items weekly, the rest monthly. What matters is consistency, and comparing the results against sales records. Repeated stock discrepancies on the same item are a strong clue that goods are leaving unrecorded — I cover that pattern specifically in [stock counts: hell for employees, heaven for owners](/artikel/stok-opname-neraka).

## The Role of a Cashier App in Closing the Gaps

All the rules above get much lighter if your cashier app actually supports them. Make sure these exist: per-employee login with clear roles, sales reports per shift and per cashier, a void and refund history that cannot be quietly deleted, stock that decreases automatically with every transaction, and reports you can monitor without coming to the store.

In the Kasir Solo ecosystem, that is the foundation: the account attaches to the person, the devices using the account stay monitored, and shift reports can be checked by the owner from anywhere. But an app is only a tool — no matter how advanced, it does not help if the PIN is shared around and the reports are never opened. Be careful choosing the app, too; [the danger of pirated cashier software](/artikel/bahaya-software-bajakan) is real, and your data is at stake.

## Building a Culture of Honesty, Not Suspicion

Finally: a healthy SOP does not make the store atmosphere tense. Explain to the team why these rules exist — not to accuse them, but to protect everyone from being blamed for a discrepancy that was not their doing. Honest employees are actually glad their counts can be proven clean.

Give people a humane way out: an employee short on money is better off daring to ask for an official advance than quietly taking from the drawer. A firm SOP plus an owner who can be talked to is the hardest combination to break through.

## Conclusion

Employee fraud at the register almost always exploits gaps in the system, not just bad intent. Close the gaps with a cashier SOP that is simple but consistent: an account per person, the drawer opened only through transactions, receipts always issued, shift opening and closing counted and recorded as they are, voids and refunds approved and traceable, regular stock counts, and a cashier app that makes it all recorded automatically.

Start this week: separate cashier accounts per employee and make counting the opening and closing float a habit. Those two habits close most of the gaps; tidy up the rest gradually. Need a cashier system that supports this SOP out of the box? You know who to call.`,
  },
};
