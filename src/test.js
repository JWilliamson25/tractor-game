const T = require('./engine.js');
let errors = 0;
function fail(m) { errors++; if (errors < 15) console.log('FAIL', m); }

// 1) fuzz: constructFollow is always legal, and a legal play always exists
for (let it = 0; it < 4000; it++) {
  const x = { level: Math.floor(Math.random() * 13), trump: Math.random() < 0.15 ? -1 : Math.floor(Math.random() * 4) };
  const deck = T.shuffle(T.makeDeck());
  const hand = deck.slice(0, 5 + Math.floor(Math.random() * 35));
  const other = deck.slice(60, 100);
  // build a random legal lead from `other`
  const bySuit = {};
  for (const c of other) { const s = T.esuit(c, x); (bySuit[s] = bySuit[s] || []).push(c); }
  const leads = [];
  for (const s in bySuit) for (const w of [1, 2, 3]) for (let k = 1; k <= 3; k++) { if (w === 1 && k > 1) continue; leads.push(...T.findUnits(bySuit[s], w, k, x)); }
  if (!leads.length) continue;
  let leadCards = leads[Math.floor(Math.random() * leads.length)];
  if (Math.random() < 0.35) { // random throw: several cards of one suit
    const su = T.esuit(leadCards[0], x);
    const pool = bySuit[su].filter(() => Math.random() < 0.5);
    if (pool.length >= 2) leadCards = pool;
  }
  const lead = T.leadDesc(leadCards, x);
  if (!lead) { fail('unit not classifiable'); continue; }
  if (lead.N > hand.length) continue;
  for (const key of [T.lowKey(x), T.pointsKey(x)]) {
    const p = T.constructFollow(hand, lead, x, key);
    const v = T.validateFollow(p, hand, lead, x);
    if (!v.ok) fail('construct illegal: ' + v.msg + ' lead ' + leadCards.map(T.cardText) + ' play ' + p.map(T.cardText));
  }
}
console.log('fuzz done, errors', errors);

// 1b) calling the kitty: pairs vs pairs and triples vs triples go by suit; singles don't
{
  const S = 0, H = 1, C = 2, D = 3;
  const call = (count, suit, joker) => ({ seat: 1, count, suit: joker ? -1 : suit, joker: joker || null });
  const ladder = [call(1, D), call(2, D), call(2, C), call(2, H), call(2, S), call(2, 0, 'SJ'), call(2, 0, 'BJ'),
    call(3, D), call(3, C), call(3, H), call(3, S), call(3, 0, 'SJ'), call(3, 0, 'BJ')];
  const deck = T.makeDeck(), level = 0;
  const cardsFor = (o) => deck.filter((c) => (o.joker ? c.s === 4 && c.r === (o.joker === 'BJ' ? 14 : 13) : c.s === o.suit && c.r === level)).slice(0, o.count);
  const canBeat = (o, cur) => T.declOptions({ level, decl: cur, hands: [cardsFor(o)] }, 0).length > 0;
  ladder.forEach((a, i) => ladder.forEach((b, j) => { if (canBeat(a, b) !== (i > j)) fail(`bid order ${i} vs ${j}`); }));
  for (const a of [S, H, C, D]) for (const b of [S, H, C, D]) if (canBeat(call(1, a), call(1, b))) fail('single beat single');
  // holding a triple of a higher suit against a pair: both sizes are offered
  const both = T.declOptions({ level, decl: call(2, D), hands: [cardsFor(call(3, S))] }, 0).map((o) => o.count).join();
  if (both !== '2,3') fail('pair and triple not both offered: ' + both);
  // in play, off-suit level cards are equal, so the first one played wins (with or without a trump suit)
  for (const trump of [-1, H]) for (const n of [1, 2, 3]) {
    const p = [D, S, C].map((s, i) => ({ seat: i, cards: cardsFor(call(n, s)) }));
    for (const plays of [p, p.slice().reverse()]) if (T.trickWinner(plays, { level, trump }) !== 0) fail('off-suit level cards not equal in play');
  }
}

// 1c) partner play: trump a partner's small card in a suit you're out of, and lead one for them
{
  const S = 0, H = 1, C = 2, D = 3; // hearts are trump, level 2
  const deck = T.makeDeck(), used = new Set();
  const take = (s, ...rs) => rs.map((r) => { const c = deck.find((q) => !used.has(q.id) && q.s === s && q.r === r); used.add(c.id); return c; });
  const table = (seat, hand, leader) => {
    const G = T.newGame();
    Object.assign(G, { phase: 'play', level: 0, trump: H, dealer: 0, burier: 0, decl: null, chaodi: false, buried: [], deck, trick: { leader, plays: [] },
      played: [], playedBy: [[], [], [], []], voids: [0, 1, 2, 3].map(() => [false, false, false, false, false]), points: 0 });
    const rest = T.shuffle(deck.filter((c) => !used.has(c.id)));
    G.hands = [0, 1, 2, 3].map((s) => (s === seat ? hand : rest.splice(0, hand.length)));
    return G;
  };
  for (const seat of [0, 1, 2, 3]) for (const who of ['AI', 'HARD']) for (const oppWins of [false, true]) for (const overRisk of [false, true]) {
    used.clear();
    const p = T.partnerOf(seat);
    const hand = [...take(H, 2, 3, 4, 5, 7), ...take(S, 1, 2, 4, 5, 6), ...take(C, 1, 2, 4, 5, 6)];
    const led = take(D, 2), next = take(D, oppWins ? 9 : 1);
    const G = table(seat, hand, p);
    G.trick.plays = [{ seat: p, cards: led }, { seat: (p + 1) % 4, cards: next }];
    G.voids[seat][D] = true; if (overRisk) G.voids[(seat + 1) % 4][D] = true;
    const c = who === 'HARD' ? T.HARD.play(G, seat, 5) : T.AI.play(G, seat);
    if (!T.isTrump(c[0], T.ctx(G))) fail(`${who} seat ${seat} did not trump partner's small card: ${T.cardText(c[0])}`);
  }
  for (const seat of [0, 1, 2, 3]) for (const who of ['AI', 'HARD']) {
    used.clear();
    const hand = [...take(H, 2, 3, 7), ...take(S, 1, 2, 4, 5, 6, 7), ...take(D, 1, 2, 4, 5, 7, 9)];
    const G = table(seat, hand, seat);
    G.voids[T.partnerOf(seat)][D] = true;
    const c = who === 'HARD' ? T.HARD.play(G, seat, 5) : T.AI.play(G, seat);
    if (c.length !== 1 || c[0].s !== D || T.pts(c[0])) fail(`${who} seat ${seat} did not lead small into partner's void: ${c.map(T.cardText)}`);
  }
}

// 2) full games, all computer players
const t0 = Date.now();
let throws = 0, throwFails = 0, chaodiHands = 0, chaodiBids = 0;
let games = 0, hands = 0, swaps = 0, ptsSum = 0, maxHands = 0;
const levelWins = [0, 0];
let carry = 0;
function play(G) {
  let guard = 0;
  while (G.phase !== 'gameOver' && guard++ < 200) {
    while (!T.dealRound(G)) {
      if (!G.chaodi) for (const s of [0, 1, 2, 3]) { const o = T.AI.declare(G, s, false); if (o) T.declare(G, o); }
    }
    T.afterDeal(G);
    if (G.hands[G.dealer].length !== 45) fail('dealer not 45');
    let steps = 0;
    while (G.phase === 'bury' || G.phase === 'chaodi') {
      if (steps++ > 200) { fail('kitty round stuck'); break; }
      if (G.phase === 'bury') {
        if (G.hands[G.burier].length !== 45) fail('burier not 45');
        if (G.cd && G.cd.dealerOpen) { const o = T.AI.dealerShow(G); if (o) T.declare(G, o); }
        T.bury(G, T.AI.bury(G));
      } else { const s = G.cd.turn; T.chaodiAct(G, s, T.AI.chaodi(G, s)); }
    }
    if (G.chaodi) { chaodiHands++; chaodiBids += G.cd.log.filter((l) => l.bid).length; }
    if (G.hands.some((h) => h.length !== 39)) fail('hands not 39');
    while (G.phase === 'play') {
      const s = T.turnSeat(G);
      const cards = T.AI.play(G, s);
      const v = T.checkPlay(G, s, cards);
      if (!v.ok) { fail('AI illegal: ' + v.msg); break; }
      if (!G.trick.plays.length && !T.classify(cards, T.ctx(G))) throws++;
      if (T.playCards(G, s, cards)) T.resolveTrick(G);
      if (G.throwFail) throwFails++;
    }
    hands++; ptsSum += G.result.points; if (G.result.swap) swaps++;
    // points sanity: total captured w/o bonus <= 300
    if (G.result.points - G.result.bonus > 300) fail('too many points');
    if (G.phase === 'handEnd') T.nextHand(G);
  }
}
for (let g = 0; g < 150; g++) {
  const G = T.newGame();
  play(G);
  if (G.phase !== 'gameOver') fail('game did not end');
  else {
    games++; levelWins[G.winner]++; maxHands = Math.max(maxHands, G.handNo);
    // next game: winners back to 2 and dealing, losers keep their level
    const w = G.winner, keep = G.levels[1 - w];
    T.nextGame(G);
    if (G.levels[w] !== 0 || G.levels[1 - w] !== keep) fail('wrong levels after an Ace win');
    if (G.level !== 0 || T.team(G.dealer) !== w || G.winner !== null || G.phase !== 'deal' || G.handNo !== 1) fail('next game not set up');
    if (carry++ < 40) { play(G); if (G.phase !== 'gameOver') fail('follow-on game did not end'); }
  }
}
console.log({ games, hands, avgHands: (hands / games).toFixed(1), maxHands, swapRate: (swaps / hands).toFixed(2), avgPts: (ptsSum / hands).toFixed(0), levelWins, throws, throwFails, bidsPerHand: (chaodiBids / chaodiHands).toFixed(2), ms: Date.now() - t0, errors });
