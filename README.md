# ABC Safety Culture Slot Machine

**Live:** https://anwarfaraz.github.io/abc-slot-machine/

A Las Vegas–style slot machine for safety-culture workshops. The three reels show the **ABC model**:
**A**ntecedent → **B**ehaviour → **C**onsequence. Each spin creates a scenario to discuss.

## How to use

1. Open `index.html` in a browser (Edge, Chrome or Firefox). No internet or installation is needed.
2. **Pull the lever** to spin. You can click it, drag it down, or press <kbd>Space</kbd>/<kbd>Enter</kbd>.
3. The reels stop on a combination. The LED display shows the outcome, and the scenario panel below the machine explains it.
4. Click **"How would you explore this during a Safety Walk?"** to see tailored questions and the leader reflection.

### Corner buttons (top right)

| Button | What it does |
|---|---|
| 🔊 Sound | Mutes or unmutes all sounds (shortcut: <kbd>M</kbd>). The setting is remembered. |
| ☰ Menu | **Edit ABC lists**, **Jackpot combinations**, **All combinations** |

## Content

| Wheel | Items |
|---|---|
| A – Antecedents | A1 Positive messaging, A2 Negative messaging, A3 Culture of care, A4 Blame culture, A5 Pressure, A6 Setting expectations / boundaries |
| B – Behaviours | B1 Stop work & raise safety concern, B2 Not applying LOTO (assumes LOTO is required) |
| C – Consequences | C1 Positive reinforcement, C2 Negative reinforcement, C3 No action / no response |

That gives **6 × 2 × 3 = 36 combinations**. They're numbered as in the workshop list: #1 = A1‑B1‑C1 … #36 = A6‑B2‑C3.

### Outcomes

| Outcome | When |
|---|---|
| 🎉 Safety Culture Jackpot | The combination is in the jackpot list (confetti, flashing lights, fanfare) |
| ⭐ Good practice | Desired behaviour and a reinforcing consequence |
| 💡 Learning opportunity | Desired behaviour that isn't reinforced, or at-risk behaviour that nobody responds to |
| ⚠️ At-risk behaviour reinforced | At-risk behaviour followed by a reinforcing consequence |

**Default jackpots:** A1‑B1‑C1 and A3‑B1‑C1. To change them, open **Menu → Jackpot combinations** (add, change or remove line-ups). You can also tick the **Jackpot** box in **Menu → All combinations**.

### Editing

- In **Menu → Edit ABC lists** you can edit labels, descriptions and workplace situations. You can also add or remove items and set each item's flag (supports safe behaviour, desired behaviour, or reinforces the behaviour).
- **All combinations** lists every combination. Its **Spin to** button lands the machine on a chosen scenario, which is useful for facilitating.
- Changes are saved in the browser (`localStorage`). **Reset to defaults** restores the original content and jackpots.

## Updating the website

The site is published with GitHub Pages from the `main` branch of
[anwarfaraz/abc-slot-machine](https://github.com/anwarfaraz/abc-slot-machine).
To publish changes, commit and push. The site updates within about a minute:

```powershell
git add -A
git commit -m "Describe the change"
git push
```

To make a configuration the default for everyone, export it from the menu, then replace the defaults in
`js/data.js` with it (or ask for help), and push.

## Sharing with colleagues (SharePoint / Teams)

1. Run `.\build.ps1` in PowerShell. It creates the `dist` folder with:
   - `ABC_Safety_Slot_Machine.html`: **one self-contained file**. This is the file to share.
   - `ABC_Safety_Slot_Machine.zip`: the single file plus the source code (for hosting on a web server later).
2. Upload `ABC_Safety_Slot_Machine.html` to a SharePoint document library or a Teams channel's **Files** tab, and share the link.
3. Colleagues click the file and open it in Edge or Chrome. If SharePoint downloads it instead of opening it, they double-click the downloaded file. It works offline.

### Sharing your configuration

Edits made in the menu are saved only in **your own browser**. To share them:

- **Menu → Export settings** downloads a `.json` file. Colleagues use **Menu → Import settings** to load it.
- **Or bake it in:** run `.\build.ps1 -Settings .\abc-slot-settings-YYYY-MM-DD.json`. The shared HTML file then starts with your lists and jackpots for everyone. **Reset to defaults** also returns to that configuration.

## Project structure

```
index.html          Page markup
css/base.css        Theme, background, corner buttons and menu
css/machine.css     Cabinet, marquee lights, 3D drum reels, payline, LED display, lever
css/panels.css      Scenario panel and the edit dialog
js/data.js          Default ABC content, jackpots, scenario texts and questions
js/storage.js       Saving/loading content and the mute setting
js/sound.js         Synthesised sounds (Web Audio API) with mute
js/scenario.js      Outcome rules and scenario text for a combination
js/reels.js         3D drum reel and spin animation
js/lever.js         Draggable, animated lever
js/lights.js        Chasing marquee and side-column bulbs
js/confetti.js      Jackpot confetti and background decoration
js/admin.js         Edit dialog (lists, jackpots, all combinations)
js/app.js           Wires everything together (incl. Export / Import settings)
build.ps1           Builds the shareable single-file version into dist/
```

The scripts are plain (non-module) scripts, so `index.html` works by double-clicking. No web server is needed.
