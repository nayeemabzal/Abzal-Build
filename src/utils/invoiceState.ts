import type { BuildInvoiceRecord } from '../lib/data/backendTypes'

/**
 * Invoice lifecycle safeguards — ported from Volt (2026-04-18).
 *
 * These guards protect committed invoice history from accidental
 * deletion and enforce the voided-invoice exclusion pattern across
 * totals, collections, and closeout surfaces.
 */

export function isVoidedInvoice(invoice: BuildInvoiceRecord) {
  return invoice.status === 'voided'
}

/**
 * A committed invoice is any invoice that has left draft state,
 * has been delivered to the client, or has received payment.
 * These records must never be hard-deleted — only voided.
 */
export function isCommittedInvoice(invoice: BuildInvoiceRecord) {
  return (
    (!isVoidedInvoice(invoice) && invoice.status !== 'draft') ||
    invoice.deliveryStatus === 'sent' ||
    Math.max(invoice.paidAmount ?? 0, 0) > 0.009
  )
}

export function getCommittedInvoices(invoices: BuildInvoiceRecord[]) {
  return invoices.filter(isCommittedInvoice)
}

export function getCommittedOpenInvoices(invoices: BuildInvoiceRecord[]) {
  return getCommittedInvoices(invoices).filter(
    (invoice) => Math.max(invoice.amount - invoice.paidAmount, 0) > 0.009,
  )
}

/**
 * Only pure drafts that have never been sent and have no payments
 * or due-date commitment can be hard-deleted.
 */
export function canDeleteInvoice(invoice: BuildInvoiceRecord) {
  const hasAppliedPayments = Math.max(invoice.paidAmount ?? 0, 0) > 0.009

  return (
    invoice.status === 'draft' &&
    invoice.deliveryStatus !== 'sent' &&
    !invoice.dueDate &&
    !hasAppliedPayments
  )
}

/**
 * Voiding is the soft-delete path for committed invoices.
 * Already-voided, draft, and paid invoices cannot be voided.
 * Invoices with applied payments must have those reversed first.
 */
export function canVoidInvoice(invoice: BuildInvoiceRecord) {
  const hasAppliedPayments = Math.max(invoice.paidAmount ?? 0, 0) > 0.009

  return (
    !isVoidedInvoice(invoice) &&
    invoice.status !== 'draft' &&
    invoice.status !== 'paid' &&
    !hasAppliedPayments
  )
}

/**
 * Safe billing total that excludes voided invoices.
 */
export function getActiveBillingTotal(invoices: BuildInvoiceRecord[]) {
  return invoices
    .filter((invoice) => !isVoidedInvoice(invoice))
    .reduce((sum, invoice) => sum + invoice.amount, 0)
}

/**
 * Safe open-balance total that excludes voided invoices.
 */
export function getActiveOpenBalance(invoices: BuildInvoiceRecord[]) {
  return invoices
    .filter((invoice) => !isVoidedInvoice(invoice))
    .reduce((sum, invoice) => sum + Math.max(invoice.amount - invoice.paidAmount, 0), 0)
}
