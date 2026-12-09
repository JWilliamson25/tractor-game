const T = require('./engine.js');
const { LESSONS, pick } = require('./lessons.js');
let G, fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
LESSONS.forEach((L, li) => {
  console.log(`Lesson ${li + 1}: ${L.title}`);
  L.steps.forEach((st, si) => {
    if (st.setup) G = st.setup();
    if (st.kind === 'select') {
      const sel = pick(G.hands[0], st.hint); ok(sel, 'hint not in hand');
      ok(st.check(sel, G) === null, 'select hint fails check: ' + st.check(sel, G));
      ok(st.check(sel.slice(1), G) !== null, 'partial selection should fail');
    }
    if (st.kind === 'bury') {
      const b = pick(G.hands[0], st.hint); ok(b && b.length === 6, 'bury hint');
      T.bury(G, b.map((c) => c.id)); console.log('  ', typeof st.after === 'function' ? st.after(G) : st.after);
      ok(G.hands[0].length === 12, 'hand after bury');
    }
    if (st.kind === 'play') {
      while (G.trick.plays.length < 4) {
        const s = T.turnSeat(G);
        let cards;
        if (s === 0) { cards = pick(G.hands[0], st.hint); ok(cards, 'hint missing'); ok(st.check(cards, G) === null, 'hint fails check'); }
        else cards = st.script && st.script[s] ? pick(G.hands[s], st.script[s]) : T.AI.play(G, s);
        ok(cards, `script for seat ${s} missing cards`);
        const v = T.checkPlay(G, s, cards); ok(v.ok, `seat ${s} illegal: ${v.msg}`);
        T.playCards(G, s, cards);
        ok(!G.throwFail, 'throw failed');
      }
      const w = T.resolveTrick(G);
      console.log(`   step ${si + 1}: winner ${T.NAMES[w]}, team points ${G.points}, phase ${G.phase}, cards left ${G.hands.map((h) => h.length)}`);
      ok(G.phase === 'play', 'hand ended inside a lesson');
    }
  });
});
console.log(fails ? `${fails} FAILURES` : 'all lessons pass');
