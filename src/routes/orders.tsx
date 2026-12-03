import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/orders')({ head:()=>metadata('إدارة الطلبات'), component:Page });
function Page(){return <SadanPage page="orders"/>}
