import { lazy, Suspense, useState } from 'react';
import { ClientOnly } from '@tanstack/react-router';
import { ArrowDownWideNarrow, Bike, MapPin, ShoppingBag, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { mapAnalytics, money, setLocation, type MapPeriod } from './engine';
import { useSadan } from './store';
import { Stat } from './dashboard';

const MapView=lazy(()=>import('./map-view'));
export function MapAnalytics(){
 const {state,update}=useSadan();
 const [mode,setMode]=useState<'operations'|'customers'|'orders'>('customers');
 const [period,setPeriod]=useState<MapPeriod>('all');const [area,setArea]=useState('');
 const [sort,setSort]=useState<'customers'|'orders'>('customers');
 const [merchantId,setMerchantId]=useState(state.merchants[0]?.id??'');const [picking,setPicking]=useState(false);
 const analytics=mapAnalytics(state,period);const merchant=state.merchants.find(m=>m.id===merchantId);
 const areas=[...analytics.areas].sort((a,b)=>b[sort]-a[sort]||a.name.localeCompare(b.name,'ar'));
 const visible=analytics.customers.filter(c=>!area||c.area===area);
 const orderCount=visible.reduce((sum,c)=>sum+c.orderCount,0);
 const max=Math.max(1,...areas.map(a=>a[sort]));
 return <>
  <div className="mini-kpis"><Stat title="الزبائن المسجلون" value={state.customers.length} icon={Users} tone="green"/><Stat title="الطلبات خلال الفترة" value={analytics.orders.length} icon={ShoppingBag}/><Stat title="المناطق المسجلة" value={areas.length} icon={MapPin} tone="gold"/></div>
  <section className="map-analysis-section">
   <div className="map-analysis-toolbar">
    <div className="date-tabs" role="group" aria-label="عرض الخريطة">
     <Button variant="ghost" className={mode==='customers'?'selected':''} aria-pressed={mode==='customers'} onClick={()=>{setMode('customers');setSort('customers');setPicking(false)}}><Users/>مواقع الزبائن</Button>
     <Button variant="ghost" className={mode==='orders'?'selected':''} aria-pressed={mode==='orders'} onClick={()=>{setMode('orders');setSort('orders');setPicking(false)}}><ShoppingBag/>كثافة الطلبات</Button>
     <Button variant="ghost" className={mode==='operations'?'selected':''} aria-pressed={mode==='operations'} onClick={()=>setMode('operations')}><Bike/>التجار والمندوبون</Button>
    </div>
    <div className="map-analysis-filters">
     <label className="field">فترة الطلبات<select aria-label="فترة الطلبات" value={period} onChange={e=>setPeriod(e.target.value as MapPeriod)}><option value="all">كل الفترات</option><option value="today">اليوم</option><option value="7">آخر 7 أيام</option><option value="30">آخر 30 يوماً</option></select></label>
     <label className="field">المنطقة<select aria-label="المنطقة على الخريطة" value={area} disabled={mode==='operations'} onChange={e=>setArea(e.target.value)}><option value="">كل المناطق</option>{areas.map(a=><option key={a.name} value={a.name}>{a.name}</option>)}</select></label>
    </div>
   </div>
   <div className="map-analysis-caption"><h2>{mode==='customers'?'مواقع الزبائن في الرمادي':mode==='orders'?'توزيع الطلبات في الرمادي':'التجار والمندوبون في الرمادي'}</h2><span>{mode==='operations'?'التجار ● · المندوبون ●':`${area||'كل المناطق'} · ${money(visible.length)} زبون · ${money(orderCount)} طلب`}</span></div>
   {mode==='operations'&&<div className="map-picker"><label className="field">التاجر المطلوب تحديد موقعه<select value={merchantId} onChange={e=>setMerchantId(e.target.value)}>{state.merchants.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label><span className="map-picker-coords">{merchant?`الموقع المحفوظ: ${merchant.lat.toFixed(5)}، ${merchant.lng.toFixed(5)}`:'اختر تاجراً أولاً'}</span><Button variant={picking?'outline':'default'} disabled={!merchant} onClick={()=>setPicking(!picking)}><MapPin/>{picking?'إلغاء التحديد':'تحديد الموقع على الخريطة'}</Button></div>}
   {picking&&<p className="map-analysis-note">اضغط على الموقع المطلوب للتاجر {merchant?.name}.</p>}
   <ClientOnly fallback={<div className="empty-state">جاري تحميل الخريطة…</div>}><Suspense fallback={<div className="empty-state">جاري تحميل الخريطة…</div>}><MapView mode={mode} period={period} area={area} pickId={picking?merchantId:null} onPick={(lat,lng)=>{if(!merchant)return;update(s=>setLocation(s,'merchants',merchant.id,lat,lng),`تم تحديد موقع ${merchant.name} على الخريطة`);setPicking(false)}}/></Suspense></ClientOnly>
   <div className="map-analysis-note">{mode==='orders'?'● حجم الدائرة وشدة اللون حسب عدد الطلبات؛ الرقم يمثل عدد الطلبات ضمن مربع جغرافي تقريبي بطول 1 كم.':mode==='customers'?'● مواقع الزبائن المحفوظة':'● التجار · ● المندوبون'}<span>بيانات المحاكاة · الطلبات تشمل جميع الحالات، ومنها الملغاة والمرتجعة.</span></div>
   {mode!=='operations'&&(analytics.unlocatedCustomers>0||analytics.unlocatedOrders>0)&&<p className="map-analysis-note text-warning">خارج الخريطة: {money(analytics.unlocatedCustomers)} زبون بلا موقع صالح و{money(analytics.unlocatedOrders)} طلب بلا موقع زبون صالح.</p>}
   {mode!=='operations'&&(visible.length===0||(mode==='orders'&&orderCount===0))&&<p className="empty-state">{mode==='orders'?'لا توجد طلبات ضمن الفترة والمنطقة المحددتين.':'لا يوجد زبائن ضمن المنطقة المحددة.'}</p>}
  </section>
  <section className="area-ranking">
   <div className="module-toolbar"><h2>المناطق الأكثر نشاطاً</h2><div className="date-tabs" role="group" aria-label="ترتيب المناطق"><Button variant="ghost" className={sort==='customers'?'selected':''} aria-pressed={sort==='customers'} onClick={()=>setSort('customers')}><ArrowDownWideNarrow/>حسب الزبائن</Button><Button variant="ghost" className={sort==='orders'?'selected':''} aria-pressed={sort==='orders'} onClick={()=>setSort('orders')}><ArrowDownWideNarrow/>حسب الطلبات</Button></div></div>
   <div className="table-scroll"><table className="data-table"><thead><tr><th>الترتيب</th><th>المنطقة</th><th>الزبائن</th><th>الطلبات</th><th>حصة {sort==='customers'?'الزبائن':'الطلبات'}</th></tr></thead><tbody>{areas.map((a,i)=><tr key={a.name}><td>{i+1}</td><td><Button variant="link" className="h-auto p-0" onClick={()=>{setArea(a.name);setMode(sort==='customers'?'customers':'orders');setPicking(false)}}>{a.name}</Button></td><td>{money(a.customers)}</td><td>{money(a.orders)}</td><td><meter className="area-density-meter" min={0} max={max} value={a[sort]} aria-label={`كثافة ${a.name}`}/><span className="text-muted-foreground text-xs"> {Math.round(100*a[sort]/Math.max(1,sort==='customers'?state.customers.length:analytics.orders.length))}%</span></td></tr>)}</tbody></table></div>
   {!areas.length&&<p className="empty-state">لا توجد مناطق مسجلة.</p>}
   <p className="map-analysis-note">حسب اسم المنطقة المحفوظ في سجل الزبون؛ ليست حدوداً رسمية للأحياء.</p>
  </section>
 </>;
}