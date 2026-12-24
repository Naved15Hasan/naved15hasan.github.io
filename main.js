{
  const $ = id => document.getElementById(id);

  // 8-point forward NTT over the ML-DSA modulus (Gentleman-Sande, natural order in,
  // bit-reversed order out). 1753 is the 512th root of unity from FIPS 204.
  const Q = 8380417n;
  const pow = (b, e) => { let r = 1n; for (; e; e >>= 1n, b = b * b % Q) if (e & 1n) r = r * b % Q; return r; };
  const ROOT = pow(1753n, 64n);
  const N = 8, SPANS = [4, 2, 1];

  function ntt(input) {
    const a = input.map(BigInt);
    for (const span of SPANS)
      for (let i = 0; i < N; i++) if (!(i & span)) {
        const u = a[i], v = a[i + span];
        a[i] = (u + v) % Q;
        a[i + span] = (u - v + Q) * pow(ROOT, BigInt((i % span) * (4 / span))) % Q;
      }
    return a.map(Number);
  }

  const COLOURS = ['--red', '--blue', '--amber', '--green'];
  const x = [3, 1, 4, 1, 5, 9, 2, 6];
  let picked = null, focusBack = false;
  const box = $('ntt');

  // Which lanes carry the picked input at the start of each stage.
  function reach() {
    let lanes = new Set(picked === null ? x.keys() : [picked]);
    return SPANS.map(span => {
      const now = lanes;
      lanes = new Set([...now].flatMap(i => [i, i ^ span]));
      return now;
    });
  }

  function draw() {
    const w = box.clientWidth, small = w < 480;
    const gap = small ? 46 : 58, h = gap * N;
    const inW = 44, outW = 70, thick = small ? 6 : 10;
    const x0 = inW + 14, step = (w - outW - 14 - x0) / SPANS.length;
    const y = i => gap * (i + .5);
    const lit = reach(), out = ntt(x);
    const grey = [], colour = [];
    SPANS.forEach((span, s) => {
      const a = x0 + step * s, b = a + step;
      for (let i = 0; i < N; i++) for (const j of [i ^ span, i]) {
        const on = lit[s].has(i), bend = step * .2;
        (on ? colour : grey).push(`<path d="M${a} ${y(i)}H${a + bend}L${b - bend} ${y(j)}H${b}" stroke="var(${on ? COLOURS[i % 4] : '--off'})" stroke-width="${thick}"/>`);
      }
    });
    const dots = [0, 1, 2, 3].flatMap(s => x.map((_, i) => `<circle cx="${x0 + step * s}" cy="${y(i)}" r="${small ? 6 : 8}"/>`));
    const ins = x.map((v, i) => `<g role="button" tabindex="0" data-i="${i}" aria-label="Input ${i}, value ${v}. Press to change"><rect x="0" y="${y(i) - 22}" width="${inW}" height="44" rx="22"/><text x="${inW / 2}" y="${y(i) + 5}" text-anchor="middle">${v}</text></g>`);
    const outs = out.map((v, i) => `<text x="${w}" y="${y(i) + 5}" text-anchor="end">${v.toLocaleString('en-US')}</text>`);
    box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="group" aria-label="Butterfly network: eight inputs, three stages, eight outputs">${[...grey, ...colour, ...dots, ...ins, ...outs].join('')}</svg>`;
    if (focusBack) { box.querySelector(`[data-i="${picked}"]`).focus({ preventScroll: true }); focusBack = false; }
  }

  function press(e) {
    const g = e.target.closest('[data-i]');
    if (!g || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    picked = +g.dataset.i;
    x[picked] = x[picked] % 9 + 1;
    focusBack = true;
    draw();
  }
  box.addEventListener('click', press);
  box.addEventListener('keydown', press);
  let width = 0;
  const sized = new ResizeObserver(() => { if (box.clientWidth !== width) { width = box.clientWidth; draw(); } });
  sized.observe(box);

  // Cold-A board results, microseconds: mldsa-accelerator docs/bench/results.md, NUM_CTX=1.
  const latency = [
    ['ML-DSA-44', 44.9, 154.0, 47.6],
    ['ML-DSA-65', 78.6, 251.4, 82.8],
    ['ML-DSA-87', 139.2, 346.7, 145.5],
  ];
  $('lat').innerHTML = latency.map(([level, ...times]) => `<div><h4>${level}</h4>${
    ['KeyGen', 'Sign', 'Verify'].map((op, i) => `<div class="r"><span>${op}</span><span class="t"><i style="width:${times[i] / 346.7 * 78}%"></i>${times[i].toFixed(1)}</span></div>`).join('')}</div>`).join('');

  $('mods').innerHTML = Array.from({ length: 38 }, (_, i) => `<i${i < 28 ? ' class="ok"' : ''}></i>`).join('');

  // The third field marks the stages Hasan built; the others are his teammate's.
  $('pipe').innerHTML = [
    ['Parse', 'NAL units from the bitstream', false],
    ['Entropy decode', 'CAVLC', true],
    ['Transform', 'Inverse quantization and transform', true],
    ['Intra predict', 'From pixels in the same frame', false],
    ['Motion', 'Motion compensation from earlier frames', true],
    ['Deblock', 'In-loop filter', true],
    ['Store', 'Decoded picture buffer', true],
    ['Format', 'Output formatter', true],
  ].map(([name, what, mine]) => `<li${mine ? ' class="mine"' : ''}><b>${name}</b>${what}</li>`).join('');
}
