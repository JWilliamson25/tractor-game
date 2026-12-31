# Tractor 拖拉机

Tractor (Sheng Ji / 升级) in the browser: one player plus three computer players (a partner and two opponents), played with **3 decks**.

**Play:** https://jwilliamson25.github.io/tractor-game/

## House rules
- 3 decks with jokers (162 cards). 39 cards each; the last 6 are the kitty.
- Hand 1: show a level card during the deal to name trump; the highest call deals, takes the kitty and buries 6.
- Later hands (炒底): the dealer picks up the kitty first, then it goes around the table. Beat the current call with level cards or jokers to take it and bury 6, or pass. Dealer team stays the same.
- Comparing calls: more cards beat fewer. Between pairs, or between triples, ♦ < ♣ < ♥ < ♠ < small joker < big joker. Only for calling the kitty; in play, off-suit level cards are all equal.
- After an Ace win, only the winners go back to 2 (and deal first); the losers keep their level.
- Throwing (甩牌): lead several combinations of one suit at once; if anyone can beat a piece, only the smallest beatable piece is played.
- A pair you owe never has to come out of a three-of-a-kind.
- Levels can't skip 2, J or A: a team on 2 or J only moves up by winning a hand as dealers on it.
- Jack rule: point-scoring team on J that misses 120 drops to 2 if the dealers win the last trick with Jacks only.
- Attackers need 120 of 300 points to take the deal, +1 level per 60 beyond that.

## Learning and difficulty
- **Learn to play:** 8 short interactive lessons on the real table (Menu → Learn to play). New players are offered them on first visit.
- **Coach tips:** during a real game, the coach suggests a play each turn and explains why (Menu to turn on/off).
- **Partner play:** computer players on both teams trump in when their partner leads a small card in a suit they are out of, and, with no sure winners left, lead one small card in a suit their partner is out of.
- **Computer skill:** Hard (default) looks ahead by sampling possible hidden hands and playing each option out to the end of the hand; Normal uses the quicker rule-based player.

## Files
- `index.html` is the whole game (built file, served by GitHub Pages).
- `src/engine.js` holds the rules and computer players; `src/lessons.js` the tutorial; `src/src.html` the table UI.
- Rebuild after edits: `python3 src/build.py`. Run the tests: `node src/test.js` (rules + simulated games) and `node src/test-lessons.js` (every lesson).
