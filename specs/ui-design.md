# UI design

**Idea:** a river guide at first light. The landscape fills the screen; information sits on dark glass over it.

- **Type:** Barlow Condensed for numbers and headings (road-sign clarity at distance), Barlow for text. Bundled, so they work offline.
- **Colour:** deep water `#071a1f`, glass `rgb(6 24 29 / .72)`, foam white text, sunlit `#ffd166` for the player and rewards, `#5fe0c8` for "in the zone". Lanes are also told apart by position and shape, never by colour alone.
- **Gameplay HUD:** one dominant number, stroke rate, at 72 px or more. Progress on top. "Next" preview in words and arrows. Pause and Stop at 56 px or more, always visible.
- **Estimated or simulated values** carry a small text tag. Missing values read "Not available".
- **Layouts:** 360x640 upright, 780x360 sideways, tablet, desktop. No horizontal scrolling.
- **Motion:** reduced motion removes camera sway, particles and screen transitions.

**Looks:** Natural, and Neon: glowing outlines and a lit grid on dark water, with two light colours per world. Neon is original artwork, always night, changes nothing about the rules, and has no flashing.

**Tablets:** from 736x672 up, the stroke rate, next moment and metrics grow so they can be read from the seat, and Start stays pinned to the bottom of long screens.

Screens: main menu, profile, connection, Device Lab, worlds, campaign map, missions, play, pause, results, history, analytics, achievements, boathouse, accessibility, sound, data and privacy.

| Action | Keyboard | Touch | Controller |
|--------|----------|-------|------------|
| Lane left / right | Left / Right, A / D | tap the side of the water | D-pad, stick |
| Pause / resume | Space, P, Esc | button | Start |
| Demo: faster / slower strokes | Up / Down | buttons | D-pad up / down |
| Demo: take a stroke (Tap mode) | Enter | Stroke button | A |
