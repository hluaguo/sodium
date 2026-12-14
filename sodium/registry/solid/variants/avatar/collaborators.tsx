import { createSignal } from "solid-js"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { CollaboratorAvatarGroup, type CollaboratorAvatar } from "@/components/ui/collaborator-avatar-group"

const portrait = (background: string, drawing: string) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${background}"/>${drawing}</svg>`,
  )

const collaborators: CollaboratorAvatar[] = [
  {
    id: "avery",
    name: "Avery Park",
    presence: "online",
    src: portrait(
      "#d8d8d8",
      `
      <path fill="#292929" d="M1 96c3-19 17-29 36-34h22c21 5 34 15 37 34"/>
      <path fill="#bcbcbc" d="M38 54h20l4 15-14 9-14-9z"/>
      <path fill="#eee" d="M24 34C24 17 34 9 48 9s26 10 26 25l-3 13C69 64 60 70 48 70S27 61 25 47z"/>
      <path fill="#c4c4c4" d="M54 12c14 4 20 13 20 25l-3 12C68 62 58 70 48 70c10-5 14-14 14-26V22z"/>
      <path fill="#262626" d="M23 38C17 22 25 8 40 5c16-4 31 3 36 16 2 6 2 12-1 19l-5-12-17-13c-2 9-10 14-24 18l-1 10z"/>
      <path fill="none" stroke="#363636" stroke-width="2" stroke-linecap="round" d="M34 40h5m16 0h5M45 54q3 2 6 0"/>
      <path fill="none" stroke="#9f9f9f" stroke-width="2" stroke-linecap="round" d="m48 43-2 7 3 1"/>
      <path fill="#e5e5e5" d="m34 70 14 9 14-9 3 6-17 10-17-10z"/>
    `,
    ),
  },
  {
    id: "minh",
    name: "Minh Tran",
    presence: "away",
    src: portrait(
      "#c3c3c3",
      `
      <path fill="#2a2a2a" d="M20 29C16 11 32 2 48 2c20 0 33 14 30 34l5 44H14z"/>
      <path fill="#f0f0f0" d="M0 96c4-15 16-26 38-30h20c22 4 34 15 38 30"/>
      <path fill="#8b8b8b" d="M39 54h18l5 14-14 13-14-13z"/>
      <path fill="#d5d5d5" d="M29 26c5-13 13-17 19-17 13 0 24 11 24 25l-3 15c-3 14-12 21-21 21s-18-7-21-21l-3-12z"/>
      <path fill="#aaa" d="M53 12c13 3 19 13 19 22l-3 15c-3 14-12 21-21 21 9-6 12-17 13-30l-1-13z"/>
      <path fill="#2a2a2a" d="M24 41c-4-16 2-29 16-34 10-4 25-1 32 13l3 20-7 11-3-27C53 22 42 19 35 13c-3 10-7 17-11 28z"/>
      <path fill="none" stroke="#414141" stroke-width="2.5" stroke-linecap="round" d="M31 40q4-2 8 0m17 0q4-2 8 0"/>
      <path fill="none" stroke="#757575" stroke-width="2" stroke-linecap="round" d="m48 44-2 7 3 1m-5 7q5 2 9 0"/>
      <path fill="#bdbdbd" d="m34 68 14 13 14-13 6 4-20 15-20-15z"/>
      <path fill="#343434" d="M18 48c0 15 5 32 14 35L24 90 16 78zM73 39l6 9 6 38-14 3c5-18 6-36 2-50z"/>
    `,
    ),
  },
  {
    id: "rowan",
    name: "Rowan Li",
    presence: "online",
    src: portrait(
      "#e5e5e5",
      `
      <path fill="#484848" d="M0 96c4-17 17-29 37-33h22c23 4 34 15 37 33"/>
      <path fill="#808080" d="M38 53h20l4 14-14 9-14-9z"/>
      <path fill="#b7b7b7" d="M24 31c0-17 10-27 24-27 15 0 27 10 27 27l-3 15C69 63 60 72 48 72S27 64 24 46z"/>
      <path fill="#999" d="M54 8c14 4 21 15 21 23l-3 15c-3 17-12 26-24 26 11-8 15-24 15-42z"/>
      <path fill="#202020" d="M20 36c-3-3-5-12 0-17-1-8 7-14 13-13 4-7 12-7 18-3 8-4 16 0 17 6 8 1 13 9 9 15l-3 12-5-11c-7 5-12 4-18-5-6 8-14 11-21 7l-5 17z"/>
      <path fill="none" stroke="#333" stroke-width="2" stroke-linecap="round" d="M34 41h6m16 0h6m-18 16q4 2 8 0"/>
      <path fill="none" stroke="#777" stroke-width="2" stroke-linecap="round" d="m48 45-2 8 3 1"/>
      <path fill="#e1e1e1" d="m34 67 14 10 14-10 4 6-18 13-18-13z"/>
    `,
    ),
  },
  {
    id: "isla",
    name: "Isla Chen",
    presence: "offline",
    src: portrait(
      "#cfcfcf",
      `
      <path fill="#363636" d="M15 39C13 12 26 4 48 4s35 15 34 38l-6 29H20z"/>
      <path fill="#525252" d="M0 96c5-15 16-24 36-30h24c20 6 31 15 36 30"/>
      <path fill="#b8b8b8" d="M39 53h18l5 15-14 8-14-8z"/>
      <path fill="#e3e3e3" d="M26 31C26 16 34 10 48 10s23 9 23 24l-2 15c-3 13-11 21-21 21s-18-8-21-21z"/>
      <path fill="#bcbcbc" d="M56 12c9 5 15 12 15 22l-2 15c-3 13-11 21-21 21 8-7 12-18 12-31z"/>
      <path fill="#363636" d="M19 40C14 13 33 4 48 4c20 0 37 15 30 44l-7 11 1-31C59 29 51 23 45 16 41 27 35 30 25 34l-1 24z"/>
      <path fill="none" stroke="#3a3a3a" stroke-width="2" stroke-linecap="round" d="M33 41h6m18 0h6m-20 17q5 3 10 0"/>
      <path fill="none" stroke="#878787" stroke-width="2" stroke-linecap="round" d="m48 44-2 8 3 1"/>
      <path fill="#c5c5c5" d="m33 66 15 10 15-10 5 6-20 11-20-11z"/>
    `,
    ),
  },
  {
    id: "soren",
    name: "Soren Kim",
    presence: "online",
    src: portrait(
      "#b8b8b8",
      `
      <path fill="#ededed" d="M0 96c5-19 18-28 37-33h22c19 5 33 14 37 33"/>
      <path fill="#999" d="M38 54h20l5 15-15 9-15-9z"/>
      <path fill="#cecece" d="M24 32C24 17 33 8 48 8s24 9 24 24l-2 15C67 63 59 71 48 71S29 62 26 47z"/>
      <path fill="#a8a8a8" d="M56 11c11 6 16 17 16 24l-2 12C67 63 59 71 48 71 57 63 61 51 61 35z"/>
      <path fill="#565656" d="M22 37C16 18 29 8 38 5c13-5 27 1 33 11l4 11-3 16-6-17C53 31 43 22 36 17c-1 9-6 16-13 20z"/>
      <path fill="none" stroke="#353535" stroke-width="2" stroke-linecap="round" d="M34 42h5m17 0h6m-18 16q4 2 8 0"/>
      <path fill="none" stroke="#858585" stroke-width="2" stroke-linecap="round" d="m48 46-2 7 3 1"/>
      <path fill="#3b3b3b" d="m32 67 16 12 16-12 6 5-22 14-22-14z"/>
    `,
    ),
  },
]

export function Example() {
  const [following, setFollowing] = createSignal<string | null>("avery")
  return (
    <CollaboratorAvatarGroup
      collaborators={collaborators}
      renderAvatar={(person, initials) => (
        <Avatar>
          <AvatarImage src={person.src} alt="" />
          <AvatarFallback delay={120}>{initials}</AvatarFallback>
        </Avatar>
      )}
      maxVisible={3}
      value={following()}
      onValueChange={setFollowing}
    />
  )
}
