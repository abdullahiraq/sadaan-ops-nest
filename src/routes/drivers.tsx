import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/drivers')({ head:()=>metadata('إدارة المندوبين'), component:Page });
function Page(){return <SadanPage page="drivers"/>}
