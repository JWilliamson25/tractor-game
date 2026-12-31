/* Tutorial lessons. Each lesson is a series of steps played on the real table with scripted hands.
   Step kinds: say (read, then Next), select (tap cards, then Check), play (play a trick), bury (bury 6).
   [[A♠ K♠]] in text renders as small cards. */
(function (root) {
'use strict';
const T = root.TR || require('./engine.js');
const SU = { '♠': 0, '♥': 1, '♣': 2, '♦': 3 };

function parse(spec, nextId) {
  return spec.trim().split(/\s+/).filter(Boolean).map((tok) => {
    if (tok === 'BJ') return { id: nextId(), s: 4, r: 14 };
    if (tok === 'SJ') return { id: nextId(), s: 4, r: 13 };
    const s = SU[tok.slice(-1)], r = T.RANK_TXT.indexOf(tok.slice(0, -1));
    if (s === undefined || r < 0) throw new Error('bad card ' + tok);
    return { id: nextId(), s, r };
  });
}
/* the actual cards in `hand` matching a spec like "A♠ A♠ K♠" */
function pick(hand, spec) {
  const used = new Set(), out = [];
  for (const w of parse(spec, () => 0)) {
    const c = hand.find((q) => !used.has(q.id) && q.s === w.s && q.r === w.r);
    if (!c) return null;
    used.add(c.id); out.push(c);
  }
  return out;
}
function same(cards, hand, spec) {
  const p = pick(hand, spec);
  if (!p || p.length !== cards.length) return false;
  const k = (cs) => cs.map(T.ckey).sort((a, b) => a - b).join();
  return k(p) === k(cards);
}
let nid = 900000;
function mk(o) {
  const id = () => nid++;
  const hands = [0, 1, 2, 3].map((s) => parse(o.hands[s] || '', id));
  const G = {
    levels: o.levels || [0, 0], handNo: 1, dealer: o.dealer === undefined ? 1 : o.dealer, nextDealer: null, history: [], winner: null,
    level: o.level || 0, trump: o.trump === undefined ? 1 : o.trump, decl: null, flipped: null, chaodi: false, cd: null,
    dealIdx: T.DEALT, dealStart: 0, kitty: [], buried: [], points: o.points || 0, pointCards: [], played: [],
    playedBy: [[], [], [], []], voids: [0, 1, 2, 3].map(() => [false, false, false, false, false]),
    trick: { leader: o.leader || 0, plays: [] }, lastTrick: null, result: null, phase: o.phase || 'play', msg: '', hands,
  };
  G.burier = G.dealer;
  if (o.kitty) {
    const k = parse(o.kitty, id);
    G.hands[0].push(...k); G.kittyShown = k; G.burier = 0;
  }
  G.deck = G.hands.flat();
  G.tutorial = true;
  return G;
}

const filler = {
  1: '3♠ 4♠ 6♠ 7♣ 8♣ 9♦ J♦ 3♦',
  2: '8♠ 9♠ 4♣ 5♣ Q♣ 6♦ 7♦ 4♦',
  3: '10♠ J♠ 3♣ 9♣ 8♦ 10♦ Q♦ 6♥',
};

const LESSONS = [
  {
    title: 'Teams and points',
    steps: [
      { kind: 'say', setup: () => mk({ hands: { 0: '3♠ 5♠ K♠ 10♥ 7♣ K♣ 5♦ 10♦', ...filler } }),
        text: '<b>Welcome!</b> Tractor (拖拉机) is played by two teams of two. You sit at the bottom, and <b>Mei</b> across the table is your partner. <b>Jun</b> and <b>Lin</b> are the other team.' },
      { kind: 'say', text: 'You play in <b>tricks</b>. One player leads, everyone else plays the same number of cards, and the strongest play wins all of them.' },
      { kind: 'say', text: 'Only three ranks score points: every 5 is worth 5 [[5♠]], every 10 is worth 10 [[10♦]], and every King is worth 10 [[K♣]]. Your hand has 50 points in it right now. With 3 decks there are 300 points in all.' },
      { kind: 'say', text: 'Each hand, one team are the <b>dealers</b> and defend. The other team <b>attacks</b>: they need to win tricks holding at least <b>120 points</b>. Right now you and Mei are attacking, and the meter in the top right counts your points.' },
      { kind: 'say', text: 'Win a hand and your team goes up a <b>level</b>: 2, 3, 4… up to Ace. The chips at the top show each team’s level. The first team to win a hand on Ace wins the game.' },
    ],
  },
  {
    title: 'Trump cards',
    steps: [
      { kind: 'say', setup: () => mk({ hands: { 0: 'A♠ 7♠ 2♣ K♣ 9♦ 6♦ 4♥ Q♥ 2♥ SJ', ...filler } }),
        text: 'Every hand has a <b>level</b> and a <b>trump suit</b>. The level is the rank the dealers are on. Here it’s <b>2</b>, and trump is <b>hearts ♥</b>: see the red seal in the top left.' },
      { kind: 'say', text: 'A trump card beats any card of any other suit. The trumps are both jokers, <b>all the 2s</b> in every suit, and all the hearts.' },
      { kind: 'say', text: 'From high to low: big joker [[BJ]], small joker [[SJ]], the 2 of the trump suit [[2♥]], the other 2s [[2♠ 2♣ 2♦]], then [[A♥ K♥ Q♥]] and on down. In your hand, trumps sit together on the right with a gold bar along the bottom.' },
      { kind: 'select', text: 'Your turn: tap <b>every trump card</b> in your hand, then tap <b>Check</b>.', hint: 'SJ 2♥ 2♣ Q♥ 4♥',
        check: (sel, G) => {
          const x = T.ctx(G);
          const trumps = G.hands[0].filter((c) => T.isTrump(c, x));
          const wrong = sel.filter((c) => !T.isTrump(c, x));
          if (wrong.length) return `${wrong.map(T.cardText).join(', ')} ${wrong.length > 1 ? "aren't" : "isn't"} trump. Only jokers, 2s and hearts are.`;
          if (sel.length < trumps.length) return `You found ${sel.length} of ${trumps.length}. Remember every 2 is trump, whatever its suit.`;
          return null;
        },
        after: 'Exactly right. The [[2♣]] is trump even though it’s a club, because 2 is the level.' },
    ],
  },
  {
    title: 'Leading and following',
    steps: [
      { kind: 'say', setup: () => mk({ leader: 0, hands: { 0: 'A♠ 8♠ 4♠ K♣ 6♣ 9♦ 3♥', 1: '6♠ J♠ 7♣ 8♦ 4♦ 5♥ 9♥', 2: '10♠ 3♣ Q♦ 7♦ 6♥ 8♥ J♥', 3: '3♠ 9♠ 4♣ 5♣ K♦ 10♥ 7♥' } }),
        text: 'Whoever <b>leads</b> chooses what to play. Everyone else has to <b>follow suit</b>: play the suit that was led, if they have any of it.' },
      { kind: 'play', text: 'It’s your lead. An Ace is the highest card in its suit, so lead your [[A♠]].', hint: 'A♠',
        check: (cards, G) => (same(cards, G.hands[0], 'A♠') ? null : 'For this lesson, lead your A♠.'),
        script: { 1: '6♠', 2: '10♠', 3: '3♠' },
        after: 'You won the trick! Mei could see your Ace would win, so she played her [[10♠]]: 10 points for your team. Giving points to a partner who’s winning is a big part of the game.' },
      { kind: 'play', setup: () => mk({ leader: 1, hands: { 0: 'K♣ 5♣ 3♣ A♦ 7♦ 6♥', 1: '9♣ 4♠ 8♠ 6♦ J♥ 5♥', 2: '4♣ 9♠ Q♠ 3♦ 7♥ 8♥', 3: 'A♣ J♣ 5♠ 10♦ 9♥ K♥' } }),
        text: 'This time Jun leads. Watch Jun, Mei and Lin play.',
        turnText: 'Lin’s [[A♣]] is winning and you can’t beat it. You still have to play a club, so play your lowest, [[3♣]], and keep your [[K♣]] and [[5♣]] (15 points) away from them.',
        hint: '3♣', script: { 1: '9♣', 2: '4♣', 3: 'A♣' },
        check: (cards, G) => {
          if (same(cards, G.hands[0], '3♣')) return null;
          if (cards.length === 1 && cards[0].s === 2) return 'That would hand Lin’s team points. Play your 3♣ instead.';
          return 'You still have clubs, so you have to play one: try your 3♣.';
        },
        after: 'Lin takes the trick, but there are no points in it. Playing low when an opponent is winning matters just as much as winning.' },
    ],
  },
  {
    title: 'Pairs, triples and tractors',
    steps: [
      { kind: 'say', setup: () => mk({ leader: 0, hands: { 0: '7♦ 7♦ 8♦ 8♦ A♣ 4♣ J♠ 6♥ Q♠ Q♠', 1: '3♦ 3♦ 9♦ Q♦ 5♣ 8♠ 9♥ 3♠', 2: '10♦ 10♦ 5♦ 4♦ 6♣ 7♠ 8♥ 9♠', 3: 'K♦ J♦ 6♦ 6♦ 3♣ 10♠ 5♥ 4♠' } }),
        text: 'Identical cards (same rank <i>and</i> suit) make combinations: a <b>pair</b> [[Q♠ Q♠]], and with 3 decks even a <b>triple</b> [[J♣ J♣ J♣]].' },
      { kind: 'say', text: 'A <b>tractor</b> is two or more back-to-back pairs (or triples) in one suit, like [[7♦ 7♦ 8♦ 8♦]]. The level rank is skipped, so if the level were 9, [[8♠ 8♠ 10♠ 10♠]] would count too.' },
      { kind: 'play', text: 'Lead your tractor: select all four diamonds and tap <b>Play</b>.', hint: '7♦ 7♦ 8♦ 8♦',
        check: (cards, G) => (same(cards, G.hands[0], '7♦ 7♦ 8♦ 8♦') ? null : 'Select the four diamonds: 7♦ 7♦ 8♦ 8♦.'),
        script: { 1: '3♦ 3♦ 9♦ Q♦', 2: '10♦ 10♦ 5♦ 4♦', 3: 'K♦ J♦ 6♦ 6♦' },
        after: 'Nobody else had a tractor, so yours won, even over Lin’s [[K♦]]. Everyone had to play 4 diamonds and include any diamond pairs they held. Mei slipped in her 10s and 5: 35 points for your team.' },
      { kind: 'say', text: 'Your table’s <b>house rule</b>: when someone leads a pair, you never have to break up a three-of-a-kind to match it. You can keep the triple and play two other cards of that suit.' },
    ],
  },
  {
    title: 'Out of a suit? Trump it',
    steps: [
      { kind: 'play', setup: () => mk({ leader: 3, hands: { 0: '6♥ 9♥ A♠ 5♠ 8♦ 9♦', 1: '4♣ 7♣ Q♠ 3♦ 10♥ 7♠', 2: '8♣ 6♣ K♠ J♦ 3♥ 4♠', 3: 'K♣ 9♣ 7♠ 5♦ Q♥ 8♠' } }),
        text: 'Lin leads first this time. Watch.',
        turnText: 'Lin led the [[K♣]], worth 10. You have no clubs, so you can play anything, and <b>any trump beats a club</b>. Trump it with your [[6♥]].',
        hint: '6♥', script: { 3: 'K♣', 1: '4♣', 2: '8♣' },
        check: (cards, G) => {
          const x = T.ctx(G);
          if (cards.length === 1 && T.isTrump(cards[0], x)) return null;
          return 'That can’t beat the K♣. Play a trump (a heart): your 6♥.';
        },
        after: 'Your trump took Lin’s King: 10 points. Running out of a suit lets you trump it, which is why good players keep track of who’s out of what. In a real game the <b>Played</b> button helps.' },
    ],
  },
  {
    title: 'The kitty',
    steps: [
      { kind: 'say', setup: () => mk({ dealer: 0, phase: 'bury', hands: { 0: 'A♠ K♠ 9♠ 6♣ 3♣ 8♦ 7♦ 4♦ Q♥ 5♥ 2♥ SJ', 1: '3♠ 4♠ 6♠ 7♣ 8♣ 9♦ J♦ 3♦ 6♥ 7♥ 8♥ 9♥', 2: '8♠ 9♠ 4♣ 5♣ Q♣ 6♦ 7♦ 4♦ J♥ Q♥ 3♥ 4♥', 3: '10♠ J♠ 3♣ 9♣ 8♦ 10♦ Q♦ 6♥ K♥ A♥ 10♥ 5♥' }, kitty: '3♠ 4♠ 10♣ 5♦ 9♥ J♣' }),
        text: 'After the deal there are 6 cards left over: the <b>kitty</b>. The dealer picks them up, then buries any 6 cards face down.' },
      { kind: 'say', text: 'In the first hand, whoever shows a level card to name trump becomes the dealer. After that (your table’s rule), the dealer picks up first, then the kitty goes around the table: anyone can beat the last call to take it and bury 6 of their own. More level cards beat fewer, and between two pairs or two triples the higher suit wins: diamonds, clubs, hearts, spades, then jokers.' },
      { kind: 'bury', text: 'You’re the dealer and just picked up the 6 cards with gold dots. Choose 6 cards to bury and tap <b>Bury 6</b>. Good choices: low cards with no points, from short suits you’d like to empty.', hint: '3♠ 4♠ 3♣ 6♣ 4♦ 7♦',
        after: (G) => {
          const p = T.sumPts(G.buried);
          return p
            ? `You buried ${p} points. If the attackers win the very last trick, they score the kitty’s points ×2 or more, so dealers usually avoid burying 5s, 10s and Kings.`
            : 'Nice: no points buried. If the attackers win the very last trick, they score whatever points are in the kitty ×2 or more.';
        } },
    ],
  },
  {
    title: 'Throwing a whole suit',
    steps: [
      { kind: 'say', setup: () => mk({ leader: 0, hands: { 0: 'A♠ A♠ K♠ Q♠ 7♦ 4♥ 6♣', 1: '9♠ 3♠ 5♠ 8♣ J♦ 6♥ 4♣', 2: '10♠ J♠ 6♠ 7♠ 9♦ Q♣ 5♥', 3: '4♠ 8♠ 3♦ K♦ 7♣ 10♥ 9♣' } }),
        text: 'Sometimes you know nobody can beat your cards in a suit, for example after watching the higher cards get played. Then you can <b>throw</b> (甩牌): lead several combinations of one suit at once.' },
      { kind: 'play', text: 'No one else holds an A♠ or K♠ here. Select all four spades [[A♠ A♠ K♠ Q♠]] and tap <b>Throw 4</b>.', hint: 'A♠ A♠ K♠ Q♠',
        check: (cards, G) => (same(cards, G.hands[0], 'A♠ A♠ K♠ Q♠') ? null : 'Select all four spades: A♠ A♠ K♠ Q♠.'),
        after: 'All four went through together. If anyone could have beaten even one piece, the throw would fail and you’d play only the smallest piece they could beat.' },
    ],
  },
  {
    title: 'Scoring the hand',
    steps: [
      { kind: 'say', setup: () => mk({ hands: { 0: '5♠ 10♠ K♠ 5♥ J♣ J♣ 9♦', ...filler } }),
        text: 'At the end of a hand the attackers add up their points. <b>120 or more</b> takes the deal, and they also go up a level at 180, 240 and 300.' },
      { kind: 'say', text: 'If they fall short, the dealers go up: 1 level for 60–115, 2 levels for 5–55, and 3 levels for a shutout.' },
      { kind: 'say', text: '<b>Last-trick bonus:</b> if the attackers win the very last trick, the kitty’s points count ×2 for a single, ×4 for a pair, ×6 for a triple and ×8 for a tractor. Strong players save trumps for the end.' },
      { kind: 'say', text: '<b>Your table’s level rules:</b> no team can skip 2, J or A. On 2 or J you only move up by winning a hand as the dealers on that level, however many points you score attacking. And if the point team is on J, misses 120, and the dealers win the last trick with Jacks [[J♣ J♣]], the point team drops all the way back to 2.' },
      { kind: 'say', final: true, text: 'That’s the whole game! <b>Coach tips</b> are on for your next game: on each turn the coach suggests a play and explains why. You can turn them off in the Menu.' },
    ],
  },
];

const API = { LESSONS, mk, pick, same, parse };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TUT = API;
})(this);
