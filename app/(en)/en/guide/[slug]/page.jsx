import CareerDetail from "../../../../components/career-detail";
import {articles} from "../../../../components/career-articles";
import {notFound} from "next/navigation";
export function generateStaticParams(){return articles.map(a=>({slug:a.slug}))}
export async function generateMetadata({params}){const {slug}=await params;const a=articles.find(x=>x.slug===slug);if(!a)return {};return {title:a.en.title+" | DeHaan Recruitment",description:a.en.intro,alternates:{canonical:"/en/guide/"+slug,languages:{nl:"/guide/"+slug,en:"/en/guide/"+slug}}}}
export default async function Page({params}){const {slug}=await params;const a=articles.find(x=>x.slug===slug);if(!a)notFound();return <CareerDetail article={a} en={true}/>;}
