import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Landmark, Printer, Receipt, ShoppingBag, Store, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { money, merchantAccountSummaries, type Entry } from './engine';
import { useSadan } from './store';
import { DataTable, type Column } from './table';
import { Stat } from './dashboard';

export function MerchantReports({ onViewOrder }: { onViewOrder: (id: string) => void }) {
 const { state } = useSadan();
 const [merchantId, setMerchantId] = useState('all');
 const [period, setPeriod] = useState('الكل');
 const days = period === 'اليوم' ? 1 : period === 'آخر 7 أيام' ? 7 : period === 'آخر 30 يوماً' ? 30 : null;
 const from = days === null ? null : new Date();
 if (from) {
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - (days ?? 1) + 1);
 }
 const rows = merchantAccountSummaries(state, from, merchantId);
 const selected = state.merchants.find(m => m.id === merchantId);
 const summary = rows.reduce((total, row) => ({
  sales: total.sales + row.sales,
  orders: total.orders + row.orders,
  commission: total.commission + row.commission,
  settlement: total.settlement + row.settlement,
 }), { sales: 0, orders: 0, commission: 0, settlement: 0 });
 const statement = selected ? state.entries
  .filter(entry => entry.entityId === selected.id && (!from || new Date(entry.date) >= from))
  .sort((a, b) => b.date.localeCompare(a.date)) : [];
 const accountColumns: Column<(typeof rows)[number]>[] = [
  { key: 'name', title: 'التاجر', value: row => row.name, render: row => <Button variant="link" className="h-auto p-0 text-[11px]" onClick={() => setMerchantId(row.merchantId)}>{row.name}</Button> },
  { key: 'orders', title: 'الطلبات المدفوعة', value: row => row.orders },
  { key: 'sales', title: 'صافي المبيعات د.ع', value: row => row.sales, render: row => <b>{money(row.sales)}</b> },
  { key: 'commission', title: 'عمولة سدن د.ع', value: row => row.commission },
  { key: 'rounding', title: 'فروقات التقريب د.ع', value: row => row.rounding },
  { key: 'electronic', title: 'مستحق إلكتروني د.ع', value: row => row.electronicSettlement },
  { key: 'cash', title: 'تسوية نقدية د.ع', value: row => row.cashSettlement },
  { key: 'wallet', title: 'المحفظة الحالية د.ع', value: row => row.wallet, render: row => <b className="text-success">{money(row.wallet)}</b> },
 ];
 const statementColumns: Column<Entry>[] = [
  { key: 'id', title: 'رقم المعاملة', value: entry => entry.id, render: entry => <span className="table-id">{entry.id}</span> },
  { key: 'date', title: 'التاريخ والوقت', value: entry => new Date(entry.date).toLocaleString('ar-IQ') },
  { key: 'order', title: 'الطلب', value: entry => entry.orderId || 'حركة يدوية', render: entry => <Button variant="link" className="h-auto p-0 text-[10px]" disabled={!entry.orderId} onClick={() => onViewOrder(entry.orderId)}>{entry.orderId || 'حركة يدوية'}</Button> },
  { key: 'account', title: 'الحساب', value: entry => entry.account },
  { key: 'type', title: 'نوع الحركة', value: entry => entry.type },
  { key: 'amount', title: 'المبلغ د.ع', value: entry => entry.amount, render: entry => <b className={entry.amount < 0 ? 'text-destructive' : 'text-success'} dir="ltr">{money(entry.amount)}</b> },
  { key: 'before', title: 'الرصيد السابق', value: entry => entry.before },
  { key: 'after', title: 'الرصيد الجديد', value: entry => entry.after },
 ];
 const scopeName = selected?.name ?? 'كل التجار';
 return <>
  <div className="module-toolbar">
   <div className="grid w-full gap-3 sm:grid-cols-2 lg:flex lg:w-auto">
    <label className="field min-w-56">التاجر
     <select aria-label="فلتر التاجر" value={merchantId} onChange={event => setMerchantId(event.target.value)}>
      <option value="all">كل التجار</option>
      {state.merchants.map(merchant => <option key={merchant.id} value={merchant.id}>{merchant.name}</option>)}
     </select>
    </label>
    <label className="field min-w-44">الفترة
     <select aria-label="فترة تقرير التجار" value={period} onChange={event => setPeriod(event.target.value)}>
      <option>الكل</option><option>اليوم</option><option>آخر 7 أيام</option><option>آخر 30 يوماً</option>
     </select>
    </label>
   </div>
   <Button variant="outline" onClick={() => window.print()}><Printer /> حفظ PDF</Button>
  </div>
  <div className="demo-banner"><Store size={17} />كشوف مستقلة لمبيعات كل تاجر وعمولته ومستحقاته؛ رسوم خدمة السلة وأجور التوصيل تبقى في حساباتهما المنفصلة.</div>
  <div className="stats-grid">
   <Stat title="صافي مبيعات المنتجات" value={summary.sales} unit="د.ع" tone="green" icon={ShoppingBag} note={scopeName} />
   <Stat title="الطلبات المدفوعة" value={summary.orders} icon={Receipt} note="الطلبات غير المستردة بالفترة" />
   <Stat title="عمولات سدن" value={summary.commission} unit="د.ع" icon={Landmark} note={selected ? `نسبة العمولة ${selected.commission}%` : 'مجموع عمولات التجار'} />
   <Stat title="مستحقات التجار المسجلة" value={summary.settlement} unit="د.ع" icon={Wallet} tone="gold" note="إلكترونية ونقدية بعد التقريب" />
  </div>
  {selected ? <>
   <section className="panel mb-5">
    <div className="panel-head"><div><h2>حساب {selected.name}</h2><p>المحفظة الحالية لا تتأثر بفلتر الفترة، بينما الحركات والملخصات تتبع الفترة المختارة.</p></div><Button variant="outline" size="sm" onClick={() => setMerchantId('all')}>عرض كل التجار</Button></div>
    <div className="detail-metrics px-5 pb-5">
     <div>المحفظة الإلكترونية الحالية<strong>{money(selected.wallet)} د.ع</strong></div>
     <div>التسويات النقدية بالفترة<strong>{money(rows[0]?.cashSettlement ?? 0)} د.ع</strong></div>
     <div>فروقات التقريب بالفترة<strong>{money(rows[0]?.rounding ?? 0)} د.ع</strong></div>
    </div>
   </section>
   <div className="panel-head px-1"><div><h2>سجل حركات {selected.name}</h2><p>كل دفعة وتسوية واسترداد وحركة يدوية مسجلة على حساب التاجر.</p></div></div>
   <DataTable key={selected.id} rows={statement} columns={statementColumns} />
  </> : <>
   <section className="panel mb-5">
    <div className="panel-head"><div><h2>مقارنة عمولات التجار</h2><p>اضغط اسم أي تاجر في الجدول لفتح كشف حسابه المستقل.</p></div></div>
    <div className="chart-wrap"><ResponsiveContainer><BarChart data={rows} margin={{ bottom: 20, right: 15 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} angle={-15} /><YAxis tick={{ fontSize: 10 }} /><Tooltip formatter={(value: number) => `${money(value)} د.ع`} /><Bar dataKey="commission" name="العمولة" fill="var(--success)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
   </section>
   <div className="panel-head px-1"><div><h2>الحسابات المنفصلة للتجار</h2><p>المبيعات بعد توزيع الخصم، والمستحقات بعد العمولة والتقريب.</p></div></div>
   <DataTable rows={rows} columns={accountColumns} />
  </>}
 </>;
}
