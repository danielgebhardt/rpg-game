# Dawnshard

An original turn-based pixel-art RPG in the spirit of the 16-bit classics, made to play on a phone.
Install it from the browser ("Add to Home Screen" / "Install app") and it runs full-screen and offline.

**Play:** https://danielgebhardt.github.io/rpg-game/

- Explore towns, the overworld and dungeons: tap where you want to go, or drag to walk.
- Side-view turn-based battles with a party of classic classes: Warrior, Mage, Cleric and Thief.
- Shops, inns, equipment, skills, levelling, bosses, and a chiptune soundtrack.
- Every sprite, tile, font and sound is generated in code: no image or audio files.

Chapters 1 (Brindle, the fields and Mosslight Cave) and 2 (Port Wyn and Windspire Tower) are
playable; the later chapters (the Ashlands and Duskhold Keep) have their monsters, items and world
map in place.

## Develop

```bash
npm ci
npm run dev        # dev server on the network
npm test           # rules, maps and balance
npm run build      # typecheck + production build into dist/
npm run e2e        # build, then a phone-sized browser playthrough and the web-app checks
```
