# Fonts

| File                     | Family     | Used for                                         | License                                        |
| ------------------------ | ---------- | ------------------------------------------------ | ---------------------------------------------- |
| `Chilanka-Regular.ttf`   | Chilanka   | titles, calls to action, collection names        | SIL OFL 1.1 — [OFL-Chilanka.txt](OFL-Chilanka.txt)     |
| `Kedebideri-Regular.ttf` | Kedebideri | metadata, domains, counters, secondary info      | SIL OFL 1.1 — [OFL-Kedebideri.txt](OFL-Kedebideri.txt) |

The OFL requires the copyright notice and license to travel with the font files: keep the
`OFL-*.txt` files next to them.

Fonts are registered in `src/theme/typography.ts` and loaded (together with the Material Symbols
icon font used by `expo-symbols`) in `src/app/_layout.tsx` before the splash screen hides.
