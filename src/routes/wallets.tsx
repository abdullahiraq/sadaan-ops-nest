import { createFileRoute } from '@tanstack/react-router';
import { SadanPage } from '@/features/sadan/page';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/wallets')({ head:()=>metadata('المحافظ الإلكترونية'), component:Page });
function Page(){return <SadanPage page="wallets"/>}
