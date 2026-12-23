import ConfirmModal from '../elements/ConfirmModal'
import { ACTIVE, BACKLOG, NEXTUP } from '../../utils/constants'

// asks before an open habit is deleted, because its settings and count go with it
export default function DeleteHabitModal({ task, deleteHabit, moveTaskToList, onClose }) {
   return (
      <ConfirmModal
         title='delete a habit?'
         message={`"${task.label}" is a habit. This will delete all its statistics (${task.recurring?.count ?? 0} completions) and its settings, there's no way back.`}
         confirmLabel='Delete habit'
         altLabel={task.list === ACTIVE ? 'Park for tomorrow' : undefined}
         onConfirm={() => { onClose(); deleteHabit(task.recurring.id) }}
         onAlt={() => { onClose(); moveTaskToList(task.id, BACKLOG, { bucket: NEXTUP }) }}
         onCancel={onClose} />
   )
}
