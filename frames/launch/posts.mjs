/** Put the reproducible CLI command in the first reply. */
export const posts=[
  {
    id:"release-day",audience:"Software teams",hero:"half",ratio:"16:9",fps:60,
    post:"one command, a thousand servers, one station board.\n\nthe version number typed in the first shot is the one the flaps spell out at the end.\n\nmade with sodium frames. sound on for the flaps.",
    reply:"change the title once and the terminal log, the rollout and the board all follow. move the mark called half if you want people to wait for it.",
    alt:"An amber terminal runs a release. A grid of a thousand gray dots turns green until every server has changed. The grid flips over in tiles and becomes a station departures board that spells Version 4.2, now arriving.",
    truth:"The terminal, the rollout and the board are illustrations drawn in code. No server was released.",
  },
  {
    id:"high-tide",audience:"Data and editorial teams",hero:"crest",ratio:"16:9",fps:30,
    post:"i asked a search box about the tide and it turned into a film.\n\nsame number all the way through. 5.3 metres.",
    reply:"the answer in the box, the water and the red day on the calendar are three separate pieces. swap the number in the brief.",
    alt:"A small search field answers a question about high tide. The screen fills with dark blue water that stops at 5.3 metres. A sheet of three hundred and sixty five tiny waves fades except for one red day. The film ends on open sea with a small title.",
    truth:"Saltby and its tide times are invented. The sea is a shader and the year is drawn from a simple tide model.",
  },
  {
    id:"night-market",audience:"Print and event people",hero:"tear",ratio:"9:16",fps:30,
    post:"a telegram, a playbill and a man with a loudhailer.\n\nthree ways to say the same saturday night, about fifty years apart.",
    reply:"every line on the bill is a different typeface. the poster under the tear is already moving when you see it. this one is the vertical cut.",
    alt:"Strips of type are pasted on a telegram form and stamped. A playbill prints line by line in wood type. The bill tears down the middle and a red wedge shouts the word tonight.",
    truth:"The market is made up. All the paper, ink and type are drawn in code.",
  },
  {
    id:"kite-launch",audience:"Product designers",hero:"apart",ratio:"16:9",fps:30,
    post:"seven words, five layers, 142 grams.\n\nthe shoe is a three.js model. it comes apart on the beat.",
    reply:"move apart and the drums move with it. the percussion is written from the cut times.",
    alt:"Seven words flash up one at a time, each in a different typeface. A running shoe floats apart into five layers on a lilac ground. The number 142 rolls up on a red Swiss poster.",
    truth:"Kite is a fictional shoe and its weight is part of the fiction.",
  },
  {
    id:"casa-tufo",audience:"Hotels and small studios",hero:"last+1.5s",ratio:"16:9",fps:30,
    post:"three photos, used twice.\n\nfirst they fill the screen. then they turn up inside the last sentence.",
    reply:"replace House, Roofs and Room once each and the whole film is about your place.",
    alt:"Sunlit steps appear through the letters of the word Tufo. The camera flies through the letter O to rooftops at night, then scrolls the web page of a small hotel. The last line of type opens three gaps for the photographs.",
    truth:"Casa Tufo does not exist. The photographs are generated.",
  },
  {
    id:"isobar",audience:"3D artists and makers",hero:"turn",ratio:"16:9",fps:30,
    post:"started with the map, ended up under water.\n\nthe watch and the turntable are two different three.js pieces.",
    reply:"put your own product on the turntable with --object product.glb. the calipers still come down and measure it.",
    alt:"The camera pulls back from the compass on an engraved sea chart. A steel diving watch turns on a wooden stand while calipers measure its case. Dark green water rises to 300 metres.",
    truth:"The watch, the chart and the depth rating are fictional. The watch model replaces the ceramic jar that normally stands on the turntable.",
  },
]

export function copySheet(entry,film,base){
  const {id,post,reply,truth,alt,audience,fps,ratio}=entry
  const command="sodium frames init "+id+(ratio==="16:9"?"":" --ratio "+ratio)+" --no-captions"
  const link=base?new URL("#/agents?film="+id,base).href:""
  return [
    "# "+film.name+" · "+audience,"",
    film.duration+" seconds · "+ratio+" · "+fps+" fps · stereo","",
    "[Film](./"+id+".mp4) · [Cover](./cover.png) · [Six moments](./board.png) · [Film brief](./film.json) · [WebVTT](./captions.vtt) · [SRT](./captions.srt)","",
    "## Post","",post,"","## First reply","",reply,"",command,...link?["",link]:[],"",
    "## Video description","",alt,"","## Production notes","",truth,"",
    "Use the CLI command once the kit is available to the audience. The unposted version also works from this checkout.","",
  ].join("\n")
}
