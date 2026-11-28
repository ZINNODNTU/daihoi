import {redirect} from "next/navigation";
import {getSystemLogAccess} from "@/lib/system-log-access";
import {resolveAdminSidebarCongress} from "@/lib/admin-sidebar-context";
import {AppShell} from "@/components/app-shell";
import {MonitoringCenter} from "@/components/monitoring-center";

export const dynamic="force-dynamic";
export default async function MonitoringPage({searchParams}:{
 searchParams:Promise<{congressId?:string}>
}){
 const access=await getSystemLogAccess();
 if(!access.user)redirect("/login");
 if(!access.allowed)redirect("/dashboard");
 const {congressId}=await searchParams;
 const selected=access.superAdmin?congressId:access.congressIds[0];
 const sidebar=await resolveAdminSidebarCongress(access.supabase,selected);
 const {data:profile}=await access.supabase.from("profiles")
  .select("full_name").eq("id",access.user.id).maybeSingle();
 return <AppShell name={profile?.full_name||access.user.email||""}
  accessRole={access.superAdmin?"super_admin":"admin"} canViewSystemLogs={access.superAdmin}
  congressId={sidebar?.id} congressName={sidebar?.name} congressKind={sidebar?.kind}>
  <MonitoringCenter/>
 </AppShell>;
}
