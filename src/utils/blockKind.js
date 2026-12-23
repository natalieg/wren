// on its own so dayPlan and blocks don't import each other
export const BLOCK = 'block'
export const isBlock = (task) => task?.kind === BLOCK
