import { estimateColumns } from '../../../components/tasks/taskLayout'

// same columns as a TaskItem row (task | estimate), so block parts line up with the tasks inside
export const blockLane = `grid ${estimateColumns} gap-2 px-2`
