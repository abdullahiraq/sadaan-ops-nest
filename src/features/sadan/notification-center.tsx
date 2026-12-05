import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Bell, CheckCheck, Check, Headphones, ShoppingBag, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSadan } from './store';
import { markNotificationsRead, notifications, type PanelNotification } from './support-engine';

export function NotificationCenter({ onClose }: { onClose?: () => void }) {
  const { state, update } = useSadan();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('الكل');
  const [limit, setLimit] = useState(12);
  const all = notifications(state);
  const unread = all.filter(n => !n.read).length;
  const found = all.filter(n => filter === 'الكل' || (filter === 'غير المقروءة' ? !n.read : n.path === '/support'));
  function open(n: PanelNotification) {
    update(s => markNotificationsRead(s, [n.id]), '');
    if (n.path === '/support') void navigate({ to: '/support', search: { ticket: n.ticketId } });
    else void navigate({ to: n.path });
    onClose?.();
  }
  return <div className="notification-center">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <span className="text-xs text-muted-foreground">{unread} إشعار غير مقروء</span>
      <Button variant="secondary" size="sm" disabled={!unread} onClick={() => update(s => markNotificationsRead(s, all.map(n => n.id)), '')}><CheckCheck /> تعليم الكل كمقروء</Button>
    </div>
    <div className="flex flex-wrap gap-2 mb-4">{['الكل', 'غير المقروءة', 'الدعم'].map(f => <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => { setFilter(f); setLimit(12); }}>{f}</Button>)}</div>
    <div className="notification-list">{found.slice(0, limit).map(n => {
      const Icon = n.path === '/support' ? Headphones : n.path === '/orders' ? ShoppingBag : Package;
      return <div key={n.id} className={`notification-row ${n.read ? '' : 'unread'}`}>
        <span className="activity-icon"><Icon size={16} /></span>
        <Button variant="ghost" className="notification-open" onClick={() => open(n)}><span><b>{n.title}</b><span className="block text-muted-foreground font-normal mt-1">{n.description}</span>{n.date && <time className="block text-muted-foreground text-[10px] mt-2">{new Date(n.date).toLocaleString('ar-IQ')}</time>}</span></Button>
        {!n.read && <Button variant="ghost" size="icon" aria-label={`تعليم ${n.title} كمقروء`} title="تعليم كمقروء" onClick={() => update(s => markNotificationsRead(s, [n.id]), '')}><Check /></Button>}
      </div>;
    })}{!found.length && <div className="empty-state"><Bell className="mx-auto mb-3" />لا توجد إشعارات</div>}</div>
    {found.length > limit && <Button variant="outline" className="w-full mt-3" onClick={() => setLimit(l => l + 12)}>عرض المزيد</Button>}
  </div>;
}