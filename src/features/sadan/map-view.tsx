import { useEffect, useRef } from 'react';
import type { Map as LeafletMap, Marker, LeafletMouseEvent } from 'leaflet';
import { useSadan } from './store';

type LeafletLib = { marker: (latlng: [number, number]) => Marker };
type Props = { pickId?: string | null; onPick?: (lat: number, lng: number) => void };

export default function MapView({ pickId = null, onPick }: Props = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const libRef = useRef<LeafletLib | null>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const { state } = useSadan();

  useEffect(() => {
    if (!ref.current) return;
    let alive = true;
    let cleanup = () => {};
    import('leaflet').then(L => {
      if (!alive || !ref.current) return;
      libRef.current = L;
      const map = L.map(ref.current).setView([33.425, 43.298], 13);
      mapRef.current = map;
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
      const green = getComputedStyle(document.documentElement).getPropertyValue('--success');
      const orange = getComputedStyle(document.documentElement).getPropertyValue('--primary');
      L.circle([33.425, 43.298], { radius: state.settings.radius * 1000, color: green, fillOpacity: .04, weight: 1.5 }).addTo(map);
      state.merchants.forEach(m => L.circleMarker([m.lat, m.lng], { radius: 7, color: green, fillOpacity: .9 }).addTo(map).bindTooltip(m.name));
      state.drivers.filter(d => d.active).forEach(d => L.circleMarker([d.lat, d.lng], { radius: 5, color: orange, fillOpacity: .8 }).addTo(map).bindTooltip(`المندوب: ${d.name}`));
      cleanup = () => { mapRef.current = null; libRef.current = null; map.remove(); };
    });
    return () => { alive = false; cleanup(); };
  }, [state.merchants, state.drivers, state.settings.radius]);

  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!map || !pickId) return;
    const merchant = state.merchants.find(m => m.id === pickId);
    const marker = merchant && lib ? lib.marker([merchant.lat, merchant.lng]).addTo(map) : null;
    const handler = (e: LeafletMouseEvent) => pickRef.current?.(e.latlng.lat, e.latlng.lng);
    map.on('click', handler);
    map.getContainer().classList.add('map-picking');
    return () => { map.off('click', handler); map.getContainer().classList.remove('map-picking'); marker?.remove(); };
  }, [pickId, state.merchants]);

  return <div className="map-box" ref={ref} aria-label="خريطة التجار والمندوبين في الرمادي"/>;
}
