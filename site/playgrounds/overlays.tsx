import { Checkbox } from "@/components/ui/checkbox"
import type { Values } from "../lib/playground-data"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

export function PopoverDemo(props: { v: Values }) {
  return (
    <Popover openOnHover={props.v.openOnHover}>
      <PopoverTrigger>Share</PopoverTrigger>
      <PopoverContent side={props.v.side} align={props.v.align}>
        <PopoverTitle>Share this project</PopoverTitle>
        <PopoverDescription>Anyone with the link can view it.</PopoverDescription>
        <div>
          <PopoverClose>Done</PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function DrawerDemo(props: { v: Values }) {
  return (
    <Drawer side={props.v.side}>
      <DrawerTrigger>Filters</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filter deployments</DrawerTitle>
          <DrawerDescription>Drag or press Escape to close.</DrawerDescription>
        </DrawerHeader>
        <label>
          <Checkbox defaultChecked />
          Production only
        </label>
        <DrawerFooter>
          <DrawerClose>Cancel</DrawerClose>
          <DrawerClose variant="primary">Apply</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

export function TooltipDemo(props: { v: Values }) {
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
      <TooltipContent side={props.v.side} arrow={props.v.arrow}>
        {props.v.text}
      </TooltipContent>
    </Tooltip>
  )
}

export function AlertDialogDemo(props: { v: Values }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger variant="danger">Delete project</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{props.v.title}</AlertDialogTitle>
          <AlertDialogDescription>Its deployments and domains are removed for everyone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>Cancel</AlertDialogClose>
          <AlertDialogClose variant="danger" value="confirm">
            {props.v.confirmLabel}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function DialogDemo(props: { v: Values }) {
  return (
    <Dialog dismissible={props.v.dismissible}>
      <DialogTrigger>{props.v.title}</DialogTrigger>
      <DialogContent showClose={props.v.showClose}>
        <DialogHeader>
          <DialogTitle>{props.v.title}</DialogTitle>
          <DialogDescription>Links to the old name keep working.</DialogDescription>
        </DialogHeader>
        <Input aria-label="New name" defaultValue="Apollo" />
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <DialogClose variant="primary" value="save">
            Save
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
