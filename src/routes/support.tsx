import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/support')({ head:()=>metadata('الإشعارات والدعم'), component:Page });
function Page(){return <SadanPage page="support"/>}
