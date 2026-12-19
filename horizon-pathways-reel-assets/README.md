# Horizon Pathways – Global Careers Fair 2027 · Reel asset pack

Assets for the 1080 × 1920 (9:16) Reel. They follow the brand guide: navy #1B2A4A, gold #E3A72F, soft white #F7F5F0, Montserrat for headlines and Open Sans for body text.

## Opening in Photoshop

1. **Install the fonts first:** double-click each file in `fonts_install_for_photoshop/` and choose Install. Then restart Photoshop.
2. Open any `.psd`. Each file is layered and the layers are named: background, sun glow, horizon line, logo, headline, card and so on. You can move, hide or recolour any layer.
   - The text layers are **pixel layers, not live type**. To change a line, hide its layer and type over it with the Type tool, using Montserrat Bold or ExtraBold.
3. The `.png` files open in Photoshop too. They're the same artwork flattened, and the overlays keep their transparency.
4. The `.mp4` clips open in Photoshop's Timeline (Window → Timeline). The `_anim_alpha.mov` files are ProRes 4444 with transparency. They're meant for Premiere, After Effects, DaVinci or CapCut desktop, though recent versions of Photoshop also open them.

## What's in each folder

| Folder                | Contents                                                                                                                                                                                |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `01_brand`            | The logo sized for the Reel (lockup for dark and light backgrounds, the mark alone, a corner bug). Earlier drafts are in `older_versions/`.                                             |
| `02_backgrounds`      | Navy horizon background, plain navy, soft white, and an 8-second **seamless loop** (`bg_navy_horizon_loop.mp4`)                                                                         |
| `03_captions`         | Six burned-in caption overlays (transparent, full frame, already placed inside the safe zone). Each comes as PNG, PSD and an animated alpha MOV.                                        |
| `04_graphics`         | Event details card, a "What to expect" list, four single feature cards, a FREE ENTRY badge, a date badge and a Sign Up button. Animated versions are the `_anim_alpha.mov` files.       |
| `05_full_frame_cards` | Opaque full-screen scenes: intro, event details and end card (PNG, PSD and an animated MP4)                                                                                             |
| `07_logo_final`       | **The final logo**: SVG, layered PSD, PNG, and a Photoshop script that builds it from vector shapes and live type. See `07_logo_final/LOGO_GUIDE.md` for the meaning and how to use it. |
| `06_guides`           | `safe_zone_guide.png`. Put it on the top track while you edit and **turn it off before you export.**                                                                                    |
| `source`              | The HTML and scripts that generated everything, if you want to re-render                                                                                                                |

## Caption lines (key details unchanged)

1. Ready to take your career **abroad?**
2. Meet **trusted international employers** from Canada, Australia & the Middle East.
3. Get a **free CV review** and learn the **visa steps.**
4. Learn how to **spot recruitment scams** before you apply. _(added: the brief says the audience is nervous about scams)_
5. Horizon Pathways Global Careers Fair 2027 · **January 23** · Metro Manila
6. Pre-register **for free.** Tap **Sign Up.**

## Suggested 24-second timeline

| Time    | Video track                                    | Overlay                                             |
| ------- | ---------------------------------------------- | --------------------------------------------------- |
| 0–3.5 s | `card_01_intro.mp4`                            | –                                                   |
| 3.5–7 s | Your B-roll (job fair, professionals, airport) | `caption_02`                                        |
| 7–10 s  | B-roll                                         | `caption_03`                                        |
| 10–13 s | B-roll                                         | `features_list` or `feature_card_04` + `caption_04` |
| 13–17 s | `card_02_details.mp4`                          | –                                                   |
| 17–20 s | B-roll                                         | `caption_05` + `logo_corner_bug`                    |
| 20–24 s | `card_03_endcard.mp4`                          | –                                                   |

Each animated overlay animates in and then holds on its last frame. Trim it or freeze-frame it to whatever length you need.

## Safe zones used

- Top 250 px clear (profile and close buttons)
- Bottom 670 px clear (caption text, profile and the Sign Up button)
- 70 px clear on the left, 120 px on the right (like and share icons)

All text sits inside 70–960 px horizontally and 250–1250 px vertically.

## Client notes: what was left out

"Guaranteed job offer in Canada!" and "Only 100 slots left" were **not** used. The fair can't guarantee jobs, the brief gives no slot limit, and both are the kinds of line the audience has learned to read as a scam. They would also break the "trustworthy, not salesy" tone and could get the ad rejected under Meta's ad policies.

## Sources

- Fonts: Montserrat (Julieta Ulanovsky) and Open Sans (Google Fonts), both under the SIL Open Font License (`fonts_install_for_photoshop/OFL.txt`)
- Every graphic, icon and logo was drawn in code for this test. No stock images.
- Tools: built with AI help (Claude Code) as HTML and CSS, rendered with Playwright (Chromium), encoded with FFmpeg and assembled into PSDs with psd-tools. Mention this in your submission, because the brief asks you to say which AI tools you used.
