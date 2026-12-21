import { useEffect, useState } from 'react'

// ms the mouse has to rest first, so nothing pops up while just passing over a list
const DELAY = 300
const ROOM_ABOVE = 44
const ROOM_SIDE = 124

const readTip = (element) => {
   if (!element?.isConnected || !element.dataset.tip) return null
   const box = element.getBoundingClientRect()
   const below = box.top < ROOM_ABOVE
   const center = box.left + box.width / 2
   return {
      text: element.dataset.tip,
      shortcut: element.dataset.key,
      below,
      top: below ? box.bottom + 6 : box.top - 6,
      left: Math.min(Math.max(center, ROOM_SIDE), window.innerWidth - ROOM_SIDE),
   }
}

/**
 * Hover info for the whole app, mounted once in App. Any element can use it:
 * data-tip='Mark as done' data-key='C' (data-key is optional, shown as a key)
 */
export default function TooltipLayer() {
   const [tip, setTip] = useState(null)

   useEffect(() => {
      let target = null
      let timer = null
      let visible = false
      const update = () => {
         visible = true
         setTip(readTip(target))
      }
      const hide = () => {
         clearTimeout(timer)
         target = null
         visible = false
         setTip(null)
      }
      const show = (element) => {
         hide()
         target = element
         if (element) timer = setTimeout(update, DELAY)
      }

      const handleOver = (e) => {
         // touch has no hover, and a held button means something is being dragged
         const element = e.pointerType === 'touch' || e.buttons > 0 ? null : e.target.closest?.('[data-tip]') ?? null
         if (element !== target) show(element)
      }
      const handleOut = (e) => !e.relatedTarget && hide() // mouse left the window
      // a click can change the text ("top" -> "bottom") or remove the button, so read it again
      const handleClick = () => setTimeout(() => visible && update())
      const handleFocus = (e) => e.target.matches('[data-tip]:focus-visible') && show(e.target)

      const listeners = [
         ['pointerover', handleOver], ['pointerout', handleOut], ['click', handleClick],
         ['focusin', handleFocus], ['keydown', hide], ['scroll', hide],
      ]
      // capture: some buttons stop their click, and scroll doesn't bubble
      listeners.forEach(([name, handler]) => document.addEventListener(name, handler, true))
      return () => {
         clearTimeout(timer)
         listeners.forEach(([name, handler]) => document.removeEventListener(name, handler, true))
      }
   }, [])

   if (!tip) return null
   return (
      <div role='tooltip' style={{ top: tip.top, left: tip.left }}
         className={`fixed z-60 -translate-x-1/2 ${tip.below ? '' : '-translate-y-full'} w-max max-w-60 px-2.5 py-1
            flex items-center gap-2 rounded-sm bg-text-primary text-surface text-xs shadow-lg pointer-events-none select-none`}>
         {tip.text}
         {tip.shortcut &&
            <kbd className='px-1.5 rounded-sm border border-gold/60 text-gold font-semibold'>{tip.shortcut}</kbd>}
      </div>
   )
}
