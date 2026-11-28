import {createClient} from '@supabase/supabase-js';
import {hashToken} from '../../../../lib/talent-pool';
export const runtime='nodejs';
export async function POST(req){
 if(req.headers.get('origin')!==new URL(req.url).origin)return Response.json({ok:false},{status:403});
 let token;try{({token}=await req.json())}catch{return Response.json({ok:false},{status:400})}
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return Response.json({ok:false},{status:400});
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false}});
 const {data,error}=await s.rpc('confirm_talent_pool',{p_hash:hashToken(token)});
 return Response.json({ok:!error&&data===true},{status:error?503:data===true?200:400});
}
