import {redirect} from "next/navigation";

export const dynamic="force-dynamic";
// Giữ đường dẫn cũ để bookmark của BTC tiếp tục hoạt động.
// QR theo phiên chuyển về mục Mã QR phiên tại bàn BTC, không chiếu lên màn hình hội trường.
export default async function FormerQrPage({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<{sessionId?:string}>;
}){
 const {id}=await params;
 const {sessionId}=await searchParams;
 redirect("/congresses/"+encodeURIComponent(id)+"/attendance/desk?tab=session-qr"+
  (sessionId?"&sessionId="+encodeURIComponent(sessionId):""));
}
