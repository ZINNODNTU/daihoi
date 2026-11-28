"use client";
import {useEffect,useRef} from "react";
import {usePathname} from "next/navigation";

/** Low-frequency activity sampling, intentionally not a clickstream or session replay. */
export function MonitoringHeartbeat(){
 const path=usePathname();
 const lastInteraction=useRef(0);
 useEffect(()=>{
  lastInteraction.current=Date.now();
  const touched=()=>{lastInteraction.current=Date.now();};
  let stopped=false;
  async function ping(){
   if(stopped)return;
   try{
    const visible=document.visibilityState==="visible";
    await fetch("/api/monitoring/heartbeat",{
     method:"POST",credentials:"same-origin",cache:"no-store",keepalive:true,
     headers:{"Content-Type":"application/json"},
     body:JSON.stringify({
      path,visible,
      active:visible&&Date.now()-lastInteraction.current<120_000
     })
    });
   }catch{/* Telemetry must never interfere with congress workflows. */}
  }
  const onVisibility=()=>{void ping();};
  window.addEventListener("pointerdown",touched,{passive:true});
  window.addEventListener("keydown",touched);
  window.addEventListener("scroll",touched,{passive:true});
  document.addEventListener("visibilitychange",onVisibility);
  void ping();
  const interval=window.setInterval(()=>{
   if(document.visibilityState==="visible")void ping();
  },75_000+Math.floor(Math.random()*10_000));
  return()=>{
   stopped=true;
   window.clearInterval(interval);
   window.removeEventListener("pointerdown",touched);
   window.removeEventListener("keydown",touched);
   window.removeEventListener("scroll",touched);
   document.removeEventListener("visibilitychange",onVisibility);
  };
 },[path]);
 return null;
}
