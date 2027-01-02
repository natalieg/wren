import useProjectsContext from '../../hooks/useProjectsContext'
import { withoutBlocksOnly } from '../../utils/blocks'

// The Backlog page without blocks-only projects. hiddenProjects: those that have something in the backlog
export default function useHiddenProjects(taskList, backlogTasks) {
   const { projects } = useProjectsContext()
   const blocksOnly = projects.filter(p => p.blocksOnly)
   const ids = new Set(blocksOnly.map(p => p.id))
   return {
      shownTasks: withoutBlocksOnly(taskList, ids),
      backlogTasks: withoutBlocksOnly(backlogTasks, ids),
      hiddenProjects: blocksOnly.filter(p => backlogTasks.some(t => t.project === p.id)),
   }
}
