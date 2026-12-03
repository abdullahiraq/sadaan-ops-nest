import { LayoutDashboard, ShoppingBag, Store, Bike, Landmark, Wallet, CreditCard, Package, Users, MapPin, ChartNoAxesCombined, Receipt, HeartHandshake, Megaphone, Headphones, UserRoundCog, Settings, FlaskConical, ScrollText } from 'lucide-react';
export const nav = [
{path:'/',title:'لوحة القيادة',icon:LayoutDashboard,group:'الرئيسية'},
{path:'/orders',title:'إدارة الطلبات',icon:ShoppingBag,group:'العمليات'},
{path:'/merchants',title:'إدارة التجار',icon:Store,group:'العمليات'},
{path:'/drivers',title:'إدارة المندوبين',icon:Bike,group:'العمليات'},
{path:'/products',title:'المنتجات والمخزون',icon:Package,group:'العمليات'},
{path:'/customers',title:'إدارة العملاء',icon:Users,group:'العمليات'},
{path:'/map',title:'الخريطة والمناطق',icon:MapPin,group:'العمليات'},
{path:'/finance',title:'الإدارة المالية',icon:Landmark,group:'المالية'},
{path:'/wallets',title:'المحافظ الإلكترونية',icon:Wallet,group:'المالية'},
{path:'/payments',title:'المدفوعات والتسويات',icon:CreditCard,group:'المالية'},
{path:'/expenses',title:'المصروفات التشغيلية',icon:Receipt,group:'المالية'},
{path:'/reports',title:'التقارير والتحليلات',icon:ChartNoAxesCombined,group:'الإدارة'},
{path:'/charity',title:'سلة الفقراء',icon:HeartHandshake,group:'الإدارة'},
{path:'/marketing',title:'التسويق والعروض',icon:Megaphone,group:'الإدارة'},
{path:'/support',title:'الإشعارات والدعم',icon:Headphones,group:'الإدارة'},
{path:'/employees',title:'الموظفون والصلاحيات',icon:UserRoundCog,group:'النظام'},
{path:'/audit',title:'سجل النشاط',icon:ScrollText,group:'النظام'},
{path:'/settings',title:'إعدادات النظام',icon:Settings,group:'النظام'},
{path:'/simulation',title:'وضع المحاكاة',icon:FlaskConical,group:'النظام'},
] as const;
export type PageKey='dashboard'|'orders'|'merchants'|'drivers'|'products'|'customers'|'map'|'finance'|'wallets'|'payments'|'expenses'|'reports'|'charity'|'marketing'|'support'|'employees'|'audit'|'settings'|'simulation';
export function metadata(title:string){return {meta:[{title:`${title} | سدن SADAN`},{name:'description',content:`${title} — مركز سدن لإدارة التسوق والتوصيل والعمليات المالية في الرمادي.`},{property:'og:title',content:`${title} | سدن SADAN`},{property:'og:description',content:'مركز الإدارة والتشغيل والتحكم المالي لمنصة سدن.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}
