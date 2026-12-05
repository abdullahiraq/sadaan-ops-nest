import { uid, type RecordRow, type State } from './engine';
import type { SupportDetails } from './support-types';

// Legacy simulation tickets have no requester; never assign an invented customer.
export function details(ticket: RecordRow): SupportDetails {
  return ticket.support ?? { requesterType: 'customer', requesterId: '', orderId: '', priority: 'عادية', assignee: '', updatedAt: ticket.date, messages: [] };
}
export function requesterName(state: State, ticket: RecordRow) {
  const d = details(ticket);
  return (d.requesterType === 'merchant' ? state.merchants : state.customers).find(e => e.id === d.requesterId)?.name ?? 'غير محدد';
}
export function saveTicket(state: State, ticket: RecordRow): State {
  if (!ticket.name.trim()) throw new Error('أدخل عنوان التذكرة');
  const d = details(ticket);
  const requester = (d.requesterType === 'merchant' ? state.merchants : state.customers).find(e => e.id === d.requesterId);
  if (!requester) throw new Error('اختر صاحب التذكرة');
  if (d.orderId) {
    const order = state.orders.find(o => o.id === d.orderId);
    if (!order || (d.requesterType === 'customer' ? order.customerId !== requester.id : !order.subs.some(s => s.merchantId === requester.id))) throw new Error('الطلب لا يخص صاحب التذكرة');
  }
  const next = structuredClone(state);
  const rows = next.records['support'] ?? [];
  const index = rows.findIndex(r => r.id === ticket.id);
  const existing = index >= 0 ? rows[index] : undefined;
  const saved = { ...structuredClone(ticket), support: { ...d, messages: existing ? details(existing).messages : d.messages, updatedAt: new Date().toISOString() } };
  if (index < 0) rows.unshift(saved); else rows[index] = saved;
  next.records['support'] = rows;
  return next;
}
export function addSupportMessage(state: State, ticketId: string, text: string, kind: 'reply' | 'note'): State {
  const next = structuredClone(state);
  const ticket = next.records['support']?.find(r => r.id === ticketId);
  if (!ticket) throw new Error('التذكرة غير موجودة');
  if (ticket.status === 'مغلق') throw new Error('أعد فتح التذكرة قبل إضافة رسالة');
  if (!text.trim()) throw new Error('اكتب الرسالة أولاً');
  const d = details(ticket);
  const date = new Date().toISOString();
  ticket.support = { ...d, updatedAt: date, messages: [...d.messages, { id: uid('MSG'), text: text.trim(), date, author: 'عبدالله سالم', kind, delivery: kind === 'note' ? 'local' : 'awaiting_connection' }] };
  if (kind === 'reply') ticket.status = 'قيد المعالجة';
  return next;
}
export type PanelNotification = { id: string; title: string; description: string; date: string; path: '/support' | '/orders' | '/products'; ticketId: string; read: boolean };
export function notifications(state: State): PanelNotification[] {
  const read = new Set(state.readNotifications ?? []);
  const support = (state.records['support'] ?? []).map(t => {
    const d = details(t);
    const latest = d.messages.filter(m => m.kind === 'customer').at(-1);
    const id = latest ? `support:${t.id}:${latest.id}` : `support:${t.id}`;
    return { id, title: latest ? `رسالة جديدة · ${t.id}` : `تذكرة دعم · ${t.id}`, description: t.name, date: latest?.date ?? t.date, path: '/support' as const, ticketId: t.id, read: read.has(id) };
  });
  const orders = state.orders.filter(o => o.status === 'جديد').map(o => {
    const id = `order:${o.id}`;
    return { id, title: `طلب جديد ${o.id}`, description: 'بانتظار قبول التاجر', date: o.date, path: '/orders' as const, ticketId: '', read: read.has(id) };
  });
  const stock = state.products.filter(p => p.stock < 30).map(p => {
    const id = `stock:${p.id}:${p.stock}`;
    return { id, title: 'مخزون منخفض', description: `${p.name} · متوفر ${p.stock}`, date: '', path: '/products' as const, ticketId: '', read: read.has(id) };
  });
  return [...support, ...orders, ...stock].sort((a, b) => Number(a.read) - Number(b.read) || b.date.localeCompare(a.date));
}
export function markNotificationsRead(state: State, ids: string[]): State {
  return { ...state, readNotifications: [...new Set([...(state.readNotifications ?? []), ...ids])] };
}