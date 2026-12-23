import { useState, useEffect } from 'react'

// a short-lived message, gone after a few seconds
export default function useMoveNotice(ms = 3500) {
   const [notice, setNotice] = useState(null)
   useEffect(() => {
      if (!notice) return
      const timer = setTimeout(() => setNotice(null), ms)
      return () => clearTimeout(timer)
   }, [notice, ms])
   return [notice, setNotice]
}
