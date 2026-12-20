import { useState } from 'react'
import { Divider } from './elements/Divider'

export default function CollapsableDiv({ label, children, collapseAction, defaultOpen = false, renderHeader }) {
   const [collapsed, setCollapsed] = useState(!defaultOpen)

   const handleClick = () => {
      setCollapsed(!collapsed)
      if (collapseAction && collapsed) {
         collapseAction()
      }
   }

   return (
      <div className={`flex flex-col select-none ${renderHeader ? '' : 'gap-2 mt-4'}`}>
         <div className='cursor-pointer' onClick={handleClick}>
            {renderHeader
               ? renderHeader(!collapsed)
               : <Divider label={label} glyph={collapsed ? '✧' : '✦'} />}
         </div>
         <div
            className='grid transition-[grid-template-rows] duration-(--dur-base) ease-out'
            style={{ gridTemplateRows: collapsed ? '0fr' : '1fr', overflow: collapsed ? 'hidden' : 'visible' }}
         >
            <div className='min-h-0'>
               {children}
               {!renderHeader && <Divider />}
            </div>
         </div>
      </div>
   )
}
