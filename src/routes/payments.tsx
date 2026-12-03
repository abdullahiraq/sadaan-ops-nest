import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/payments')({ head:()=>metadata('المدفوعات والتسويات'), component:Page });
function Page(){return <SadanPage page="payments"/>}
