const clean = (text) => text.trim().toLowerCase()

// "wrn" fits "wren": all letters are there in the right order
const hasLettersInOrder = (name, query) => {
   let found = 0
   for (const letter of name) if (letter === query[found]) found++
   return found === query.length
}

export function exactProject(projects, text) {
   return projects.find(p => clean(p.name) === clean(text))
}

/** Projects fitting the typed text, real matches first, then near misses (from 3 letters on). */
export function matchProjects(projects, text) {
   const query = clean(text)
   if (!query) return projects
   const matches = projects.filter(p => clean(p.name).includes(query))
   if (query.length < 3) return matches
   const nearMisses = projects.filter(p => !matches.includes(p) && hasLettersInOrder(clean(p.name), query))
   return [...matches, ...nearMisses]
}
