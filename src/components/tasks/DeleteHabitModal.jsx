import ConfirmModal from '../elements/ConfirmModal'
import { BACKLOG, NEXTUP } from '../../utils/constants'

// asks before an open habit is deleted, because its settings and count go with it
export default function DeleteHabitModal({ task, onDelete, moveTaskToList, onClose }) {
   return (
      <ConfirmModal
         title='delete a habit?'
         message={`"${task.label}" is recurring. Deleting it here ends the recurrence — its settings and its ${task.recurring?.count ?? 0} completions go with it.`}
         confirmLabel='Delete habit'
         altLabel='Park for tomorrow'
         onConfirm={() => { onClose(); onDelete(task.id) }}
         onAlt={() => { onClose(); moveTaskToList(task.id, BACKLOG, { bucket: NEXTUP }) }}
         onCancel={onClose} />
   )
}
