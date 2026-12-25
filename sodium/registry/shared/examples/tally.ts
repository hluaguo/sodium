import { createTally, tallySounds } from "@/lib/sodium-tally"

export function attachDonations(total: HTMLElement, give: HTMLButtonElement, undo: HTMLButtonElement) {
  let raised = 1284
  total.dataset.motion = "tally"
  const show = createTally(total, raised, (n) => "$" + n.toLocaleString("en-US"))
  const change = (amount: number) => {
    raised += amount
    tallySounds[amount > 0 ? "up" : "down"]()
    show(raised)
    undo.disabled = raised === 1284
  }
  const add = () => change(25)
  const take = () => change(-25)
  undo.disabled = true
  give.addEventListener("click", add)
  undo.addEventListener("click", take)
  return () => {
    give.removeEventListener("click", add)
    undo.removeEventListener("click", take)
  }
}
