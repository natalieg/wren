import React from 'react'
import { NavLink } from 'react-router-dom'

export function SidebarButton({ to, children }) {
   return (
      <NavLink to={to}
         className="button backdrop-blur-sm
            rounded-md px-4 py-1 font-medium transition-colors duration-200">
         {children}
      </NavLink>
   )
}

export function SmallSidebarButton({ to, children }) {
   return (
      <NavLink to={to}
         className="sidebarSlimButton text-smtransition-colors duration-200">
         {children}
      </NavLink>
   )
}

export function SidebarArea({ children }) {
   return (
      <div className="panel backdrop-blur-sm rounded-md flex flex-col gap-1 py-px overflow-hidden">
         {children}
      </div>
   )
}