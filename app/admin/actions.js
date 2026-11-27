'use server';
import {db,admin} from '../../lib/db';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {sections} from './sections';
export async function login(form){const s=await db();const {error}=await s.auth.signInWithPassword({email:String(form.get('email')),password:String(form.get('password'))});if(error)redirect('/admin/login?error=login');const {data}=await s.rpc('is_recruitment_admin');if(!data){await s.auth.signOut();redirect('/admin/login?error=denied')}redirect('/admin');}
export async function logout(){const s=await db();await s.auth.signOut();redirect('/admin/login');}
export async function save(section,id,form){const s=await admin();const cfg=sections[section];if(!cfg?.fields)throw new Error('Invalid section');const row={};for(const [key,label,type] of cfg.fields){const v=String(form.get(key)??'').trim();row[key]=type==='checkbox'?form.has(key):type==='number'?(v===''?null:Number(v)):type==='array'?v.split(',').map(x=>x.trim()).filter(Boolean):v||null;}if(section==='vacancies'&&row.status==='published')row.published_at=new Date().toISOString();const result=id?await s.from(cfg.table).update(row).eq('id',id):await s.from(cfg.table).insert(row);if(result.error)redirect('/admin/'+section+'?error=save'+(id?'&edit='+encodeURIComponent(id):''));revalidatePath('/');revalidatePath('/jobs');redirect('/admin/'+section+'?saved=1');}
