/** Await one action per instance. Concurrent calls are ignored until it settles. */
export function createPendingAction(setPending: (pending: boolean) => void, setError: (message: string) => void) {
  let pending = false
  return async (action: () => unknown) => {
    if (pending) return
    pending = true
    setPending(true)
    setError("")
    try {
      await action()
    } catch (error) {
      setError(error instanceof Error && error.message ? error.message : "Action failed. Try again.")
    } finally {
      pending = false
      setPending(false)
    }
  }
}
