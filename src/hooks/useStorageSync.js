import { useEffect, useRef } from 'react'

/** Saves value under key and takes over what another tab writes there.
 * What came from another tab isn't saved again: that echo could overwrite newer typing over there.
 * parse must be stable (module-level), it's an effect dependency. */
function useStorageSync(key, value, setState, parse = JSON.parse) {
   const received = useRef(null)

   useEffect(() => {
      if (received.current !== value) localStorage.setItem(key, JSON.stringify(value))
   }, [key, value])

   useEffect(() => {
      const onStorage = (e) => {
         if (e.storageArea !== localStorage || e.key !== key || e.newValue === null) return
         try {
            received.current = parse(e.newValue)
            setState(received.current)
         } catch (err) {
            console.error(`Failed to sync ${key} from another tab:`, err)
         }
      }
      window.addEventListener('storage', onStorage)
      return () => window.removeEventListener('storage', onStorage)
   }, [key, setState, parse])
}

export default useStorageSync
