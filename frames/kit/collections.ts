export type Collection = {
  id: string
  name: string
  prompt: string
  pieces: string[]
  directions: { style: string; piece: string; move: string }[]
}

/** The first piece leads the collection. Each direction pairs a starting piece
 * with an art direction edit to make in its source. */
export const collections: Collection[] = [
  {
    id: "modernist-clean",
    name: "Modernist & Clean",
    prompt: "Make a ten-second launch for a reading lamp, fitting two primary shapes together at the hinge and sweeping the beam across pale birch to reveal the model name.",
    pieces: ["swiss-numeral", "year-sheet", "negative-space", "swiss-arcs", "question-field", "waterline", "kiln-turn", "full-stop"],
    directions: [
      {
        style: "Swiss International Style",
        piece: "swiss-numeral",
        move: "Roll your own number across the red sheet and stop it with both digits cut by the edge. Keep the details in one small block at the top left.",
      },
      {
        style: "Bauhaus",
        piece: "swiss-arcs",
        move: "Swap the arcs for a quarter circle, a square and a triangle in primary colors, and turn each one a quarter turn on the beat.",
      },
      {
        style: "Minimalism",
        piece: "question-field",
        move: "Take everything off the screen except your input field. Let the answer open the same box by one line.",
      },
      {
        style: "Scandinavian (Scandi)",
        piece: "waterline",
        move: "Mix the blue down to a pale birch gray and let the rising line carry one small number.",
      },
      {
        style: "Japandi",
        piece: "kiln-turn",
        move: "Glaze the jar in off-white, put it on a pale oak table and give the turntable one slow rotation with no cut.",
      },
    ],
  },
  {
    id: "historic-classical",
    name: "Historic & Classical",
    prompt: "Unveil a numbered perfume in twelve seconds, following a curling gold stem from the edition number to the squeeze bulb and letting the first mist reveal the house name.",
    pieces: ["printed-book", "copper-plate", "broken-chords", "sun-print", "ocean-liner", "playbill"],
    directions: [
      {
        style: "Art Nouveau",
        piece: "sun-print",
        move: "Lay your own plant on the paper and let the stem curl round the caption while the blue develops.",
      },
      {
        style: "Art Deco",
        piece: "ocean-liner",
        move: "Print the bow in black and gold, step the smoke into flat bands and set the ship's name wide underneath.",
      },
      {
        style: "Baroque",
        piece: "copper-plate",
        move: "Engrave a heavy drape round the portrait and let the light fall from one side only.",
      },
      {
        style: "Rococo",
        piece: "playbill",
        move: "Swap the fat faces for a light script, thin the rules and print the bill in shell pink and gold.",
      },
      {
        style: "Neoclassical",
        piece: "printed-book",
        move: "Set your title in even lines of capitals, center it over the woodcut and leave the lower half of the page empty.",
      },
    ],
  },
  {
    id: "retro-mid-century",
    name: "Retro & Mid-Century",
    prompt: "Give our juicer a nine-second spot from a teak breakfast table, with a poster in hot letters and one teletext page of recipes.",
    pieces: ["citrus-mill", "fillmore", "swing-grid", "color-field", "letter-overlap", "teletext", "label-to-sleeve"],
    directions: [
      {
        style: "Mid-Century Modern",
        piece: "citrus-mill",
        move: "Put the juicer on a teak counter against olive green and let the lever throw one long morning shadow.",
      },
      {
        style: "Atomic Age",
        piece: "color-field",
        move: "Cut the soft blocks into a boomerang and a starburst in mint, coral and black, and spin the star once.",
      },
      {
        style: "1970s Psychedelic",
        piece: "fillmore",
        move: "Bend your own band name into the swelling letters and swap the two hottest colors on every bar.",
      },
      {
        style: "Memphis Group (1980s)",
        piece: "letter-overlap",
        move: "Fill the overlaps with squiggles and dots, and let one yellow letter bounce out of line.",
      },
      {
        style: "Vaporwave",
        piece: "teletext",
        move: "Set a pink block sunset behind the page number and let the page load from the horizon down.",
      },
    ],
  },
  {
    id: "industrial-raw",
    name: "Industrial & Raw",
    prompt: "Launch our desktop speaker in ten seconds, opening on a raw casting seam and ending on a bass hit that shakes a little dust out of the grille.",
    pieces: ["concrete-speaker", "register-print", "cut-ratchet", "one-word", "climbing-cam", "brass-telescope", "bellows-drive"],
    directions: [
      {
        style: "Brutalism",
        piece: "concrete-speaker",
        move: "Rake a hard strip of light across the casting holes and let the cone shake dust off the lower ledge.",
      },
      {
        style: "Neo-Brutalism (Web/UI)",
        piece: "one-word",
        move: "Give every word a thick black border and a flat offset shadow, and cut to a clashing ground each time.",
      },
      {
        style: "Industrial",
        piece: "climbing-cam",
        move: "Stamp the load rating into the lobe and hold the shot at the instant the teeth bite the rock.",
      },
      {
        style: "Steampunk",
        piece: "brass-telescope",
        move: "Open the brass tubes one at a time and vent a little steam when the last one locks.",
      },
      {
        style: "Dieselpunk",
        piece: "bellows-drive",
        move: "Paint the housing gunmetal, add rivets along the seam and let the bellows wheeze on every second stroke.",
      },
    ],
  },
  {
    id: "organic-natural",
    name: "Organic & Natural",
    prompt: "Introduce our garden tea in dappled morning light, following a clipped lavender sprig from the flower bed to the rim of a handmade cup.",
    pieces: ["sun-print", "hill-walk", "air-bed", "kiln-turn", "match-label", "color-field", "tide-curve"],
    directions: [
      {
        style: "Biophilic Design",
        piece: "hill-walk",
        move: "Let the climbing line grow leaves as it passes each contour and thin them out above the tree line.",
      },
      {
        style: "Wabi-Sabi",
        piece: "kiln-turn",
        move: "Leave one glaze run and one chip on the rim, and stop the turn where the flaw catches the light.",
      },
      {
        style: "Cottagecore",
        piece: "match-label",
        move: "Print a jug of wild flowers on the label in three slightly misaligned inks and strike the match beside it.",
      },
      {
        style: "Terracotta Boho",
        piece: "color-field",
        move: "Mix the blocks from clay, sand and dried blood red, and let the lower one breathe a little slower.",
      },
      {
        style: "Coastal Grandmother",
        piece: "tide-curve",
        move: "Draw your own harbor's tide in washed blue on white and name the hour for a swim.",
      },
    ],
  },
  {
    id: "maximalist-expressive",
    name: "Maximalist & Expressive",
    prompt: "Sell a limited run of enamel pins in eight seconds by bouncing the last pin off every letter of a torn headline and inflating the price tag as it lands.",
    pieces: ["fillmore", "photocopy", "call-response", "register-print", "cut-paper", "home-page"],
    directions: [
      {
        style: "Maximalism",
        piece: "fillmore",
        move: "Fill every gap between the letters with a second pattern and leave no empty ground.",
      },
      {
        style: "Pop Art",
        piece: "register-print",
        move: "Repeat your photograph four times, give each one its own pair of inks and let one print slip.",
      },
      {
        style: "Dadaism",
        piece: "photocopy",
        move: "Cut the headline from five newspapers, paste one word upside down and copy it until the edges break up.",
      },
      {
        style: "Surrealism",
        piece: "cut-paper",
        move: "Put a small sailing boat inside the whale and let the letters swim out through the smile.",
      },
      {
        style: "Kitsch",
        piece: "home-page",
        move: "Tile a kitten behind the text, add three blinking badges and let the visitor counter overshoot.",
      },
    ],
  },
  {
    id: "futuristic-sci-fi",
    name: "Futuristic & Sci-Fi",
    prompt: "Reveal our solar thumb piano in one tracking shot that carries a ray from a rooftop canopy through a woven panel to the copper tine that plays the first note.",
    pieces: ["vector-lander", "pixel-quest", "cut-ratchet", "terminal-build", "sun-print", "star-atlas", "shell-form"],
    directions: [
      {
        style: "Cyberpunk",
        piece: "terminal-build",
        move: "Tint the log magenta and cyan, print it over rain and let one line fail before the build passes.",
      },
      {
        style: "Solarpunk",
        piece: "sun-print",
        move: "Expose a solar cell beside the fern so the two leave the same blue shadow.",
      },
      {
        style: "Afrofuturism",
        piece: "star-atlas",
        move: "Rename the constellations from your own story, trace them in gold and lift the brightest into the title.",
      },
      {
        style: "Cassette Futurism",
        piece: "vector-lander",
        move: "Mount the glowing lines behind smoked plastic and add one clunky amber fuel gauge.",
      },
      {
        style: "Y2K Aesthetic",
        piece: "shell-form",
        move: "Cast the shell in translucent aqua plastic and let a chrome highlight run once round the spiral.",
      },
    ],
  },
  {
    id: "digital-ui-ux",
    name: "Digital & UI/UX",
    prompt: "Show our new search in six seconds, from one line of typing to an answer that grows out of the same box.",
    pieces: ["question-field", "button-to-player", "before-after", "phone-screen", "curve-editor", "cut-accents", "split-flap", "canary-rollout", "detail-lift", "remind-me", "home-by-six", "every-window", "out-of-office", "through-button"],
    directions: [
      {
        style: "Skeuomorphism",
        piece: "split-flap",
        move: "Put your message on the board and keep the hinge shadow and the half-turned letter in every flap.",
      },
      {
        style: "Flat Design",
        piece: "canary-rollout",
        move: "Drop the glow, make every server a flat square and fill the grid from the left in three solid colors.",
      },
      {
        style: "Material Design",
        piece: "button-to-player",
        move: "Grow the round button into the player with one shared shadow and let the page dim under it.",
      },
      {
        style: "Glassmorphism",
        piece: "detail-lift",
        move: "Give the lifted piece a frosted rim and let the blurred picture show faintly through the edge.",
      },
      {
        style: "Neumorphism",
        piece: "remind-me",
        move: "Press the reminder out of the same soft gray as the page, with light from the top left only.",
      },
    ],
  },
  {
    id: "subcultural-underground",
    name: "Subcultural & Underground",
    prompt: "Make a nine-second skate-night flyer that rips open on a kickflip, scrubs back to the landing and stamps the deck graphic beside the gig date.",
    pieces: ["photocopy", "fillmore", "cut-ratchet", "woodblock", "totem", "line-lettering"],
    directions: [
      {
        style: "Grunge",
        piece: "photocopy",
        move: "Copy your portrait until the mid grays disappear, scratch the toner and print it on a torn sheet.",
      },
      {
        style: "Punk / DIY Zine",
        piece: "photocopy",
        move: "Staple your own gig date over the photo, set the names like a ransom note and jog the sheet as it copies.",
      },
      {
        style: "Gothic Revival",
        piece: "woodblock",
        move: "Cut a black cathedral in place of the boat and let the moon come up through the rose window.",
      },
      {
        style: "Streetwear / Skate",
        piece: "totem",
        move: "Run your crew's name down the side in one heavy column and slap the deck graphic across the fold.",
      },
      {
        style: "Acid Graphics",
        piece: "line-lettering",
        move: "Melt the ringing letters like chrome and push the pink to an acid yellow on the last beat.",
      },
    ],
  },
  {
    id: "cultural-regional",
    name: "Cultural & Regional",
    prompt: "Open a ten-second booking film for a lakeside inn on its old chart, slide the room screen aside and catch the far shore in a cup of tea.",
    pieces: ["sea-chart", "telegram", "pedal-point", "tile-flip", "browser-scroll", "woodblock", "slat-turn", "picture-headline"],
    directions: [
      {
        style: "Moroccan / Zellige",
        piece: "tile-flip",
        move: "Paint a star on every tile so the pattern joins across the wall when the last one turns.",
      },
      {
        style: "Mediterranean",
        piece: "browser-scroll",
        move: "Start on a plaster wall and olive trees, and scroll to the room list at walking pace.",
      },
      {
        style: "Traditional Japanese (Washitsu)",
        piece: "woodblock",
        move: "Slide a paper screen across the bay and stop it with the moon in the last gap.",
      },
      {
        style: "Southwestern / Adobe",
        piece: "slat-turn",
        move: "Turn the slats to clay and turquoise, and let their long shadow cross an adobe wall.",
      },
      {
        style: "French Provincial",
        piece: "picture-headline",
        move: "Set your sentence in a small old-style face and drop a market, a bread shop and a blue shutter into the gaps.",
      },
    ],
  },
  {
    id: "print-editorial",
    name: "Print & Editorial",
    prompt: "Print the first cover of our running magazine in two bright inks, lock a diagonal headline to the sprinter’s stride and fold the same layout down to phone width.",
    pieces: ["register-print", "three-crops", "page-turn", "picture-rows", "playbill", "photo-essay", "loudhailer", "color-field"],
    directions: [
      {
        style: "Risograph",
        piece: "register-print",
        move: "Print your photo in fluorescent pink and blue, and leave the second drum two millimeters out.",
      },
      {
        style: "Letterpress / Woodblock",
        piece: "playbill",
        move: "Set your event in every face the printer owns and drop the date in last, in red.",
      },
      {
        style: "Editorial / Magazine Grid",
        piece: "photo-essay",
        move: "Give each picture the full spread and let one line of caption carry the story to the next.",
      },
      {
        style: "Constructivism",
        piece: "loudhailer",
        move: "Put your own shout in the cone, tilt everything off the red wedge and make the last word the biggest.",
      },
      {
        style: "De Stijl",
        piece: "color-field",
        move: "Square off the blocks, rule them with black bars and let one red field slide until it locks.",
      },
    ],
  },
  {
    id: "whimsical-nostalgic",
    name: "Whimsical & Nostalgic",
    prompt: "Make a twelve-second invitation to our children’s book club with a paper whale, a slide show and one patient dog.",
    pieces: ["cut-paper", "photo-essay", "air-bed", "slide-projector", "printed-book", "copper-plate", "star-atlas", "one-line", "painted-credits"],
    directions: [
      {
        style: "Symmetrical Cinema",
        piece: "slide-projector",
        move: "Line up your holiday slides dead center, in mustard and powder pink, and let each one drop with a clunk.",
      },
      {
        style: "Dark Academia",
        piece: "printed-book",
        move: "Print a moth for the woodcut on brown paper and let candlelight cross the page as it turns.",
      },
      {
        style: "Light Academia",
        piece: "copper-plate",
        move: "Set the engraving on cream paper with a long Latin title and let the shading arrive line by line.",
      },
      {
        style: "Fairycore",
        piece: "star-atlas",
        move: "Scale the stars down to dust round one mushroom and let them wake up from left to right.",
      },
      {
        style: "Kawaii",
        piece: "one-line",
        move: "Redraw the dog as your own pet with two round eyes, and make the line wag before it signs off.",
      },
    ],
  },
  {
    id: "tech-data",
    name: "Tech & Data",
    prompt: "Explain our release in twelve seconds with the command that started it, the servers changing over and the curve that followed.",
    pieces: ["terminal-build", "train-graph", "canary-rollout", "tide-curve", "found-sound", "hull-lines", "teletext", "shell-form"],
    directions: [
      {
        style: "Terminal / CLI Retro",
        piece: "terminal-build",
        move: "Run your own command in amber on black, and hold on the line that prints the time it took.",
      },
      {
        style: "Isometric",
        piece: "canary-rollout",
        move: "Tilt the grid to an isometric floor and raise each server by one block when it changes over.",
      },
      {
        style: "Wireframe / Blueprint",
        piece: "hull-lines",
        move: "Plot your own product in three views on blue paper and bring the dimensions in last.",
      },
      {
        style: "Glitch Art",
        piece: "teletext",
        move: "Drop three rows of the page out of step, then let the signal find them again.",
      },
      {
        style: "Holographic / Iridescent",
        piece: "shell-form",
        move: "Wrap the shell in a shifting pearl film and turn it slowly enough to read each color.",
      },
    ],
  },
  {
    id: "architectural-movements",
    name: "Architectural Movements",
    prompt: "Introduce a sculptural lamp by separating its walnut ribs into a plan view before they twist up around the bulb and cast a moving arch on the wall.",
    pieces: ["swiss-arcs", "concrete-speaker", "phase-canon", "letter-overlap", "shell-form", "color-field", "totem", "woodblock"],
    directions: [
      {
        style: "Deconstructivism",
        piece: "letter-overlap",
        move: "Break your letters along one diagonal and slide the halves until the word only just reads.",
      },
      {
        style: "Parametricism",
        piece: "shell-form",
        move: "Array the shell's ribs into a canopy, and change the pitch along the curve.",
      },
      {
        style: "Postmodernism",
        piece: "color-field",
        move: "Stack a pediment, a column and a stripe in pastel blocks and let the column sit slightly wrong.",
      },
      {
        style: "Googie",
        piece: "totem",
        move: "Turn the column into a roadside sign with a starburst on top, lit from the bottom up.",
      },
      {
        style: "Tudor Revival",
        piece: "woodblock",
        move: "Cut dark timbers and small panes instead of the sea, and light one window at a time.",
      },
    ],
  },
  {
    id: "craft-tactile",
    name: "Craft & Tactile",
    prompt: "Turn our textile sample into a beach chair in ten seconds, letting a needle finish the pattern before the same thread pulls the new canvas taut.",
    pieces: ["match-label", "cut-paper", "paper-tear", "broken-chords", "contact-sheet", "line-lettering", "kiln-turn"],
    directions: [
      {
        style: "Arts & Crafts",
        piece: "match-label",
        move: "Frame your bird in a border of willow leaves and print the greens before the black.",
      },
      {
        style: "Layered Paper-Cut",
        piece: "cut-paper",
        move: "Cut your scene from six sheets, let each one cast a small shadow and slide the front pair in last.",
      },
      {
        style: "Mixed-Media Collage",
        piece: "contact-sheet",
        move: "Print your six pictures on different papers, tape one over a ticket and ring the keeper in red wax pencil.",
      },
      {
        style: "Folk Embroidery",
        piece: "line-lettering",
        move: "Stitch the ringing lines in cross stitch, in two reds on linen, a row to the beat.",
      },
      {
        style: "Claymorphism",
        piece: "kiln-turn",
        move: "Model your object in soft clay with thumbprints left in, and let it squash a little as the table stops.",
      },
    ],
  },
  {
    id: "luxury-glam",
    name: "Luxury & Glam",
    prompt: "Introduce our evening fragrance with a champagne-gold seal and turn the hotel pool’s reflected lights into the name on a cut-glass bottle.",
    pieces: ["dive-timer", "color-field", "walking-root", "ocean-liner", "word-swap", "picture-headline", "browser-scroll", "wall-switch"],
    directions: [
      {
        style: "Hollywood Regency",
        piece: "ocean-liner",
        move: "Lacquer the hull black against mirrored gold rays and let the name light up letter by letter.",
      },
      {
        style: "Quiet Luxury / Old Money",
        piece: "word-swap",
        move: "Set one short sentence in a quiet serif on cream and change a single word every two seconds.",
      },
      {
        style: "Maximalist Glam",
        piece: "dive-timer",
        move: "Set stones round the bezel and let one highlight travel the whole ring before the hand moves.",
      },
      {
        style: "Parisian Chic",
        piece: "picture-headline",
        move: "Set the line in a high-contrast italic, drop in a café chair and leave the last gap empty.",
      },
      {
        style: "Modern Farmhouse",
        piece: "browser-scroll",
        move: "Open on white boards and a black window frame, and scroll past three rooms without a banner.",
      },
    ],
  },
  {
    id: "color-driven-atmospheric",
    name: "Color-Driven & Atmospheric",
    prompt: "Reveal our midnight lipstick in nine seconds, opening on a single warm match flame and folding two chrome bat wings around the exact shade of the lipstick.",
    pieces: ["color-field", "film-title", "register-print", "air-bed", "one-bit", "word-swap", "photo-essay", "focus-push", "same-curve", "wall-switch", "out-of-office", "through-button"],
    directions: [
      {
        style: "Monochrome",
        piece: "one-bit",
        move: "Cut your picture to black and white dots only and let the pattern carry every shade.",
      },
      {
        style: "Duotone",
        piece: "register-print",
        move: "Hold your photo to a navy and a coral, and let the coral arrive a beat late.",
      },
      {
        style: "Pastel Goth",
        piece: "word-swap",
        move: "Set the sentence in lilac on near black and give the last word a little silver cross.",
      },
      {
        style: "Neon Noir",
        piece: "photo-essay",
        move: "Shoot three signs in the rain, keep the rest of the street dark and let the caption tell who is waiting.",
      },
      {
        style: "Chiaroscuro",
        piece: "focus-push",
        move: "Push in from the dark street to the single lit window and let everything round it fall to black.",
      },
    ],
  },
  {
    id: "geometric-abstract",
    name: "Geometric & Abstract",
    prompt: "Launch our print archive as a wall of interlocking pictures, tilt the wall until a second pattern appears and fly through one tile to the artist’s name.",
    pieces: ["op-fold", "iris-rings", "polyrhythm", "letter-overlap", "color-field", "star-atlas", "shell-form"],
    directions: [
      {
        style: "Op Art",
        piece: "op-fold",
        move: "Squeeze the squares toward your cursor's path and let the wall seem to bulge once.",
      },
      {
        style: "Cubism",
        piece: "letter-overlap",
        move: "Show the same letter from three sides at once and shade every overlap a different brown.",
      },
      {
        style: "Abstract Expressionism",
        piece: "color-field",
        move: "Drag wet paint across the soft edges in three quick strokes and leave the last one dripping.",
      },
      {
        style: "Sacred Geometry",
        piece: "star-atlas",
        move: "Rule circles through the brightest stars until a six-petal flower shows, then drop the names.",
      },
      {
        style: "Low Poly",
        piece: "shell-form",
        move: "Cut the spiral to flat triangles, one color to each face, and let the light step round it.",
      },
    ],
  },
  {
    id: "playful-graphic",
    name: "Playful & Graphic",
    prompt: "Give our breakfast juice an eight-second spot where the press dances for two beats and the splash turns into a sticker.",
    pieces: ["citrus-mill", "instant-sole", "receipt", "call-response", "two-cursors", "dot-screen", "line-lettering", "contact-sheet", "full-stop", "every-window", "out-of-office"],
    directions: [
      {
        style: "Corporate Memphis (Alegria)",
        piece: "two-cursors",
        move: "Give each cursor a long bendy arm and let the pair carry the headline to its new place.",
      },
      {
        style: "Rubber Hose (1930s)",
        piece: "citrus-mill",
        move: "Give the juicer white gloves and round eyes, and make it squash on every off beat.",
      },
      {
        style: "Comic Book / Halftone",
        piece: "dot-screen",
        move: "Blow the dots up to thumb size, ink a heavy outline and burst the next shot through in a jagged star.",
      },
      {
        style: "Graffiti / Street Art",
        piece: "line-lettering",
        move: "Thicken the letters until they touch, spray one highlight and let the last ring drip.",
      },
      {
        style: "Sticker Bomb",
        piece: "contact-sheet",
        move: "Die-cut the six pictures with white borders and slap them down over each other at odd angles.",
      },
    ],
  },
  {
    id: "experimental-avant-garde",
    name: "Experimental & Avant-Garde",
    prompt: "Launch our music player with seven words, seven typefaces and one shout.",
    pieces: ["lyric-lines", "verb-director", "through-letter", "euclidean-pulse", "home-page", "one-word", "detail-lift", "swiss-arcs", "hill-walk", "last-word", "through-button"],
    directions: [
      {
        style: "Anti-Design",
        piece: "home-page",
        move: "Center nothing, underline everything and leave the picture half loaded until the end.",
      },
      {
        style: "Kinetic Typography",
        piece: "one-word",
        move: "Give your sentence one word a beat and a different face for each, and stop on the shortest.",
      },
      {
        style: "Spatial / Mixed Reality UI",
        piece: "detail-lift",
        move: "Lift the chosen part toward the viewer, slide the page back behind it and let its caption hang in the gap.",
      },
      {
        style: "Afro-Modernism",
        piece: "swiss-arcs",
        move: "Cut the arcs in indigo and ochre, print a saxophone curve through them and swing the third one late.",
      },
      {
        style: "Generative / Bio-Design",
        piece: "hill-walk",
        move: "Seed the contours from your own numbers and let the lines grow round one another until they fill the map.",
      },
    ],
  },
]
