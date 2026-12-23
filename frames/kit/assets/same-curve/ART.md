# In the Round

The eight 1600 × 900 plates were generated separately with OpenAI’s built-in image generator, without reference images. Each prompt combined the direction below with the paragraph for that file.

## Shared framing

Photorealistic-natural. One full-bleed horizontal 16:9 macro photograph. Extremely tight crop of a single round object, only the very top segment visible. Its shallow convex upper outline makes a clean continuous arc rising from the left frame edge at 64% height to its highest point in the exact horizontal center at 45% height then descending to right frame edge at 64% height. Object extends far off both sides and bottom, filling the lower half including both lower corners. All space above the curve is empty plain background in a middle-light tone. Crisp silhouette in sharp focus across the entire width. No other objects, no lettering, no graphics, no borders, no people, no illustration or CGI.

## loaf.webp

A round dark golden sourdough country loaf in front of a plain dusty duck-egg blue plaster wall. Only its uppermost crust. Fine blistered chestnut crust with a sparse veil of flour, and one sweeping oblique fissure torn open from scoring, caramel crackle and crisp lifted edges below the silhouette. Rich amber side light from the left rakes the crust, deep toasted shadows on right. A quiet 1970s color cookbook photograph.

## orange.webp

The intensely tangerine peel of a ripe orange, at extreme magnification. Warm saturated vermilion-orange, intricate sunken oil glands of orange rind of different sizes in crisp focus, no stem. Clear hard afternoon sunlight from the upper right and velvety shadows on the left. Backdrop is a flat cool periwinkle blue paper. A bold color darkroom print.

## bowl.webp

The curved rim of a much used lemon yellow enamelware mixing bowl, photographed from directly overhead. Only a cropped sliver of the circle is visible. A thick rounded midnight blue rolled metal lip runs just inside the upper edge of the bright lemon-yellow interior enamel, with tiny authentic chips and scratches, soft boxy geometric window reflections, luminous warm reflected light. Plain muted rose fabric tablecloth, gently out of focus, fills the negative space. Intimate natural light still life.

## moss.webp

The crown of a rounded river stone covered with an exceptionally fine and close cropped carpet of dense apple-green cushion moss. Pinpoint side light falling through the forest illuminates tiny intricate yellow-green star-like tufts contrasting with lush green velvet shadows, exquisitely detailed nature photography. The silhouette is very smooth, the moss never straggly. Plain pale misty grey background, completely blurred without details.

## float.webp

Only the shoulder of a round old blown-glass fishing float of deep translucent sea green. No net. Thick bottle-green glass with abundant trapped tiny air bubbles, one large off-centre bubble, hair-thin scuffs, a brilliant lopsided reflection of a white window, and distorted jade light refracted from the far side. The background is smooth out of focus muted warm sand color. A luminous medium format photograph taken in a sunlit room.

## buoy.webp

The upper curved shoulder of an old cobalt blue painted metal harbor buoy. The patina of sea spray, layers of Mediterranean ultramarine marine paint abraded by years of boats rubbing it, revealing small scattered rust freckles and white underpaint; a raised weld seam crosses obliquely low in frame. No numbers or markings. Overcast coastal light, a soft pale blue grey empty sky as background, pared-down documentary photograph full of tactile detail.

## rain.webp

A close detail of one curved section of an open vibrant violet umbrella in the rain. Purple woven nylon stretched taut with a single subtle stitched diagonal seam coming down the right and hundreds of beautifully distinct silvery raindrops pearling on it. Cinematic cool backlight, finely detailed fabric weave. Close enough that central tip, hardware and other panels are out of shot. The background is smooth blurred pale sage grey, no falling rain in the background.

## wool.webp

A candy pink handknitted wool beanie. Dense chunky raspberry and blush pink yarn in distinct looping knit stitches, curving in gently converging columns around the crown, a delicate halo of tiny fuzz. No pompom. Warm morning light spilling across from one side, strong soft shadows of berry red. Uncluttered softly blurred muted turquoise painted wall as background. Documentary fashion detail on analogue film.

## Registration and color

I sampled each 1672 × 941 original column by column, using color thresholds to separate the subject from the background. A robust quadratic fit located the crown. After scaling and shifting the crop, I used a smooth vertical displacement to bring the measured edge onto `y = 414 + 162 × ((x − 800) / 800)²`. The fine correction falls off away from the silhouette to preserve the texture. The motion scales the image about the crown by a factor of z horizontally and z² vertically, which preserves that parabola.

I cooled the green glass toward jade, balanced exposure across the set and encoded each plate with ImageMagick. The decoded WebPs have mean Rec. 709 luma between 129 and 133 on a 0–255 scale. In the overlay the eight measured edges span at most four pixels in any column.

For replacements, use full-bleed 16:9 pictures prepared against the same guide. The first slot supplies both the opening and the title shot.
