import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/charity')({ head:()=>metadata('سلة الفقراء'), component:Page });
function Page(){return <SadanPage page="charity"/>}
