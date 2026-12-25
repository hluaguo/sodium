import { turnSounds, turnTo } from "@/lib/sodium-turn"

export function attachPages(book: HTMLElement, back: HTMLButtonElement, next: HTMLButtonElement) {
  let index = 0
  book.dataset.motion = "turn"
  const go = (step: number) => {
    const target = index + step
    if (target < 0 || target >= book.childElementCount) return
    index = target
    turnSounds[step > 0 ? "next" : "back"]()
    show()
  }
  const show = () => {
    turnTo(book, index)
    back.setAttribute("aria-disabled", String(index === 0))
    next.setAttribute("aria-disabled", String(index === book.childElementCount - 1))
  }
  const onBack = () => go(-1)
  const onNext = () => go(1)
  show()
  back.addEventListener("click", onBack)
  next.addEventListener("click", onNext)
  return () => {
    back.removeEventListener("click", onBack)
    next.removeEventListener("click", onNext)
  }
}
