import { useEffect, useRef } from 'react';
import { hasMapLocation, mapAnalytics, type MapPeriod } from './engine';
import { useSadan } from './store';

type Props = { pickId?: string | null; onPick?: (lat: number, lng: number) => void; mode?: 'operations'|'customers'|'orders'; period?: MapPeriod; area?: string };

export default function MapView({ pickId = null, onPick, mode = 'operations', period = 'all', area = '' }: Props = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const { state } = useSadan();

  useEffect(() => {
    if (!ref.current) return;
    let alive = true;
    let cleanup = () => {};
    import('leaflet').then(L => {
      if (!alive || !ref.current) return;
      const map = L.map(ref.current,{zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView([33.425, 43.298], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
      const green = getComputedStyle(document.documentElement).getPropertyValue('--success');
      const orange = getComputedStyle(document.documentElement).getPropertyValue('--primary');
      const blue = getComputedStyle(document.documentElement).getPropertyValue('--info');
      const label = (text:string) => { const element=document.createElement('div');element.dir='rtl';element.textContent=text;return element; };
      const analytics=mapAnalytics(state,period);
      const customers=analytics.customers.filter(c=>hasMapLocation(c)&&(!area||c.area===area));
      const points:[number,number][]=[];
      if(mode==='operations'){
        L.circle([33.425, 43.298], { radius: state.settings.radius * 1000, color: green, fillOpacity: .04, weight: 1.5 }).addTo(map);
        state.merchants.filter(hasMapLocation).forEach(m => L.circleMarker([m.lat, m.lng], { radius: 7, color: green, fillOpacity: .9 }).addTo(map).bindTooltip(label(m.name)));
        state.drivers.filter(d => d.active&&hasMapLocation(d)).forEach(d => L.circleMarker([d.lat, d.lng], { radius: 5, color: orange, fillOpacity: .8 }).addTo(map).bindTooltip(label(`المندوب: ${d.name}`)));
      }else if(mode==='customers'){
        customers.forEach(c=>{
          points.push([c.lat,c.lng]);
          L.circleMarker([c.lat,c.lng],{radius:6,color:blue,fillColor:blue,fillOpacity:.75,weight:1.5}).addTo(map).bindTooltip(label(`${c.name} · ${c.area} · ${c.orderCount} طلب`)).bindPopup(label(`${c.name} · ${c.area} · ${c.orderCount} طلب`));
        });
      }else{
        const filtered=mapAnalytics({customers:customers,orders:analytics.orders});
        const cells=filtered.cells.filter(c=>c.orders>0);const max=Math.max(1,...cells.map(c=>c.orders));
        cells.forEach(c=>{
          points.push([c.lat,c.lng]);
          const text=label(`${c.areas.join('، ')} · ${c.orders} طلب · ${c.customers} زبون`);
          L.circleMarker([c.lat,c.lng],{radius:14+26*Math.sqrt(c.orders/max),color:orange,fillColor:orange,fillOpacity:.2+.5*c.orders/max,weight:2}).addTo(map).bindTooltip(text).bindPopup(label(text.textContent??''));
          L.marker([c.lat,c.lng],{interactive:false,icon:L.divIcon({className:'map-density-number',html:String(c.orders),iconSize:[32,24],iconAnchor:[16,12]})}).addTo(map);
        });
      }
      if(points.length)map.fitBounds(L.latLngBounds(points),{padding:[45,45],maxZoom:14,animate:false});
      if(pickId){
        const merchant=state.merchants.find(m=>m.id===pickId);
        if(merchant&&hasMapLocation(merchant)){map.setView([merchant.lat,merchant.lng],14);L.circleMarker([merchant.lat,merchant.lng],{radius:10,color:orange,weight:3}).addTo(map);}
        map.on('click',e=>pickRef.current?.(e.latlng.lat,e.latlng.lng));map.getContainer().classList.add('map-picking');
      }
      cleanup = () => { map.remove(); };
    });
    return () => { alive = false; cleanup(); };
  }, [state.merchants, state.drivers, state.customers, state.orders, state.settings.radius, pickId, mode, period, area]);

  return <div className="map-box" ref={ref} aria-label={mode==='customers'?'خريطة مواقع الزبائن':mode==='orders'?'خريطة كثافة الطلبات':'خريطة التجار والمندوبين في الرمادي'}/>;
}
