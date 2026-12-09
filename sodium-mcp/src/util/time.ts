import { setTimeout as delay } from "node:timers/promises"

export const sleep = (ms: number) => delay(Math.max(0, ms))

/** Monotonic seconds, like Python's time.monotonic(). */
export const monotonic = () => performance.now() / 1000

/** Serializes tool calls: they share one page, pointer and focus. */
export class Mutex {
  #tail: Promise<unknown> = Promise.resolve()

  run<T>(task: () => Promise<T>): Promise<T> {
    const result = this.#tail.then(task, task)
    this.#tail = result.catch(() => {})
    return result
  }
}

/** Reject with `message` if `promise` has not settled within `ms`. */
export async function withDeadline<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new DeadlineError(message)), Math.max(0, ms))
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

export class DeadlineError extends Error {}
