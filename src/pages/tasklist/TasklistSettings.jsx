import useSettingsContext from '../../hooks/useSettingsContext'
import { Choice, PageSetting, PageSettings } from '../../components/elements/PageSettings'

const PLAY_OPTIONS = [
   { value: true, label: 'open subtask' },
   { value: false, label: 'task in general' },
]
const SWITCH_OPTIONS = [
   { value: true, label: 'on' },
   { value: false, label: 'off' },
]

// settings that only concern the task list, right on its page
export default function TasklistSettings() {
   const { settings, updateSetting } = useSettingsContext()
   return (
      <PageSettings>
         <PageSetting label='Play starts' info='The subtask you worked on last, or the first open one. Without subtasks it is always the task.'>
            <Choice options={PLAY_OPTIONS} value={settings.playStartsSubtask} onChange={v => updateSetting('playStartsSubtask', v)} />
         </PageSetting>
         <PageSetting label='Sync subtask times' info='Planned time = sum of the subtasks. You can still change it for a single task.'>
            <Choice options={SWITCH_OPTIONS} value={settings.syncSubtaskTime} onChange={v => updateSetting('syncSubtaskTime', v)} />
         </PageSetting>
         <PageSetting label='Warn about open subtasks' info='Asks before you finish a task with open subtasks. Off only shows a short hint afterwards.'>
            <Choice options={SWITCH_OPTIONS} value={settings.warnOpenSubtasks} onChange={v => updateSetting('warnOpenSubtasks', v)} />
         </PageSetting>
      </PageSettings>
   )
}
