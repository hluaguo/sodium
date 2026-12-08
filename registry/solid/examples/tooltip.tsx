import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

function Example() {
  return (
    <Tooltip>
      <TooltipTrigger size="icon" aria-label="Copy link">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
          <path d="M10.5 5.5v-2A1.5 1.5 0 0 0 9 2H4a1.5 1.5 0 0 0-1.5 1.5V9A1.5 1.5 0 0 0 4 10.5h1.5" />
        </svg>
      </TooltipTrigger>
      <TooltipContent arrow>Copy link</TooltipContent>
    </Tooltip>
  )
}

export { Example }
