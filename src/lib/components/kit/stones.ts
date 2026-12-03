export type StoneState = 'done' | 'next' | 'todo'

/** One state per step: done, the first undone one is "next", the rest "todo". */
export function stoneStates(done: boolean[]): StoneState[] {
  const nextIndex = done.indexOf(false)
  return done.map((isDone, index) => (isDone ? 'done' : index === nextIndex ? 'next' : 'todo'))
}
