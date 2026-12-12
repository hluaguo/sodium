import { useState } from "react"
import { Updates } from "../updates"

export function Example() {
  const [updated, setUpdated] = useState(false)
  const [log, setLog] = useState<string[]>([])
  return (
    <>
      <Updates updated={updated} update={() => setUpdated(true)} report={(msg) => setLog((items) => [...items, msg])} />
      <output>{log.join("|")}</output>
    </>
  )
}
