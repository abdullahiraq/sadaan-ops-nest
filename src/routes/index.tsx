import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route=createFileRoute('/')({head:()=>metadata('لوحة القيادة الرئيسية'),component:Index});
function Index(){return <SadanPage page="dashboard"/>}
