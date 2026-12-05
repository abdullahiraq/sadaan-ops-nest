import { useEffect, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Bell, Headphones, Plus, Send, StickyNote, Pencil, CheckCheck, MessageSquare, Clock, X, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useSadan } from './store';
import { uid, type RecordRow } from './engine';
import { details, requesterName, saveTicket, addSupportMessage, notifications, markNotificationsRead } from './support-engine';
import { NotificationCenter } from './notification-center';
import { Badge, Stat } from './dashboard';
import { DataTable, type Column } from './table';
import { OrderDetailDialog } from './order-dialogs';

export function SupportCenter() {
  const { state, update } = useSadan();
  const { ticket: selectedId } = useSearch({ from: '/support' });
  const navigate = useNavigate();
  const [tab, setTab] = useState('tickets');
  const [status, setStatus] = useState('الكل');
  const [priority, setPriority] = useState('الكل');
  const [assignee, setAssignee] = useState('الكل');
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [orderId, setOrderId] = useState('');
  const [text, setText] = useState('');
  const [kind, setKind] = useState<'reply' | 'note'>('reply');
  const [error, setError] = useState('');
  const tickets = state.records['support'] ?? [];
  const selected = tickets.find(t => t.id === selectedId);
  const unread = notifications(state).filter(n => !n.read && n.path === '/support').length;
  const employees = state.records['employees'] ?? [];
  useEffect(() => { setText(''); setError(''); setKind('reply'); if (selectedId) setTab('tickets'); }, [selectedId]);
  function openTicket(t: RecordRow) {
    update(s => markNotificationsRead(s, notifications(s).filter(n => n.ticketId === t.id).map(n => n.id)), '');
    void navigate({ to: '/support', search: { ticket: t.id } });
  }
  function newTicket() {
    const date = new Date().toISOString();
    setEditing({ id: uid('TKT'), name: '', category: 'شكوى طلب', amount: 0, status: 'مفتوح', date, note: '', support: { requesterType: 'customer', requesterId: '', orderId: '', priority: 'عادية', assignee: '', updatedAt: date, messages: [] } });
  }
  const found = tickets.filter(t => (status === 'الكل' || t.status === status) && (priority === 'الكل' || details(t).priority === priority) && (assignee === 'الكل' || details(t).assignee === assignee));
  const columns: Column<RecordRow>[] = [
    { key: 'id', title: 'رقم التذكرة', value: t => t.id, render: t => <Button variant="link" className="p-0 h-auto" onClick={() => openTicket(t)}>{t.id}</Button> },
    { key: 'name', title: 'الموضوع', value: t => t.name },
    { key: 'requester', title: 'صاحب التذكرة', value: t => requesterName(state, t) },
    { key: 'order', title: 'الطلب', value: t => details(t).orderId || '—' },
    { key: 'category', title: 'الفئة', value: t => t.category },
    { key: 'priority', title: 'الأولوية', value: t => details(t).priority, render: t => <span className={`pill ${details(t).priority === 'عاجلة' ? 'red' : details(t).priority === 'عالية' ? 'orange' : 'green'}`}>{details(t).priority}</span> },
    { key: 'assignee', title: 'الموظف المسؤول', value: t => employees.find(e => e.id === details(t).assignee)?.name ?? 'غير معين' },
    { key: 'status', title: 'الحالة', value: t => t.status, render: t => <Badge status={t.status} /> },
    { key: 'date', title: 'آخر تحديث', value: t => new Date(details(t).updatedAt).toLocaleString('ar-IQ') },
    { key: 'actions', title: 'المحادثة', value: () => '', render: t => <Button variant="outline" size="sm" onClick={() => openTicket(t)}><MessageSquare /> فتح</Button> },
  ];
  return <main className="page-content">
    <div className="page-heading"><div><h1>الإشعارات والدعم</h1><p>مركز متابعة شكاوى العملاء والتجار</p></div><Button onClick={newTicket}><Plus /> تذكرة جديدة</Button></div>
    <div className="support-connection-band"><span><span className="status-dot" /> إشعارات اللوحة</span><span className="text-warning">واتساب: غير مربوط</span><span className="text-warning">تطبيق الزبون: غير مربوط</span><span className="text-muted-foreground">بيانات محاكاة محلية</span></div>
    <div className="stats-grid"><Stat title="تذاكر مفتوحة" value={tickets.filter(t => t.status === 'مفتوح').length} icon={Headphones} /><Stat title="قيد المعالجة" value={tickets.filter(t => t.status === 'قيد المعالجة').length} tone="gold" icon={Clock} /><Stat title="تم حلها" value={tickets.filter(t => t.status === 'مغلق').length} tone="green" icon={CheckCheck} /><Stat title="تنبيهات دعم غير مقروءة" value={unread} icon={Bell} /></div>
    <div className="support-tabs"><Button variant={tab === 'tickets' ? 'secondary' : 'ghost'} onClick={() => setTab('tickets')}><Headphones /> التذاكر ({tickets.length})</Button><Button variant={tab === 'notifications' ? 'secondary' : 'ghost'} onClick={() => setTab('notifications')}><Bell /> الإشعارات</Button></div>
    {tab === 'notifications' ? <NotificationCenter /> : <>
      <div className="support-filters"><label className="field">الحالة<select value={status} onChange={e => setStatus(e.target.value)}>{['الكل', 'مفتوح', 'قيد المعالجة', 'مغلق'].map(s => <option key={s}>{s}</option>)}</select></label><label className="field">الأولوية<select value={priority} onChange={e => setPriority(e.target.value)}>{['الكل', 'عادية', 'عالية', 'عاجلة'].map(s => <option key={s}>{s}</option>)}</select></label><label className="field">الموظف المسؤول<select value={assignee} onChange={e => setAssignee(e.target.value)}><option value="الكل">الكل</option><option value="">غير معين</option>{employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label></div>
      <DataTable rows={found} columns={columns} />
    </>}
    <Dialog open={Boolean(selectedId)} onOpenChange={open => { if (!open) void navigate({ to: '/support', search: { ticket: '' } }); }}><DialogContent dir="rtl" className="support-dialog max-w-3xl"><DialogTitle>{selected ? `${selected.id} · ${selected.name}` : 'التذكرة غير موجودة'}</DialogTitle><DialogDescription>{selected ? `${requesterName(state, selected)} · ${selected.category}` : 'قد تكون حُذفت عند إعادة ضبط المحاكاة.'}</DialogDescription>{selected && <div className="modal-body">
      <div className="support-detail-toolbar"><Badge status={selected.status} /><span className="pill">{details(selected).priority}</span><Button variant="outline" size="sm" onClick={() => setEditing(selected)}><Pencil /> تعديل التفاصيل</Button><Button variant="secondary" size="sm" onClick={() => update(s => { const t = s.records['support']?.find(r => r.id === selected.id); if (t) { t.status = t.status === 'مغلق' ? 'مفتوح' : 'مغلق'; t.support = { ...details(t), updatedAt: new Date().toISOString() }; } return s; }, selected.status === 'مغلق' ? 'تمت إعادة فتح التذكرة' : 'تم إغلاق التذكرة')}><CheckCheck />{selected.status === 'مغلق' ? 'إعادة فتح' : 'إغلاق التذكرة'}</Button></div>
      <div className="support-detail-info"><span>المسؤول: <b>{employees.find(e => e.id === details(selected).assignee)?.name ?? 'غير معين'}</b></span>{details(selected).orderId && <Button variant="link" className="h-auto p-0" onClick={() => setOrderId(details(selected).orderId)}>الطلب {details(selected).orderId}</Button>}<span>أُنشئت {new Date(selected.date).toLocaleString('ar-IQ')}</span></div>
      <div className="support-conversation" aria-label="سجل المحادثة" role="log"><div className="support-message original"><span className="text-xs font-bold">تفاصيل المشكلة</span><p>{selected.note || selected.name}</p></div>{details(selected).messages.map(m => <div key={m.id} className={`support-message ${m.kind}`}><div className="support-message-header"><b>{m.author}</b><span>{m.kind === 'note' ? 'ملاحظة داخلية' : m.kind === 'customer' ? 'رسالة العميل' : 'رد للزبون'}</span><time>{new Date(m.date).toLocaleString('ar-IQ')}</time></div><p>{m.text}</p>{m.kind === 'reply' && <span className="support-delivery"><Clock size={12} /> بانتظار ربط تطبيق الزبون · لم يُرسل</span>}</div>)}</div>
      {selected.status !== 'مغلق' && <form onSubmit={e => { e.preventDefault(); try { addSupportMessage(state, selected.id, text, kind); update(s => addSupportMessage(s, selected.id, text, kind), kind === 'note' ? 'تم حفظ الملاحظة الداخلية' : 'تم حفظ الرد محلياً — لم يُرسل للزبون'); setText(''); setError(''); } catch (err) { setError(err instanceof Error ? err.message : 'تعذر حفظ الرسالة'); } }}>
        <div className="flex gap-2 my-3"><Button type="button" variant={kind === 'reply' ? 'secondary' : 'ghost'} size="sm" onClick={() => setKind('reply')}><MessageSquare /> رد للزبون</Button><Button type="button" variant={kind === 'note' ? 'secondary' : 'ghost'} size="sm" onClick={() => setKind('note')}><StickyNote /> ملاحظة داخلية</Button></div><label className="field">{kind === 'note' ? 'ملاحظة لفريق الدعم فقط' : 'نص الرد'}<textarea aria-label="نص الرسالة" required maxLength={5000} rows={4} value={text} onChange={e => setText(e.target.value)} /></label>{error && <p role="alert" className="text-destructive text-xs mt-2">{error}</p>}<div className="form-actions"><Button type="submit" disabled={!text.trim()}><Send /> {kind === 'note' ? 'حفظ الملاحظة' : 'حفظ الرد بانتظار الربط'}</Button></div>
      </form>}
    </div>}</DialogContent></Dialog>
    {editing && <TicketEditor key={editing.id} ticket={editing} onClose={() => setEditing(null)} onSaved={openTicket} />}
    {orderId && <OrderDetailDialog id={orderId} onClose={() => setOrderId('')} />}
    <footer className="page-footer"><span>سدن © 2026</span><span>الردود الخارجية بانتظار الربط</span></footer>
  </main>;
}

function TicketEditor({ ticket, onClose, onSaved }: { ticket: RecordRow; onClose: () => void; onSaved: (t: RecordRow) => void }) {
  const { state, update } = useSadan();
  const [form, setForm] = useState({ ...ticket, support: details(ticket) });
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const entities = form.support.requesterType === 'merchant' ? state.merchants : state.customers;
  const requesters = entities.filter(e => e.id === form.support.requesterId || e.name.includes(query) || e.phone.includes(query));
  const orders = state.orders.filter(o => form.support.requesterType === 'customer' ? o.customerId === form.support.requesterId : o.subs.some(s => s.merchantId === form.support.requesterId));
  const change = (values: Partial<typeof form.support>) => setForm(f => ({ ...f, support: { ...f.support, ...values } }));
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent dir="rtl" className="max-w-2xl support-dialog"><DialogTitle>{ticket.name ? 'تعديل التذكرة' : 'تذكرة دعم جديدة'}</DialogTitle><DialogDescription>{ticket.id} · بيانات محاكاة محلية</DialogDescription><form className="modal-body" onSubmit={e => { e.preventDefault(); try { saveTicket(state, form); update(s => saveTicket(s, form), ticket.name ? 'تم تحديث التذكرة' : 'تم إنشاء التذكرة وإضافة إشعار الدعم'); onClose(); onSaved(form); } catch (err) { setError(err instanceof Error ? err.message : 'تحقق من البيانات'); } }}><div className="form-grid">
    <label className="field col-span-full">موضوع التذكرة<input required minLength={2} maxLength={200} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
    <label className="field">صاحب التذكرة<select value={form.support.requesterType} onChange={e => change({ requesterType: e.target.value === 'merchant' ? 'merchant' : 'customer', requesterId: '', orderId: '' })}><option value="customer">عميل</option><option value="merchant">تاجر</option></select></label>
    <label className="field">بحث بالاسم أو الهاتف<div className="relative"><Search className="absolute right-3 top-3 text-muted-foreground" size={15} /><input className="pr-9" value={query} onChange={e => setQuery(e.target.value)} /></div></label>
    <label className="field">الاسم<select required value={form.support.requesterId} onChange={e => change({ requesterId: e.target.value, orderId: '' })}><option value="">اختر الاسم</option>{requesters.map(e => <option key={e.id} value={e.id}>{e.name} · {e.phone}</option>)}</select></label>
    <label className="field">الطلب المرتبط<select value={form.support.orderId} onChange={e => change({ orderId: e.target.value })}><option value="">بدون طلب</option>{orders.map(o => <option key={o.id}>{o.id}</option>)}</select></label>
    <label className="field">الفئة<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{[...new Set([form.category, 'شكوى طلب', 'تأخر توصيل', 'المحفظة والمدفوعات', 'استرداد', 'حساب العميل', 'استفسار عام'])].map(c => <option key={c}>{c}</option>)}</select></label>
    <label className="field">الأولوية<select value={form.support.priority} onChange={e => change({ priority: e.target.value === 'عاجلة' ? 'عاجلة' : e.target.value === 'عالية' ? 'عالية' : 'عادية' })}>{['عادية', 'عالية', 'عاجلة'].map(p => <option key={p}>{p}</option>)}</select></label>
    <label className="field">الموظف المسؤول<select value={form.support.assignee} onChange={e => change({ assignee: e.target.value })}><option value="">غير معين</option>{(state.records['employees'] ?? []).map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
    <label className="field">الحالة<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{['مفتوح', 'قيد المعالجة', 'مغلق'].map(s => <option key={s}>{s}</option>)}</select></label>
    <label className="field col-span-full">تفاصيل المشكلة<textarea required maxLength={5000} rows={3} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
    </div>{error && <p role="alert" className="text-xs text-destructive mt-3">{error}</p>}<div className="form-actions"><Button type="button" variant="outline" onClick={onClose}><X /> إلغاء</Button><Button type="submit">حفظ التذكرة</Button></div></form></DialogContent></Dialog>;
}