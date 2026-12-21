import { useEffect, useEffectEvent } from 'react'

// scroll distance for one step: one notch of a mouse wheel passes it, a trackpad has to travel
const WHEEL_STEP = 40

/** Calls onStep(1) or onStep(-1) when scrolling over the field, only while it is focused. */
export default function useWheelStep(ref, onStep) {
   const step = useEffectEvent(onStep)

   // added by hand: React's onWheel is passive and can't stop the page from scrolling
   useEffect(() => {
      const input = ref.current
      let travelled = 0
      const onWheel = (e) => {
         if (document.activeElement !== input) return
         e.preventDefault()
         travelled += e.deltaY
         if (Math.abs(travelled) < WHEEL_STEP) return
         const direction = travelled < 0 ? 1 : -1
         travelled = 0
         step(direction)
      }
      input.addEventListener('wheel', onWheel, { passive: false })
      return () => input.removeEventListener('wheel', onWheel)
   }, [ref])
}
