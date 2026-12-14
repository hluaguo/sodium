import { DataExplorer, type CsvDataset } from "@/components/ui/data-explorer"

const trips: CsvDataset = {
  name: "City bike trips",
  columns: ["Station", "District", "Bike", "Minutes", "Km"],
  rows: [
    ["Basin Street", "West", "Classic", "18", "4.2"],
    ["Museum", "Central", "Electric", "12", "3.8"],
    ["Union Park", "North", "Classic", "31", "6.1"],
    ["Pier 6", "West", "Electric", "16", "4.7"],
    ["Town Hall", "Central", "Classic", "23", "5.5"],
    ["Willow Lane", "East", "Electric", "19", "5.9"],
    ["Foundry", "North", "Classic", "14", "2.6"],
    ["West Gate", "West", "Classic", "", "3.2"],
    ["Bay Road", "East", "Electric", "17", "4.8"],
    ["Depot", "Central", "Classic", "10", "2.2"],
    ["Oak Square", "North", "Classic", "16", "3.4"],
    ["Clocktower", "Central", "Electric", "29", "7.6"],
    ["Mill Street", "West", "Electric", "22", "6.1"],
    ["Civic Center", "Central", "Classic", "25", "5.3"],
    ["Palm Court", "East", "Classic", "18", "3.8"],
    ["Market", "North", "Electric", "21", "5.4"],
    ["Harbor", "West", "Classic", "24", "4.9"],
    ["Lake Walk", "East", "Classic", "18", "4.0"],
    ["Exhibition", "Central", "Electric", "20", "5.6"],
    ["Gardens", "North", "Electric", "34", "9.9"],
    ["South Bank", "South", "Classic", "15", "3.0"],
    ["North Ferry", "West", "Electric", "27", "7.1"],
    ["Canal View", "East", "Classic", "19", "4.3"],
    ["City Hall", "Central", "Classic", "17", "3.8"],
  ],
}

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return <DataExplorer headingLevel={props.headingLevel} initialData={trips} defaultColumn="Minutes" />
}
