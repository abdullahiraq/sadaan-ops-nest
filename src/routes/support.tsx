import { createFileRoute } from '@tanstack/react-router';
import { SupportCenter } from '@/features/sadan/support-center';
import { metadata } from '@/features/sadan/navigation';
export const Route = createFileRoute('/support')({ validateSearch: (search: Record<string, unknown>) => ({ ticket: typeof search['ticket'] === 'string' ? search['ticket'] : '' }), head:()=>metadata('الإشعارات والدعم'), component:SupportCenter });
