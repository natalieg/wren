import { useRef } from 'react'
import useWheelStep from '../../hooks/useWheelStep'

/** Plain input that calls onStep(1) or onStep(-1) for the arrow keys and for scrolling while focused. */
export default function StepInput({ onStep, onKeyDown, ...rest }) {
   const ref = useRef(null)
   useWheelStep(ref, onStep)

   const handleKeyDown = (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return onKeyDown?.(e)
      e.preventDefault()
      onStep(e.key === 'ArrowUp' ? 1 : -1)
   }
   return <input {...rest} ref={ref} onKeyDown={handleKeyDown} />
}
