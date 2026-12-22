-- Purging a single invoice (the Super-Admin forensic hard-delete) failed whenever
-- a credit referenced that invoice: credits.invoice_id had ON DELETE NO ACTION,
-- so the FK blocked the DELETE and the app surfaced a generic "Could not
-- permanently delete the invoice." (The clinic-cascade purge deletes credits
-- first and so was unaffected.)
--
-- A purged invoice must not destroy the clinic's credit money — a credit is a
-- balance on the clinic's account. Unlink it instead: ON DELETE SET NULL keeps
-- the credit row and nulls its invoice reference. credits.invoice_id is already
-- nullable, so this is safe and touches no existing data (delete-time behavior
-- only).
alter table public.credits
  drop constraint if exists credits_invoice_id_fkey;

alter table public.credits
  add constraint credits_invoice_id_fkey
    foreign key (invoice_id) references public.invoices(id) on delete set null;
