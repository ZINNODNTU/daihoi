"use client";

import {useEffect,useRef,type PointerEvent} from "react";

type Sweep={pointerId:number;add:boolean;visited:Set<string>;lastX:number;lastY:number};

/**
 * Pointer-captured brush selection shared by the grid and the freeform hall.
 * Never touches the map geometry. Only assigned seats are paintable.
 * Touch gestures are enabled by touch-action:none on the active map surface.
 */
export function useSeatBulkSweep(
  enabled:boolean,
  assignedSeatIds:ReadonlySet<string>,
  selectedSeatIds:ReadonlySet<string>,
  onPaint:(seatId:string,selected:boolean)=>void
){
  const sweep=useRef<Sweep|null>(null);
  useEffect(()=>{if(!enabled)sweep.current=null;},[enabled]);

  function findSeat(target:EventTarget|null):string|null{
    if(!(target instanceof Element))return null;
    return target.closest<HTMLElement>("[data-bulk-seat-id]")?.dataset.bulkSeatId||null;
  }
  function paint(id:string|null,gesture:Sweep){
    if(!id||!assignedSeatIds.has(id)||gesture.visited.has(id))return;
    gesture.visited.add(id);
    onPaint(id,gesture.add);
  }
  function onPointerDown(event:PointerEvent<HTMLDivElement>){
    if(!enabled||!event.isPrimary||event.button!==0)return;
    const firstId=findSeat(event.target);
    const gesture:Sweep={
      pointerId:event.pointerId,add:firstId?!selectedSeatIds.has(firstId):true,
      visited:new Set(),lastX:event.clientX,lastY:event.clientY
    };
    sweep.current=gesture;
    paint(firstId,gesture);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event:PointerEvent<HTMLDivElement>){
    const gesture=sweep.current;
    if(!enabled||!gesture||gesture.pointerId!==event.pointerId)return;
    // Sample every 10px so a quick swipe cannot skip a small chair between frames.
    const dx=event.clientX-gesture.lastX,dy=event.clientY-gesture.lastY;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
    const surface=event.currentTarget;
    for(let i=1;i<=steps;i++){
      const element=document.elementFromPoint(gesture.lastX+dx*i/steps,gesture.lastY+dy*i/steps);
      if(element&&surface.contains(element))paint(findSeat(element),gesture);
    }
    gesture.lastX=event.clientX;
    gesture.lastY=event.clientY;
  }
  function end(event:PointerEvent<HTMLDivElement>){
    if(sweep.current?.pointerId!==event.pointerId)return;
    sweep.current=null;
    if(event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }
  return {onPointerDown,onPointerMove,onPointerUp:end,onPointerCancel:end};
}
