import { Checkbox } from "@/components/ui/checkbox"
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

function Example() {
  return (
    <Drawer>
      <DrawerTrigger>Filters</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filter deployments</DrawerTitle>
          <DrawerDescription>Drag down or press Escape to close.</DrawerDescription>
        </DrawerHeader>
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <label>
            <Checkbox defaultChecked />
            Production
          </label>
          <label>
            <Checkbox />
            Preview
          </label>
        </div>
        <DrawerFooter>
          <DrawerClose>Cancel</DrawerClose>
          <DrawerClose variant="primary">Apply</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

export { Example }
