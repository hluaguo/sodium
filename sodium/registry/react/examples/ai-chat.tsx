import { AiChat, type ChatEvent, type ChatModel, type ChatRequest, type ChatThread } from "@/components/ui/ai-chat"
import { downloadText } from "@/lib/sodium-download-text"
import { toICalendar } from "@/lib/sodium-icalendar"

const models: ChatModel[] = [
  { value: "swift", label: "Swift", description: "Quick answers to everyday questions." },
  { value: "steady", label: "Steady", description: "Longer thinking for plans and code." },
]

function kitchenWall() {
  const spots = [0, 6, 12, 18, 24].flatMap((count, ring) =>
    Array.from({ length: count || 1 }, (_, index) => {
      const angle = (index / (count || 1)) * Math.PI * 2 + ring * 0.2
      const x = 322 + Math.cos(angle) * ring * 58 + Math.sin(angle) * ring * 9
      const y = 206 + Math.sin(angle) * ring * 41
      const light = 0.96 - ring * 0.1 - (index % 3) * 0.05
      return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(-28)" opacity="${light.toFixed(2)}" d="M-15 0a15 15 0 1 1 30 0 15.6 15.6 0 1 0-30 0Z"/>`
    }),
  )
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><defs><radialGradient id="w" cx=".5" cy=".5" r=".75"><stop stop-color="#625f5b"/><stop offset=".55" stop-color="#3d3b39"/><stop offset="1" stop-color="#1b1a19"/></radialGradient><filter id="s" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="1.5"/></filter><filter id="g" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="9"/></filter><g id="c">${spots.join("")}</g></defs><path fill="url(#w)" d="M0 0h640v400H0z"/><use href="#c" fill="#fff3dd" opacity=".4" filter="url(#g)"/><use href="#c" fill="#fffaf0" filter="url(#s)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const where = `Stand in **Tarifa**, at the southern tip of Spain. Lisbon is outside the path, and the difference between nearly total and total is the whole show: only totality turns the day dark and lets you see the corona.

| Place | Totality lasts | Local time |
| --- | --- | --- |
| Cádiz | 2 min 46 s | 10:45 |
| **Tarifa** | 4 min 39 s | 10:44 |
| Tangier | 4 min 49 s | 09:44 |
| Luxor | 6 min 20 s | 13:01 |

Tangier buys you ten more seconds for the price of a ferry. Luxor has the longest wait in the dark and almost never a cloud, but it is a flight away and about 41 °C in August.

The catch in Tarifa is the *levante*. When that wind blows from the east, cloud can pile up against the hills. Cádiz is an hour away with its own weather, so sleep somewhere between the two and choose on the morning. Keep eclipse glasses on until the last sliver of Sun is gone, and put them back on when it returns.`

const crescents = `Every hole is a camera. Each one throws its own upside-down picture of the Sun, and the Moon covered about 94% of it over Lisbon that evening. You photographed dozens of thin Suns.

Take it to Tarifa. The crescents go out at 10:44 and stay out for 4 min 39 s.`

const night = `Because the universe had a beginning.

If it were endless, still and infinitely old, every line of sight would eventually land on a star, and the whole sky would glow like the surface of the Sun. This is **Olbers' paradox**, and the dark is the evidence against that universe.

1. Light needs time to travel, and the universe is about 13.8 billion years old. Most of the stars you would need are too far away for their light to have arrived.
2. Space is expanding, which stretches light from distant galaxies until our eyes can't see it.

The sky does glow in every direction, though. It is the afterglow of the Big Bang, stretched into microwaves. You are seeing the oldest light there is, and it looks like night.`

const rename = `Photos carry the date they were taken, so you don't need to open any of them. [ExifTool](https://exiftool.org) can read it and rename the lot:

\`\`\`sh
exiftool '-FileName<DateTimeOriginal' -d '%Y-%m-%d_%H%M%S%%-c.%%e' .
\`\`\`

\`IMG_4127.jpg\` becomes \`2026-08-12_193504.jpg\`. If two photos share a second, \`%%-c\` adds a number instead of overwriting one.

Rehearse first. Replace \`FileName\` with \`TestName\` and it prints every new name without touching a file.`

const renameShell = `With nothing to install, macOS and Linux can do it from the date each file was last changed:

\`\`\`sh
for f in *.jpg; do
  mv -n "$f" "$(date -r "$f" +%Y-%m-%d_%H%M%S).jpg"
done
\`\`\`

\`-n\` refuses to overwrite, so photos from the same second keep their old name. The catch: editing or downloading a photo can change that date. If yours came through a chat app, use ExifTool instead.`

const toast = `> Sam asked me not to do this, so I'll be quick.
>
> In eleven years I have never heard Sam say something kind about a person without checking first that they weren't in the room. I've heard all of it. You should know that it's a lot, and that most of it is about you.
>
> To Sam, who can sit down now.

It runs about twenty-five seconds. Change the number of years, look at one person when you say "you", and stop there. People who hate toasts mostly hate the fourth minute.`

const deposit = `Here is a version you can send today:

> Dear Ms Alder,
>
> I moved out of 14 Quay Street on 30 October and returned both keys that day. I have not received my deposit or a list of deductions.
>
> Please return the full amount by 15 January, or send me the itemised deductions with receipts. If neither arrives by then, I will open a dispute with the deposit scheme.
>
> Kind regards

It states the date, the request and what happens next, and nothing about how you feel. Attach the photos from the day you left.`

const bread = `It was probably **overproofed**, and the photo in your head of a tall loaf is what's misleading you: the dough looks its best about an hour before it is ready to give up.

- Press it with a wet finger. If the dent springs back slowly, bake. If it stays, it has gone too far.
- Shape it tighter than feels polite. The skin holds the loaf up.
- Bake it straight from the fridge. Cold dough spreads less.

Change one of these per loaf, or you won't know which one worked.`

const scripts: Record<string, string> = {
  "Why is the sky dark at night?": night,
  "Rename 400 photos by the day they were taken": rename,
  "Write a toast for a friend who hates toasts": toast,
  "My landlord has kept my deposit for eight weeks. Write a firm letter.": deposit,
}

const connect = `This demo runs without a model, so it only knows its own questions. To answer yours, connect any endpoint that speaks the Chat Completions format:

\`\`\`tsx
import { connectChat } from "@/lib/sodium-connect-chat"

<AiChat respond={connectChat({ url: "/api/chat" })} models={models} />
\`\`\`

Keep the API key on your server, behind that address.`

const wait = (time: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, time)
    signal.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true })
  })

async function* say(text: string, signal: AbortSignal): AsyncGenerator<ChatEvent> {
  await wait(700, signal)
  for (const word of text.split(/(?<=\s)(?=\S)/)) {
    if (signal.aborted) return
    yield { type: "text", text: word }
    await wait(24, signal)
  }
}

const calendar = () =>
  toICalendar([
    {
      uid: "eclipse-2027@tarifa.example",
      title: "Total eclipse, Tarifa",
      start: Date.parse("2027-08-02T06:00:00Z"),
      end: Date.parse("2027-08-02T10:00:00Z"),
      location: "Tarifa, Spain",
      description: "Totality at 10:44 local time, for 4 min 39 s. Bring eclipse glasses and the colander.",
    },
  ])

async function* respond({ messages, reply, signal }: ChatRequest): AsyncGenerator<ChatEvent> {
  const decided = reply.parts.at(-1)
  if (decided?.type === "tool") {
    const { id, status } = decided.tool
    if (status === "denied") return yield* say("No file, then. Be in Tarifa by 08:00 and look up at 10:44.", signal)
    downloadText("eclipse-tarifa.ics", calendar(), "text/calendar;charset=utf-8")
    yield { type: "tool", tool: { id, status: "complete", output: "eclipse-tarifa.ics" } }
    return yield* say(
      "Saved as `eclipse-tarifa.ics`. Open it and your calendar will offer to add the morning. The time is stored in UTC, so it stays right wherever you wake up.",
      signal,
    )
  }
  const question = messages.at(-1)?.parts.find((part) => part.type === "text")
  yield* say((question?.type === "text" && scripts[question.text]) || connect, signal)
}

const now = Date.now()
const day = 86400000
const threads: ChatThread[] = [
  {
    id: "eclipse",
    title: "The 2027 eclipse",
    updated: now,
    messages: [
      {
        id: "e1",
        parent: null,
        role: "user",
        status: "done",
        parts: [
          {
            type: "text",
            text: "There's a total solar eclipse on 2 August 2027. I live in Lisbon and I'm happy to drive for a day. Where should I stand?",
          },
        ],
      },
      {
        id: "e2",
        parent: "e1",
        role: "assistant",
        status: "done",
        parts: [
          {
            type: "tool",
            tool: {
              id: "search",
              name: "search",
              title: "Searched the web",
              detail: "totality by town, 2 August 2027",
              duration: "2.1s",
              status: "complete",
            },
          },
          { type: "text", text: where },
          {
            type: "sources",
            sources: [
              {
                title: "16 best places to see the 2027 total solar eclipse",
                url: "https://www.space.com/16-best-places-to-see-2027-total-solar-eclipse",
                description: "Local times and length of totality for Tarifa, Cádiz, Tangier and Luxor.",
              },
              {
                title: "Total Solar Eclipse 2027 August 2",
                url: "https://eclipsophile.com/tse2027/",
                description: "Twenty years of August cloud records along the path.",
              },
            ],
          },
        ],
      },
      {
        id: "e3",
        parent: "e2",
        role: "user",
        status: "done",
        files: [{ id: "wall", name: "kitchen-wall.jpg", type: "image/svg+xml", url: kitchenWall() }],
        parts: [
          {
            type: "text",
            text: "I took this in the kitchen during the partial one in 2026, with a colander. Why crescents? And make me a calendar file for 2027.",
          },
        ],
      },
      {
        id: "e4",
        parent: "e3",
        role: "assistant",
        status: "awaiting",
        parts: [
          { type: "text", text: crescents },
          {
            type: "tool",
            tool: {
              id: "calendar",
              name: "save_calendar_file",
              title: "Save eclipse-tarifa.ics",
              detail: "Total eclipse, Tarifa\nMonday 2 August 2027, 08:00 to 12:00",
              approval: "write",
              status: "awaiting",
            },
          },
        ],
      },
    ],
  },
  {
    id: "photos",
    title: "Rename photos by date",
    updated: now - 1,
    messages: [
      {
        id: "p1",
        parent: null,
        role: "user",
        status: "done",
        files: [{ id: "names", name: "filenames.txt", type: "text/plain", size: "6 KB", text: "IMG_4127.jpg" }],
        parts: [{ type: "text", text: "Rename 400 photos by the day they were taken" }],
      },
      { id: "p2", parent: "p1", role: "assistant", status: "done", parts: [{ type: "text", text: renameShell }] },
      { id: "p3", parent: "p1", role: "assistant", status: "done", parts: [{ type: "text", text: rename }] },
    ],
  },
  {
    id: "deposit",
    title: "Letter about my deposit",
    updated: now - day,
    messages: [
      {
        id: "d1",
        parent: null,
        role: "user",
        status: "done",
        parts: [{ type: "text", text: "My landlord has kept my deposit for eight weeks. Write a firm letter." }],
      },
      {
        id: "d2",
        parent: "d1",
        role: "assistant",
        status: "error",
        error: "The connection closed before the answer finished.",
        parts: [{ type: "text", text: "Here is a version you can send" }],
      },
    ],
  },
  {
    id: "bread",
    title: "Bread that spread flat",
    updated: now - 12 * day,
    messages: [
      {
        id: "b1",
        parent: null,
        role: "user",
        status: "done",
        parts: [{ type: "text", text: "My sourdough tastes great but bakes into a pancake. Why?" }],
      },
      { id: "b2", parent: "b1", role: "assistant", status: "done", parts: [{ type: "text", text: bread }] },
    ],
  },
]

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return (
    <AiChat
      headingLevel={props.headingLevel}
      respond={respond}
      models={models}
      defaultThreads={threads}
      defaultThread="eclipse"
      suggestions={[
        "Why is the sky dark at night?",
        "Rename 400 photos by the day they were taken",
        "Write a toast for a friend who hates toasts",
      ]}
    />
  )
}
