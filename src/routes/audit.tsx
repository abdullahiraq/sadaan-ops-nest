import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/audit')({ head:()=>metadata('سجل النشاط'), component:Page });
function Page(){return <SadanPage page="audit"/>}
