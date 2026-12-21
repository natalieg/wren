import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import PropTypes from 'prop-types'

const KEY_NAMES = { ' ': 'Space', ArrowUp: '↑', ArrowDown: '↓' }

// items: { label, onClick, shortcut?: key that triggers it, divider?: line above, danger?: red }
export default function ContextMenu({ x, y, items, onClose }) {
   // the shown keys work while the menu is open
   useEffect(() => {
      const handleKeyDown = (e) => {
         if (e.key === 'Escape') return onClose?.()
         const item = items.find(i => i.shortcut === e.key)
         if (!item) return
         e.preventDefault()
         e.stopPropagation() // or the normal hover shortcut on window runs as well
         item.onClick()
         onClose?.()
      }
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
   }, [items, onClose])

   // opens towards the middle of the window, so it never sticks out
   const position = {
      ...(y > window.innerHeight / 2 ? { bottom: window.innerHeight - y } : { top: y }),
      ...(x > window.innerWidth / 2 ? { right: window.innerWidth - x } : { left: x }),
   }

   return createPortal(
      <div className='fixed inset-0 z-50' onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose?.() }}>
         <div
            className='absolute min-w-40 rounded-sm border-(length:--border-w-thick) border-text-primary bg-surface shadow-window-deep py-1'
            style={position}
            onClick={(e) => e.stopPropagation()}
         >
            {items.map((item) => (
               <button key={item.label}
                  className={`flex w-full items-center justify-between gap-6 px-3 py-1.5 text-left cursor-pointer hover:bg-accent-soft/40
                     ${item.divider ? 'border-t border-border-soft' : ''} ${item.danger ? 'text-failure' : ''}`}
                  onClick={() => { item.onClick(); onClose() }}>
                  {item.label}
                  {item.shortcut &&
                     <kbd className='px-1.5 rounded-sm border border-border-soft text-xs text-text-muted'>
                        {KEY_NAMES[item.shortcut] ?? item.shortcut.toUpperCase()}
                     </kbd>}
               </button>
            ))}
         </div>
      </div>,
      document.body
   )
}

ContextMenu.propTypes = {
   x: PropTypes.number,
   y: PropTypes.number,
   items: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, onClick: PropTypes.func })),
   onClose: PropTypes.func,
}
