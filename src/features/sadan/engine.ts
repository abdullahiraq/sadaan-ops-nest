import type { SupportDetails } from './support-types';
export const money = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n));
export const statuses = ['جديد','مقبول','قيد التجهيز','جاهز للاستلام','مع المندوب','تم التسليم','ملغى','مرتجع'] as const;
export type Status = typeof statuses[number];
export type Entity = { id: string; name: string; phone: string; category: string; active: boolean; wallet: number; cash: number; commission: number; lat: number; lng: number };
export type Product = { id: string; name: string; merchantId: string; price: number; stock: number; category: string; sku: string };
export type Item = { productId: string; merchantId: string; name: string; price: number; quantity: number; available: boolean };
export type SubOrder = { merchantId: string; invoice: string; status: Status };
export type OrderTimes = { merchantAcceptedAt?: string; driverAcceptedAt?: string; merchantReadyAt?: string; driverPickedUpAt?: string; deliveredAt?: string; cancelledAt?: string; refundedAt?: string };
export type Order = { id: string; customerId: string; date: string; status: Status; driverId: string; payment: string; items: Item[]; subs: SubOrder[]; discount: number; service: number; delivery: number; paid: boolean; refunded: boolean; times?: OrderTimes };
export type OrderTimelineEvent = { key: keyof OrderTimes | 'createdAt'; label: string; at: string | undefined };
export type Entry = { id: string; date: string; orderId: string; account: string; entityId: string; type: string; amount: number; before: number; after: number; description: string };
export type RecordRow = { id: string; name: string; category: string; amount: number; status: string; date: string; note: string; support?: SupportDetails };
export type Settings = { service: number; delivery: number; rounding: number; radius: number; otherFee: number };
export type State = { merchants: Entity[]; drivers: Entity[]; customers: Entity[]; products: Product[]; orders: Order[]; entries: Entry[]; records: Record<string, RecordRow[]>; settings: Settings; readNotifications?: string[] };
export const uid = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
export function totals(order: Order) { const products = order.items.filter(i => i.available && order.subs.find(s => s.merchantId === i.merchantId)?.status !== 'ملغى').reduce((s,i) => s + i.price*i.quantity,0); const discount = Math.min(order.discount,products); return { products, discount, total: products-discount+order.service+order.delivery }; }
export function estimateRouteMinutes(from:{lat:number;lng:number},to:{lat:number;lng:number}) {
 const radians=(value:number)=>value*Math.PI/180;const dLat=radians(to.lat-from.lat);const dLng=radians(to.lng-from.lng);
 const a=Math.sin(dLat/2)**2+Math.cos(radians(from.lat))*Math.cos(radians(to.lat))*Math.sin(dLng/2)**2;
 const distanceKm=6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
 return Math.max(5,Math.ceil(distanceKm*1.25/25*60));
}
export function estimateOrderDeliveryMinutes(order:Order,merchants:Entity[],customers:Entity[]) {
 const customer=customers.find(c=>c.id===order.customerId);if(!customer)return null;
 const estimates=order.subs.filter(s=>s.status!=='ملغى').map(sub=>merchants.find(m=>m.id===sub.merchantId)).filter((m):m is Entity=>Boolean(m)).map(m=>estimateRouteMinutes(m,customer));
 return estimates.length?Math.max(...estimates):null;
}
export function settlement(sales: number, rate: number, step: number) { const commission = sales*rate/100; const entitlement = sales-commission; const payable = step > 0 ? Math.ceil(entitlement/step)*step : entitlement; return { commission, entitlement, payable, rounding: payable-entitlement }; }
export type MerchantAccountSummary = {
 merchantId: string;
 name: string;
 commissionRate: number;
 orders: number;
 sales: number;
 commission: number;
 rounding: number;
 settlement: number;
 electronicSettlement: number;
 cashSettlement: number;
 wallet: number;
};
export function merchantOrderSales(order: Order, merchantId: string) {
 const sub=order.subs.find(s=>s.merchantId===merchantId);
 if(!sub||sub.status==='ملغى')return 0;
 const gross=order.items.filter(i=>i.available&&i.merchantId===merchantId).reduce((sum,i)=>sum+i.price*i.quantity,0);
 const orderProducts=totals(order).products;
 return gross-(orderProducts?totals(order).discount*gross/orderProducts:0);
}
const isReversibleType=(entry:Entry,type:string)=>entry.type===type||entry.type===`استرداد · ${type}`;
export function merchantAccountSummaries(state: State, from: Date|null=null, merchantId='all'): MerchantAccountSummary[] {
 const merchants=state.merchants.filter(m=>merchantId==='all'||m.id===merchantId);
 const paidOrders=state.orders.filter(o=>o.paid&&!o.refunded&&(!from||new Date(o.date)>=from));
 const entries=state.entries.filter(e=>!from||new Date(e.date)>=from);
 return merchants.map(merchant=>{
  const orders=paidOrders.filter(o=>o.subs.some(s=>s.merchantId===merchant.id&&s.status!=='ملغى'));
  const merchantEntries=entries.filter(e=>e.entityId===merchant.id);
  const sum=(predicate:(entry:Entry)=>boolean)=>merchantEntries.filter(predicate).reduce((total,e)=>total+e.amount,0);
  return {
   merchantId:merchant.id,
   name:merchant.name,
   commissionRate:merchant.commission,
   orders:orders.length,
   sales:orders.reduce((total,o)=>total+merchantOrderSales(o,merchant.id),0),
   commission:sum(e=>isReversibleType(e,'عمولة التاجر')),
   rounding:sum(e=>isReversibleType(e,'تكلفة تقريب مستحق التاجر')),
   settlement:sum(e=>isReversibleType(e,'مستحق فاتورة إلكترونية')||isReversibleType(e,'مستحق التاجر المدفوع')),
   electronicSettlement:sum(e=>e.account==='محفظة التاجر'&&isReversibleType(e,'مستحق فاتورة إلكترونية')),
   cashSettlement:sum(e=>e.account==='تسويات نقدية للتجار'&&isReversibleType(e,'مستحق التاجر المدفوع')),
   wallet:merchant.wallet,
  };
 });
}
export function createOrder(state: State, customerId: string, items: Item[], payment: string): Order {
 if(!state.customers.some(c=>c.id===customerId)) throw new Error('اختر عميلاً');
 if(!items.length || items.some(i=>i.quantity<1 || i.quantity> (state.products.find(p=>p.id===i.productId)?.stock ?? 0))) throw new Error('تحقق من الكميات المتوفرة');
 const id=uid('SD'); return { id, customerId, date:new Date().toISOString(), status:'جديد', driverId:'', payment, items, subs:[...new Set(items.map(i=>i.merchantId))].map(merchantId=>({merchantId,invoice:uid('INV'),status:'جديد'})), discount:0, service:state.settings.service, delivery:state.settings.delivery, paid:false, refunded:false, times:{} };
}
const addMinutes=(iso:string,minutes:number)=>new Date(new Date(iso).getTime()+minutes*60000).toISOString();
export function inferOrderTimes(order:Order):OrderTimes {
 const times:OrderTimes={...order.times}; const stage=statuses.indexOf(order.status);
 const completed=(target:Status)=>stage>=statuses.indexOf(target);
 if(completed('مقبول')||completed('تم التسليم'))times.merchantAcceptedAt??=addMinutes(order.date,2);
 if(order.driverId)times.driverAcceptedAt??=addMinutes(order.date,5);
 if(completed('جاهز للاستلام')||completed('تم التسليم'))times.merchantReadyAt??=addMinutes(order.date,12);
 if(completed('مع المندوب')||completed('تم التسليم'))times.driverPickedUpAt??=addMinutes(order.date,18);
 if(order.status==='تم التسليم')times.deliveredAt??=addMinutes(order.date,30);
 if(order.status==='ملغى')times.cancelledAt??=addMinutes(order.date,10);
 if(order.status==='مرتجع')times.refundedAt??=addMinutes(order.date,35);
 return times;
}
export function orderTimeline(order:Order):OrderTimelineEvent[] {
 const times=inferOrderTimes(order);
 const events:OrderTimelineEvent[]=[
  {key:'createdAt',label:'إنشاء الطلب',at:order.date},
  {key:'merchantAcceptedAt',label:'قبول التاجر للطلب',at:times.merchantAcceptedAt},
  {key:'driverAcceptedAt',label:'استلام المندوب للطلب',at:times.driverAcceptedAt},
  {key:'merchantReadyAt',label:'تحديد المتجر كجاهز للاستلام',at:times.merchantReadyAt},
  {key:'driverPickedUpAt',label:'استلام المندوب من المتجر',at:times.driverPickedUpAt},
  {key:'deliveredAt',label:'تسليم الطلب للزبون',at:times.deliveredAt},
 ];
 if(times.cancelledAt)events.push({key:'cancelledAt',label:'إلغاء الطلب',at:times.cancelledAt});
 if(times.refundedAt)events.push({key:'refundedAt',label:'استرداد الطلب',at:times.refundedAt});
 return events;
}
export function recordOrderMilestone(order:Order,key:keyof OrderTimes,at=new Date().toISOString()) {
 order.times=inferOrderTimes(order);order.times[key]??=at;
}
export function recordOrderStatus(order:Order,status:Status,at=new Date().toISOString()) {
 order.times=inferOrderTimes(order);const stage=statuses.indexOf(status);
 const reached=(target:Status)=>stage>=statuses.indexOf(target);
 if(reached('مقبول'))order.times.merchantAcceptedAt??=at;
 if(reached('جاهز للاستلام'))order.times.merchantReadyAt??=at;
 if(reached('مع المندوب'))order.times.driverPickedUpAt??=at;
 if(status==='تم التسليم')order.times.deliveredAt??=at;
 if(status==='ملغى')order.times.cancelledAt??=at;
 if(status==='مرتجع')order.times.refundedAt??=at;
 order.status=status;
}
export function assignOrderDriver(order:Order,driverId:string,at=new Date().toISOString()) {
 if(order.driverId===driverId)return;
 order.driverId=driverId;order.times=inferOrderTimes(order);
 if(driverId)order.times.driverAcceptedAt=at;
 else {delete order.times.driverAcceptedAt;delete order.times.driverPickedUpAt;}
}
export function processPayment(state: State, id: string): State {
 const next=structuredClone(state); const o=next.orders.find(o=>o.id===id); if(!o) throw new Error('الطلب غير موجود'); if(o.paid) throw new Error('تم تسجيل الدفع مسبقاً'); if(o.status==='ملغى'||o.status==='مرتجع') throw new Error('الطلب غير قابل للدفع');
 const driver=next.drivers.find(d=>d.id===o.driverId); if(!driver) throw new Error('عيّن المندوب أولاً'); const customer=next.customers.find(c=>c.id===o.customerId); if(!customer) throw new Error('العميل غير موجود'); const t=totals(o); const cash=o.payment==='نقدي'; if(!cash&&customer.wallet<t.total) throw new Error('رصيد محفظة العميل غير كافٍ');
 const add=(account:string,entityId:string,type:string,amount:number,before=0,description='')=> next.entries.push({id:uid('TX'),date:new Date().toISOString(),orderId:id,account,entityId,type,amount,before,after:before+amount,description:description||type});
 if(!cash){add('محفظة العميل',customer.id,'دفع الطلب',-t.total,customer.wallet); customer.wallet-=t.total;} else {add('عهدة المندوب',driver.id,'تحصيل من العميل',t.total,driver.cash);driver.cash+=t.total;}
 for(const sub of o.subs){if(sub.status==='ملغى')continue;const gross=o.items.filter(i=>i.available&&i.merchantId===sub.merchantId).reduce((s,i)=>s+i.price*i.quantity,0); const sales=gross-(t.products ? t.discount*gross/t.products:0); const merchant=next.merchants.find(m=>m.id===sub.merchantId);if(!merchant)continue;const s=settlement(sales,merchant.commission,next.settings.rounding);
 add('إيراد سدن',merchant.id,'عمولة التاجر',s.commission); add('فروقات التقريب',merchant.id,'تكلفة تقريب مستحق التاجر',s.rounding);
 if(cash){add('عهدة المندوب',driver.id,'تسديد فاتورة التاجر',-s.payable,driver.cash);driver.cash-=s.payable;add('تسويات نقدية للتجار',merchant.id,'مستحق التاجر المدفوع',s.payable);}else{add('محفظة التاجر',merchant.id,'مستحق فاتورة إلكترونية',s.payable,merchant.wallet);merchant.wallet+=s.payable;}
 }
 add('إيراد سدن','sadan','رسوم الخدمة',o.service); if(cash){add('عهدة المندوب',driver.id,'أجر توصيل محتفظ به',-o.delivery,driver.cash);driver.cash-=o.delivery;add('أرباح توصيل نقدية',driver.id,'أجر التوصيل',o.delivery);}else{add('محفظة المندوب',driver.id,'أجر التوصيل',o.delivery,driver.wallet);driver.wallet+=o.delivery;}
 for(const item of o.items){if(item.available&&o.subs.find(s=>s.merchantId===item.merchantId)?.status!=='ملغى'){const p=next.products.find(p=>p.id===item.productId);if(p){if(p.stock<item.quantity)throw new Error('المخزون غير كافٍ');p.stock-=item.quantity;}}}o.paid=true;return next;
}
export function refundOrder(state:State,id:string):State {const next=structuredClone(state);const o=next.orders.find(o=>o.id===id);if(!o||!o.paid||o.refunded)throw new Error('لا يوجد دفع قابل للاسترداد');const original=next.entries.filter(e=>e.orderId===id);for(const e of original){const entity=e.account==='محفظة العميل'?next.customers.find(c=>c.id===e.entityId):e.account==='محفظة التاجر'?next.merchants.find(c=>c.id===e.entityId):e.account==='محفظة المندوب'||e.account==='عهدة المندوب'?next.drivers.find(c=>c.id===e.entityId):undefined;const before=entity?(e.account==='عهدة المندوب'?entity.cash:entity.wallet):0;if(entity){if(e.account==='عهدة المندوب')entity.cash-=e.amount;else entity.wallet-=e.amount;}next.entries.push({...e,id:uid('RF'),date:new Date().toISOString(),type:'استرداد · '+e.type,amount:-e.amount,before,after:before-e.amount});}for(const i of o.items){const p=next.products.find(p=>p.id===i.productId);if(p&&i.available&&o.subs.find(s=>s.merchantId===i.merchantId)?.status!=='ملغى')p.stock+=i.quantity;}o.refunded=true;recordOrderStatus(o,'مرتجع');return next;}
export function setLocation(state:State,kind:'merchants'|'drivers'|'customers',id:string,lat:number,lng:number):State{
 if(!Number.isFinite(lat)||lat<-90||lat>90)throw new Error('خط العرض غير صالح');
 if(!Number.isFinite(lng)||lng<-180||lng>180)throw new Error('خط الطول غير صالح');
 const next=structuredClone(state);const entity=next[kind].find(e=>e.id===id);if(!entity)throw new Error('السجل غير موجود على الخريطة');
 entity.lat=lat;entity.lng=lng;return next;
}
const merchantNames=['ماركت البركة','سوبر ماركت الرافدين','قصابة الخير','خضروات الريف','فواكه الجنة','مكتبة الأفق','موبايلات النور','ماركت السلام','مكتبة القلم','أسواق الرمادي'];
export type MapPeriod = 'all' | 'today' | '7' | '30';
export const hasMapLocation = (entity: {lat:number;lng:number}) => Number.isFinite(entity.lat) && Number.isFinite(entity.lng) && Math.abs(entity.lat)<=90 && Math.abs(entity.lng)<=180 && !(entity.lat===0 && entity.lng===0);
export function mapAnalytics(state: Pick<State,'customers'|'orders'>, period: MapPeriod = 'all', now = new Date()) {
 const start=new Date(now);start.setHours(0,0,0,0);
 if(period==='7'||period==='30')start.setDate(start.getDate()-Number(period)+1);
 const orders=state.orders.filter(o=>period==='all'||(new Date(o.date)>=start&&new Date(o.date)<=now));
 const counts=new Map<string,number>();for(const order of orders)counts.set(order.customerId,(counts.get(order.customerId)??0)+1);
 const areas=new Map<string,{name:string;customers:number;orders:number}>();
 const cells=new Map<string,{id:string;lat:number;lng:number;customers:number;orders:number;areas:Set<string>}>();
 const customers=state.customers.map(customer=>{
  const area=customer.category.trim()||'منطقة غير محددة';const orderCount=counts.get(customer.id)??0;
  const row=areas.get(area)??{name:area,customers:0,orders:0};row.customers++;row.orders+=orderCount;areas.set(area,row);
  return {...customer,area,orderCount};
 });
 for(const customer of customers.filter(hasMapLocation)){
  const y=Math.floor(customer.lat/.01),x=Math.floor(customer.lng/.012),id=`${y}:${x}`;
  const cell=cells.get(id)??{id,lat:(y+.5)*.01,lng:(x+.5)*.012,customers:0,orders:0,areas:new Set<string>()};
  cell.customers++;cell.orders+=customer.orderCount;cell.areas.add(customer.area);cells.set(id,cell);
 }
 const located=customers.filter(hasMapLocation);
 return {customers,orders,areas:[...areas.values()],cells:[...cells.values()].map(c=>({...c,areas:[...c.areas]})),locatedCustomers:located.length,locatedOrders:located.reduce((sum,c)=>sum+c.orderCount,0),unlocatedCustomers:customers.length-located.length,unlocatedOrders:orders.length-located.reduce((sum,c)=>sum+c.orderCount,0)};
}
const firstNames=['أحمد','محمد','علي','عمر','حسن','مصطفى','عبدالله','سيف','يوسف','حيدر'];
export function seed():State {
 const entity=(id:string,name:string,index:number,category:string,wallet:number):Entity=>({id,name,phone:`0770${String(1230000+index).padStart(7,'0')}`,category,active:true,wallet,cash:0,commission:category==='مكتبة'?10:category==='موبايلات'?6:4,lat:33.425+Math.sin(index)*.018,lng:43.298+Math.cos(index)*.025});
 const merchants=merchantNames.map((n,i)=>entity(`M-${i+1}`,n,i,['بقالة','بقالة','قصابة','خضروات','فواكه','مكتبة','موبايلات','بقالة','مكتبة','بقالة'][i]??'بقالة',0));
 const drivers=Array.from({length:20},(_,i)=>entity(`D-${i+1}`,`${firstNames[i%10]} ${['الجبوري','الدليمي','العاني','الراوي'][i%4]}`,i,'متاح',0));
 const customers=Array.from({length:100},(_,i)=>entity(`C-${i+1}`,`${firstNames[i%10]} ${['أحمد','سالم','خالد','محمود','حسين'][Math.floor(i/10)%5]}`,i,'حي التأميم',250000));
 const products=Array.from({length:500},(_,i)=>{const m=merchants[i%10];return{id:`P-${i+1}`,name:`${['رز عنبر عراقي','زيت دوار الشمس','لحم غنم طازج','طماطم محلية','تفاح أحمر','دفتر 100 ورقة','شاحن سريع','حليب كامل الدسم','قلم حبر','سكر أبيض'][i%10]}${i>=10?' · '+(Math.floor(i/10)+1):''}`,merchantId:m?.id??'M-1',price:[7500,3500,18000,1500,3500,2500,12000,2000,1000,2000][i%10]??2000,stock:20+(i*13)%180,category:m?.category??'بقالة',sku:`SD${100000+i}`};});
 let state:State={merchants,drivers,customers,products,orders:[],entries:[],settings:{service:500,delivery:1500,rounding:250,radius:4,otherFee:0},records:{}};
 for(let i=0;i<50;i++){const items=[products[i%500],products[(i+3)%500],products[(i+6)%500]].filter((p):p is Product=>Boolean(p)).map(p=>({productId:p.id,merchantId:p.merchantId,name:p.name,price:p.price,quantity:1+(i%3),available:true}));const o=createOrder(state,customers[i]?.id??'C-1',items,i%3===0?'محفظة سدن':'نقدي');o.id=`SD-${10480+i}`;const d=new Date();d.setDate(d.getDate()-Math.floor(i/5));d.setHours(8+i%12,i%60);o.date=d.toISOString();o.driverId=drivers[i%20]?.id??'D-1';o.status=i<12?statuses[i%5]??'جديد':i===12?'ملغى':'تم التسليم';o.subs.forEach(s=>s.status=o.status);o.times=inferOrderTimes(o);state.orders.push(o);if(o.status==='تم التسليم'){state=processPayment(state,o.id);state.entries.filter(e=>e.orderId===o.id).forEach(e=>e.date=o.date);}}
 const rows=(names:string[],category:string,status:string,amount:number)=>names.map((name,i)=>({id:`R-${i+1}`,name,category,amount:amount*(i+1),status,date:new Date().toISOString(),note:'الرمادي · بيانات تجريبية'}));
 state.records={expenses:rows(['إيجار المكتب','رواتب فريق العمليات','إعلانات شهر ديسمبر','صيانة الدراجات'],'تشغيل','معتمد',125000),charity:rows(['سلة عائلة أم أحمد','سلة عائلة أبو عمر','تبرع فاعل خير'],'سلة غذائية','قيد التوزيع',25000),marketing:rows(['أهلاً بسدن · SADAN10','توصيل مجاني · FREE','أصدقاء سدن · FRIEND'],'عرض ترويجي','نشط',10000),support:rows(['تأخر توصيل الطلب SD-10520','استفسار عن رصيد المحفظة','طلب تحديث عنوان العميل'],'دعم العملاء','مفتوح',0),employees:rows(['عبدالله سالم','محمد الدليمي','أحمد الراوي'],'فريق الإدارة','نشط',0)};return state;
}
