import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/map')({ head:()=>({meta:metadata('الخريطة ومناطق نشاط الزبائن').meta.map(tag=>('name' in tag&&tag.name==='description')||('property' in tag&&tag.property==='og:description')?{...tag,content:'مواقع زبائن سدن في الرمادي، كثافة الطلبات وترتيب المناطق حسب الزبائن والطلبات.'}:tag)}), component:Page });
function Page(){return <SadanPage page="map"/>}
