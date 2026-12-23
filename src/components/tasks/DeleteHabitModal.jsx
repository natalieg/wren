import ConfirmModal from '../elements/ConfirmModal'
import { ACTIVE, BACKLOG, NEXTUP, RETIRED } from '../../utils/constants'

// asks before a habit is deleted, because its settings and count go with it
export default function DeleteHabitModal({ task, deleteHabit, retireHabit, moveTaskToList, onClose }) {
   const canRetire = task.list !== RETIRED
   const alternatives = [
      task.list === ACTIVE &&
         { label: 'Park for tomorrow', onClick: () => { onClose(); moveTaskToList(task.id, BACKLOG, { bucket: NEXTUP }) } },
      canRetire &&
         { label: 'Retire instead', onClick: () => { onClose(); retireHabit(task.recurring.id) } },
   ].filter(Boolean)

   return (
      <ConfirmModal
         title='delete a habit?'
         message={`"${task.label}" is a habit. This will delete all its statistics (${task.recurring?.count ?? 0} completions) and its settings, there's no way back.${canRetire ? ' Retiring it stops it too, but keeps them.' : ''}`}
         confirmLabel='Delete habit'
         alternatives={alternatives}
         onConfirm={() => { onClose(); deleteHabit(task.recurring.id) }}
         onCancel={onClose} />
   )
}
