"use client";
import {useEffect,useRef} from "react";
import {usePathname} from "next/navigation";
import {
 MONITORING_HEARTBEAT_MIN_MS,MONITORING_HEARTBEAT_BASE_MS,
 MONITORING_HEARTBEAT_JITTER_MS
} from "@/lib/monitoring-freshness";

/** Adaptive heartbeat: fast join/leave, bounded writes, no clickstream or PII. */
export function MonitoringHeartbeat(){
 const path=usePathname();
 const lastInteraction=useRef(0);
 useEffect(()=>{
  lastInteraction.current=Date.now();
  let stopped=false;
  let lastSentAt=0;
  function ping(force=false,overrideVisible?:boolean){
   if(stopped)return;
   const now=Date.now();
   if(!force&&now-lastSentAt<MONITORING_HEARTBEAT_MIN_MS)return;
   lastSentAt=now;
   const visible=overrideVisible??document.visibilityState==="visible";
   void fetch("/api/monitoring/heartbeat",{
    method:"POST",credentials:"same-origin",cache:"no-store",keepalive:true,
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({
     path,visible,active:visible&&now-lastInteraction.current<MONITORING_HEARTBEAT_MIN_MS*2
    })
   }).catch(()=>{/* Telemetry must never interfere with congress workflows. */});
  }
  const touched=()=>{
   lastInteraction.current=Date.now();
   if(document.visibilityState==="visible")ping();
  };
  const onVisibility=()=>ping(true);
  const onPageHide=()=>ping(true,false);
  const onPageShow=()=>ping(true);
  window.addEventListener("pointerdown",touched,{passive:true});
  window.addEventListener("keydown",touched);
  window.addEventListener("scroll",touched,{passive:true});
  document.addEventListener("visibilitychange",onVisibility);
  window.addEventListener("pagehide",onPageHide);
  window.addEventListener("pageshow",onPageShow);
  ping(true);
  const interval=window.setInterval(()=>{
   if(document.visibilityState==="visible")ping();
  },MONITORING_HEARTBEAT_BASE_MS+Math.floor(Math.random()*MONITORING_HEARTBEAT_JITTER_MS));
  return()=>{
   stopped=true;window.clearInterval(interval);
   window.removeEventListener("pointerdown",touched);
   window.removeEventListener("keydown",touched);
   window.removeEventListener("scroll",touched);
   document.removeEventListener("visibilitychange",onVisibility);
   window.removeEventListener("pagehide",onPageHide);
   window.removeEventListener("pageshow",onPageShow);
  };
 },[path]);
 return null;
}
