import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {createClient} from '@supabase/supabase-js';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
export async function db(){const jar=await cookies();return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{cookies:{getAll:()=>jar.getAll(),setAll(items){try{items.forEach(({name,value,options})=>jar.set(name,value,options))}catch{}}}})}
export async function admin(){const s=await db();const {data:{user}}=await s.auth.getUser();if(!user)redirect('/admin/login');const {data,error}=await s.rpc('is_recruitment_admin');if(error||!data)redirect('/admin/login?error=denied');return s;}
export async function publicJobs(slug){if(!process.env.SUPABASE_SECRET_KEY)return [];const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});let q=s.from('jobs').select('id,title,slug,country,city,required_languages,description,responsibilities,requirements,benefits,employment_type,workplace_type,show_salary,salary_min,salary_max,salary_currency,salary_period,relocation_available,published_at,closing_date').eq('status','published').or('closing_date.is.null,closing_date.gte.'+new Date().toISOString().slice(0,10));if(slug)q=q.eq('slug',slug);const {data,error}=await q;if(error){console.error('Vacaturequery mislukt',error.code);return [];}return data||[];}
