import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { seed, uid, type State } from './engine';
import { toast } from 'sonner';
type Store = { state: State; update: (fn:(s:State)=>State, message?:string)=>void; reset:()=>void; ready:boolean };
const Context=createContext<Store|null>(null);
export function SadanProvider({children}:{children:ReactNode}){const [state,setState]=useState<State|null>(null);useEffect(()=>{try{const saved=localStorage.getItem('sadan-demo-v1');setState(saved?JSON.parse(saved) as State:seed());}catch{setState(seed());}},[]);useEffect(()=>{if(state){try{localStorage.setItem('sadan-demo-v1',JSON.stringify(state));}catch{toast.error('تعذر حفظ البيانات محلياً');}}},[state]);
 const update=(fn:(s:State)=>State,message='تم حفظ التغييرات')=>{if(!state)return;try{const next=fn(structuredClone(state));if(message){const audit={id:uid('LOG'),name:message,category:'عبدالله سالم',amount:0,status:'مسجل',date:new Date().toISOString(),note:'بيئة المحاكاة'};next.records['audit']=[audit,...(next.records['audit']??[])];toast.success(message);}setState(next);}catch(e){toast.error(e instanceof Error?e.message:'تعذر تنفيذ العملية');}};
 if(!state)return <div className="loading-screen" dir="rtl"><span className="brand-word">سدن<span>؛</span></span><p>جاري تجهيز مركز التحكم…</p></div>;return <Context.Provider value={{state,update,ready:true,reset:()=>{setState(seed());toast.success('تمت استعادة بيانات المحاكاة الأصلية');}}}>{children}</Context.Provider>;}
export function useSadan(){const ctx=useContext(Context);if(!ctx)throw new Error('Missing SADAN provider');return ctx;}
