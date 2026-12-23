import { useRef } from "react"
import { useEmojiChecklist, useConvertBrackets, useContinueChecklist } from "../../hooks/useEmojiChecklist"

// onTakeLine(text, cursor): gets Enter first, returns { cursor } when it took the line out of the text
export default function Textarea({ id, placeholder = '...', value, onChange, onKeyDown, onBlur, onTakeLine, width = 'w-full', padding = 'px-2 py-2', backgroundColor = 'bg-surface', rows = 2, className = '' }) {
   const textRef = useRef(null)
   const handleTextClick = useEmojiChecklist(textRef, value, onChange)
   const handleChange = useConvertBrackets(textRef, onChange)
   const handleChecklistEnter = useContinueChecklist(textRef, value, onChange)

   const handleKeyDown = (e) => {
      const taken = e.key === 'Enter' && !e.shiftKey && onTakeLine?.(value, textRef.current.selectionStart)
      if (taken) {
         e.preventDefault()
         requestAnimationFrame(() => textRef.current?.setSelectionRange(taken.cursor, taken.cursor))
         return
      }
      if (handleChecklistEnter(e)) return
      onKeyDown?.(e)
   }

   return (
      <textarea
         id={id}
         ref={textRef}
         placeholder={placeholder}
         value={value}
         onChange={handleChange}
         onClick={handleTextClick}
         onKeyDown={handleKeyDown}
         onBlur={onBlur}
         rows={rows}
         className={`input resize-none cursor-pointer ${width} ${padding} ${backgroundColor} ${className}`}
         style={{ fieldSizing: 'content' }}
      />
   )
}
