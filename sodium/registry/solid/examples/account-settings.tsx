import { AccountSettings, type AccountProfile, type AccountSession } from "@/components/ui/account-settings"

const accountProfile: AccountProfile = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  timeZone: "Europe/London",
}

const accountSessions: AccountSession[] = [
  {
    id: "this",
    device: "Firefox on macOS",
    kind: "desktop",
    location: "London",
    lastActive: "Active now",
    current: true,
  },
  { id: "iphone", device: "Safari on iPhone", kind: "phone", location: "London", lastActive: "2 hours ago" },
  { id: "windows", device: "Chrome on Windows", kind: "desktop", location: "Lisbon", lastActive: "Mar 3" },
]

// The preview acknowledges edits locally. An application supplies its account service.
const acknowledge = () => undefined

export function Example() {
  return (
    <AccountSettings
      profile={accountProfile}
      sessions={accountSessions}
      onSaveProfile={acknowledge}
      onTwoFactorChange={acknowledge}
      onSignOut={acknowledge}
      onDelete={acknowledge}
      onKeep={acknowledge}
    />
  )
}
