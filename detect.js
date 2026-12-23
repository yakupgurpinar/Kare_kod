// Kart okuyucu: tek görüntüdeki bütün kareli kartları bulur, kart numarasını ve üstteki şıkkı döndürür.
// Hem sayfada (kart çizimi için) hem Web Worker içinde (okuma için) çalışır.
// Desen: ArUco 5x5, 1000 kart; her kart 7 karakterlik onaltılık kod (25 bit, satır satır, 1 = beyaz).
const CODES = "145b2bc01c06e61af0edd10395f71aeb5241d4082d0d3d7ec0e2146b10d61321313fa513cee031a2dac01e62b1105e71661fcfca8051e37f097a7580bea26f0f64dc41061de812dda75150e44016b0ca10ba12de19cd0231a599721c3ce8b022424603b9672024223b027376e0368873040d0ce04aaac804643ba07a6fea0998aac082d10109aad1d0863c720ad28250a52f9e0d849f70c309d90da7e310e9627a0e9b9970f948060f591250f6b7d711b58e411ad27911e380b116944512ffb4a158cb8d15987f01422fdf14e1227156df22173dbf1164c93c17cbb861880a8719147dd184eb8a18d85ad1b2cda91babd731e9d4321e765280f5740a1b11a53018ce6502ab219098e9810a8061c141a158185314c196d12c1fad3a200922b5019bce000b547c002c76f0132289012d2a700c4b430067bc500faa0d01f1f54038e8790323b2302c364702da51b02e9d8d027c56203efdf50521ee00448efd0542f81055f6c9047e00804f9bf8046d55805ef65e069218806013ad068bc21072a5d006400e206dce3a0891409089d9fd08a3ee508a952a08c277d09d061208ee53309f04fb0b86f1b0b1faee0a36ff00b275f60b533320a603e10a798cf0a6dc020b64b5f0bfab990cacc850cb8f5e0cc6ea20ce198b0e12cbb0f8c7010f357520e47a8c0e7cb651084d18113e20210d5dd311447f31286ae31388a3612a3f4912d1b2012e4d6e1366ece1378dc114134dd148a50d151610b15b368415fe0b11605cc71601e30179d56517d889916705f4166b07917e8bdc17eac6718875e0199d30618a660119a44c718c111518d287e195dd0919f4e25196c3c51a005d21b96e8c1b317091b39d641a532811a5a22e1bcb4dd1b48e851b678201b71f921d031c71ca38de1c35c711db72f71d3c0641d6ba181dff33a1f022021f00fa61ec04411ec36bf1fd6bda1f466711f495831ee5ee11efd5f91fe31291f746bc0d1705e1321e17133b04d1c8be1d03a20dd055826106882c706f80e907e6b970ad40980ae70730cd31700e74a2e0fe59fb1168fd214b872e15353d616a336e165b53318983e8195723c1b0df471bf1b1c1cacd1f1da8e351e0cf0d00853dd000468f00145f6009919c001a5c3018141e011178c0190cb600b03fa002e23c003842b003cee2012537e01a203701a0a3001bda5f01acdbc013e4ec005a105004c59200de75200dde4601c7c2401535bb014c2db015fea200fcce5017340201fa11c01e932601feef60213cc1020a3da028f5bd0390a7d03846d00318e6802bf7050229d2703341d50243098025475c03d587803d92d803dd347034edb00276c0f02e8d7803e2af203646fa0377f2403f2d3503691d604019fa0402eac0500333058646f04b19cc0423d1805afad2053809204d624004d0039045683404c548904d56b204d930805460c505c655a0467e0304706a004ec85d04fa96105f74590564d75060171a0684d250610432060f65907970770784c1f071d3b807981ee071eea90620b6906b71fd06b65a7073379d072da5c07bc107073e9a0073fe400738f1106c1e480643daa06d7fa306c8dd60745b50075277606f2b5a06e092606741b106e874e067f4b807f06dc07ed6c0081c39a09921d409134d30997dee091d715091a60f098b531082482709a17f0092b77b08d1aca0856ad708cb90608de8ce08cf376095473b09c829d09c978408713a708f5591086762608e94d309e2dd709e8b400a122d90a821760a0b49b0a0e5a80a9d5e30b013870b8b2f20b0d6360a269ed0ab52ed0ab2f6f0aa90870a396380b2ced30b2af360ad41570a498b00acae890bc02700b403fe0b46a270bc3baf0bd248d0b4d9440ae720a0af73dc0a636590af0c100af663f0af5efa0a7e1d60b63dd80be0d4d0be5caf0b6b3800b7bafb0b69c5e0bedf130b6c7b40c040490c94e3d0c0a8a90d14cce0d9d7790d28d9b0dbe7530dabc3e0cc40c60cdb6a70c5ae210d54aa90dc5c530ce6d240cf89940c6a6450d677890de2ca10d6b04b0dec7ab0e181f10e9afa00e256dd0e2f2370e285a40e2c7fa0ebfcf50fb31180fb73ee0fa27270f28ece0fbbf860f3dea50e4016c0ec89310ecf4840fc176b0e675c30ef16770eebbd40fe98010f6ebc10ffc5741016087101787a10064b0100b835109f648100ffeb1105b8b11133c1110332a10a3b8f103770e103c2c110afc43103e5241127ad9112c96511ba83d112bda3114095811d902c11de5f9106171210e56da10e8a62106d8f110fdc1a117625711723b0116b2cc11fcaaa11fe6cb128342a121c34e1208ffe13979aa13125e8138a75113186d6130e47f12227aa12b7ff612a8a2d12bddb013bac0813ac4e012d5f9c12d743112db27b13c425c1357308135029f134766d13d864a1272a5012e645d12fa7301373b4713e39e013e66a5137f59413ff528140799714950d214167ea148d57e140b6f1150d1311599a6d159b8f3142924614287b215b61a2153363915315af15aa8d515bd6a314c3b1c14cb8cd15d7848155566015d99b0155db7615dc79b14e6c11147d9ca147833714ff47415f4ad315f917b15fdf48156cfec16838a41687e89169e194170305a1797f111711c09178f0511719087179e67916a26181627ed4162caf716397da16384cf162b5e516bdc3f17320e11734681172f0b4173ef9616c0a03165ff84164f62a164dcb517d6be71754f42174e415166608016f6a6916ed29816f8b82166afbc176a9f617794d9177f7c317fed0d1885af8190386819887cb18a6b5d183258018a47ee1833ffc182a8c2182af041838e6f19319df19be0de192becf192efe219bc52b18d7e0f18d7f7018db793194631019dbc5b18ef059197569719e877e1a15cad1a0e6661b029301b8c13f1aaeab01a3c1ae1abf7621abb4e91ba78e91bb2eda1b236621b2c54c1a556f91a58bd81a594d41a4d7ac1bd36681bd253c1b4c1b11ae73651aebe4c1be02831bef21f1b7eee81c0869f1c18dc61d8717b1d8a3fa1cb1a481ca0af31c29df01caafb91c3efe51c50a9a1c430341c457961cdd8041ccc5021d44c801d5c1881d4e5291c6227f1ce17cd1c6c9e31cff5c51c7b7e61df0ec41debae01d6cc1c1de94781e164431e15e9e1e93e791e1ea081e1e4f01f068c61f9b71e1f9fc9b1fb608b1fa67d61f389b31e447231eda5f71fddfa71e760751ef149b1e71f3b1efe44e1ff7b0b1fe4d8b1f7c0c21ffb834033f0c7152ba3f0017091001d9c2010c2cc011e906019f13a011807d002738000250140037d6701b00aa01b5ec700d6bd8005326d00d6d1e00cfa81004e4d100d97db01c1e7a01dab96006fa4f007d31e00ff53f016982002172af0202c52020c5170313b6c030da01038ec54030bfc9038842c0227952023307302a74c602a24eb02bbd4402ad43103ba25003ae32902473170240b3002c053103468ff03db9df03ce0e6034872a034fc3702f5b8402633bd03751270372693037a03603e85b7041735404989740515a0a05846c90581d35058a20704b8b9f04b91a7042efd10451bb504415dc05d0c580556c5f04e785a04f3a9404f360f046af080469c8705f5773061605d06050f4069fb41079ad12070fd6c06200da0622fb70634eef07b001507bc53a06cd4ef06d8f7d07d765207cd13407cbe05074ad9d07cbff80677358066a95c07e33400775ac3076e05f077d675080a6b4083302c0831f6208bb24308bd6020933aa4084709f0954d470958a5509590e608f698d08726ba086f0ea09e755f09f0e8909f0fbe09f89bd0a83e8e0a03f280b922860b17bdf0b9ba0f0b8ccb10b9b6650aa8ba80a2887c0a3cfcc0b2174e0bb74710bb4c6f0b3f32a0bbffd80a53a740ac752e0a4c6440a596630b517990a642d40afea220bfb8420c118380c145ab0c1bc0b0d898dc0d0a4180ca774e0c355d40cae2dd0caf8b30d3065d0db88180dba4290c52d4b0c4ea4d0c4c9ad0c4b7b90dc66050dcb5120c7a3a80c697030d671230d6f4540e870660e00c580e9551b0e8991e0f96f4e0f0062d0f98f8d0eb6c090e3fcca0e29f350f240ee0faf39a0fa86b80fafe760ecaa100f5318e0fc27800fcbcb30e649080e65c4f0e716a91080844101d05c101da601186ac0118f1e1111850110234c91024d4610b3519112262f104124a1056f9311d737f1153fd811dc9c410e41d010f9ac110e8f5911614b6116b97d11fab68116ec52128675e120aa911387c4e1312f3e130b12112b6c3e122806e13b670013283131255a4c124cbc9124df1b12cbd32134169a135ba22127ed3913e697b13ea01214132371481fd41401ea715004d3158379b1590e9a158ed9014a894e143e8b81533b521530ffe1528ec514d02e514df359145884c1546acb15550cc155911e14edd2915e08491608258161a1c6161db03169cfd817141d91717879162cdc117a621517a7f751737db816475e116d9f5217447c516e495716e53f61675c1016ead9517f51e817f282517ef4811890b901801c13180e1fc198e82218210b51825f0518246f018c69b718d49e9185c8321863a46187e58918ebfbe196cb7a1978e1f19fed721a8a9de1a9f7b81b9d0a81ab632c1a33e0f1a2bafd1b3490d1ba12611b368731bb56d31b396841a4421a1ac92081a5b1b61b47e8b1b4fbb41b5a7cc1a6677a1afc3db1b78af41c100771c19ed31c88e611d03aad1d1e6911d1fd5e1d9cf3e1c279a91cb98d51d35f341c601da1cf621c1c780fc1d719461d73edb1de82161df85861e150401e833a61e90b7f1e0d5981e0f6d71e9f7541f98c5e1f0de201f8fef11e357b21eaa31f1e3f14d1e2ac301fb09881f31ae51fa1eab1e538df1ed10311ec0f8a1e483ae1ede2361e5cd971f5aa411fc87d21e7f71c1ff77b41f7921d";
const codeBits = id => { const v = parseInt(CODES.substr(id * 7, 7), 16), b = []; for (let i = 24; i >= 0; i--) b.push(v >> i & 1); return b; };
const pop = v => { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); return (v + (v >>> 4) & 0x0f0f0f0f) * 0x01010101 >>> 24; };

class Detector {
  constructor() { this.n = 0; this.allowed = null; }
  // ids: yalnızca bu kart numaraları aranır; başka sınıfın kartı karışmaz
  setIds(ids) { this.ids = ids; this.table = ids.map(id => parseInt(CODES.substr(id * 7, 7), 16)); }
  size(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    this.gray = new Uint8Array(w * h); this.bin = new Uint8Array(w * h);
    this.sum = new Uint32Array((w + 1) * (h + 1));
  }
  // rgba -> [{id, side(0-3 = üstteki A-D), q:[4 köşe], err, amb}]
  run(rgba, w, h, wins) {
    this.size(w, h);
    const { gray, sum } = this, W = w + 1;
    for (let y = 0, i = 0, p = 0; y < h; y++) {
      let row = 0, s = (y + 1) * W + 1;
      for (let x = 0; x < w; x++, i++, p += 4, s++) {
        const g = rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29 >> 8;
        gray[i] = g; row += g; sum[s] = sum[s - W] + row;
      }
    }
    const found = new Map();
    for (const f of wins) {
      this.threshold(Math.max(5, Math.round(Math.max(w, h) * f)));
      for (const m of this.scan()) { const o = found.get(m.id); if (!o || m.err < o.err) found.set(m.id, m); }
    }
    return [...found.values()];
  }
  threshold(r) {
    const { w, h, gray, bin, sum } = this, W = w + 1;
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r) * W, y1 = Math.min(h, y + r + 1) * W, hh = (y1 - y0) / W;
      for (let x = 0, i = y * w; x < w; x++, i++) {
        const x0 = x > r ? x - r : 0, x1 = x + r + 1 < w ? x + r + 1 : w;
        const mean = (sum[y1 + x1] - sum[y0 + x1] - sum[y1 + x0] + sum[y0 + x0]) / (hh * (x1 - x0));
        bin[i] = gray[i] < mean - 6 ? 1 : 0;
      }
    }
    for (let x = 0; x < w; x++) bin[x] = bin[(h - 1) * w + x] = 0;
    for (let y = 0; y < h; y++) bin[y * w] = bin[y * w + w - 1] = 0;
  }
  // Koyu bölgelerin dış sınırını izler; bin: 1 koyu, 2 izlenmiş sınır
  scan() {
    const { w, h, bin } = this, out = [], max = 4 * (w + h);
    const D = [1, 1 + w, w, w - 1, -1, -1 - w, -w, 1 - w];
    const cx = this.cx || (this.cx = new Int32Array(65536)), cy = this.cy || (this.cy = new Int32Array(65536));
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
      if (bin[i] !== 1 || bin[i - 1]) continue;
      let n = 0, p = i, d = 7, first = -1, area = 0;
      for (;;) {
        let k = 0, q = 0, e = (d + 6) & 7; // önce geldiği yönün soluna bak
        for (; k < 8; k++, e = e + 1 & 7) if (bin[q = p + D[e]]) break;
        bin[p] = 2;
        if (k === 8) break;
        if (p === i && first === e && n > 1) break;
        if (first < 0) first = e;
        const py = p / w | 0, px = p - py * w;
        if (n < 65536) { cx[n] = px; cy[n] = py; }
        const qy = q / w | 0; area += px * qy - (q - qy * w) * py;
        if (++n > max) break;
        p = q; d = e;
      }
      if (n < 36 || n > 65535 || area < 160) continue; // area*2; saat yönü = dış sınır
      const c = this.quad(cx, cy, n); if (!c) continue;
      const m = this.decode(c); if (m) out.push(m);
    }
    return out;
  }
  quad(X, Y, n) {
    let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += X[i]; my += Y[i]; } mx /= n; my /= n;
    const far = (ax, ay) => { let b = -1, k = 0; for (let i = 0; i < n; i++) { const d = (X[i] - ax) ** 2 + (Y[i] - ay) ** 2; if (d > b) { b = d; k = i; } } return k; };
    const a = far(mx, my), c = far(X[a], Y[a]); if (a === c) return null;
    const side = (s, t) => { // s'den t'ye sınır boyunca doğruya en uzak nokta
      const ax = X[s], ay = Y[s], dx = X[t] - ax, dy = Y[t] - ay; let b = -1, k = s;
      for (let i = s; i !== t; i = i + 1 === n ? 0 : i + 1) { const d = Math.abs((X[i] - ax) * dy - (Y[i] - ay) * dx); if (d > b) { b = d; k = i; } }
      return k;
    };
    const K = [a, side(a, c), c, side(c, a)];
    const len = K.map((k, j) => Math.hypot(X[K[j + 1 & 3]] - X[k], Y[K[j + 1 & 3]] - Y[k]));
    const lo = Math.min(...len), hi = Math.max(...len);
    if (lo < 8 || hi > lo * 4) return null;
    const L = [];
    for (let j = 0; j < 4; j++) { // her kenara doğru oturt
      const s = K[j], cnt = (K[j + 1 & 3] - s + n) % n, skip = Math.max(1, cnt * .1 | 0);
      let N = 0, sx = 0, sy = 0, xx = 0, xy = 0, yy = 0;
      for (let t = skip; t <= cnt - skip; t++) { const i = (s + t) % n, x = X[i], y = Y[i]; N++; sx += x; sy += y; xx += x * x; xy += x * y; yy += y * y; }
      if (N < 3) return null;
      sx /= N; sy /= N; xx = xx / N - sx * sx; xy = xy / N - sx * sy; yy = yy / N - sy * sy;
      const th = Math.atan2(2 * xy, xx - yy) / 2; let nx = -Math.sin(th), ny = Math.cos(th);
      const rms = Math.sqrt(Math.max(0, nx * nx * xx + 2 * nx * ny * xy + ny * ny * yy));
      if (rms > .7 + len[j] * .025) return null;
      let o = nx * sx + ny * sy; if (nx * mx + ny * my > o) { nx = -nx; ny = -ny; o = -o; }
      L.push([nx, ny, o + .5]); // piksel merkezinden dış kenara yarım piksel
    }
    const q = [];
    for (let j = 0; j < 4; j++) {
      const [a1, b1, c1] = L[j + 3 & 3], [a2, b2, c2] = L[j], det = a1 * b2 - a2 * b1;
      if (Math.abs(det) < .2) return null;
      q.push([(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det]);
    }
    return q;
  }
  decode(q) {
    const { w, h, gray } = this;
    for (const p of q) if (p[0] < 1 || p[1] < 1 || p[0] > w - 2 || p[1] > h - 2) return null;
    // birim kare -> dörtgen
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, dt = dx1 * dy2 - dx2 * dy1;
    if (!dt) return null;
    const g = (sx * dy2 - dx2 * sy) / dt, k = (dx1 * sy - sx * dy1) / dt;
    const A = x1 - x0 + g * x1, B = x3 - x0 + k * x3, C = y1 - y0 + g * y1, E = y3 - y0 + k * y3;
    const at = (u, v) => {
      const z = g * u + k * v + 1, x = (A * u + B * v + x0) / z, y = (C * u + E * v + y0) / z, X = x | 0, Y = y | 0;
      if (X < 0 || Y < 0 || X >= w - 1 || Y >= h - 1) return 128;
      const fx = x - X, fy = y - Y, i = Y * w + X;
      return (gray[i] * (1 - fx) + gray[i + 1] * fx) * (1 - fy) + (gray[i + w] * (1 - fx) + gray[i + w + 1] * fx) * fy;
    };
    const v = new Float32Array(49); let lo = 255, hi = 0;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      let s = 2 * at((c + .5) / 7, (r + .5) / 7);
      s += at((c + .3) / 7, (r + .3) / 7) + at((c + .7) / 7, (r + .3) / 7) + at((c + .3) / 7, (r + .7) / 7) + at((c + .7) / 7, (r + .7) / 7);
      s /= 6; v[r * 7 + c] = s; if (s < lo) lo = s; if (s > hi) hi = s;
    }
    if (hi - lo < 24) return null;
    let t = (lo + hi) / 2;
    for (let it = 0; it < 4; it++) { let a = 0, an = 0, b = 0, bn = 0; for (const s of v) s < t ? (a += s, an++) : (b += s, bn++); if (!an || !bn) return null; t = (a / an + b / bn) / 2; }
    let bad = 0, bits = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const b = v[r * 7 + c] > t ? 1 : 0;
      if (r % 6 === 0 || c % 6 === 0) bad += b; else bits.push(b);
    }
    if (bad > 2) return null;
    let best = 9, id = -1, rot = 0;
    for (let r = 0; r < 4; r++) {
      let val = 0; for (const b of bits) val = val << 1 | b;
      for (let i = 0; i < this.table.length; i++) { const e = pop(val ^ this.table[i]); if (e < best) { best = e; id = this.ids[i]; rot = r; } }
      const n = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) n.push(bits[x * 5 + 4 - y]); // 90° sola çevir
      bits = n;
    }
    if (best > 1) return null;
    // q[rot] kartın kendi sol üst köşesi
    const c = [0, 1, 2, 3].map(j => q[rot + j & 3]);
    const ux = (c[0][0] + c[1][0] - c[2][0] - c[3][0]), uy = (c[0][1] + c[1][1] - c[2][1] - c[3][1]);
    const deg = Math.atan2(ux, -uy) * 180 / Math.PI; // kartın "A" kenarı dikeyden kaç derece sağa yatık
    const turn = Math.round(-deg / 90), off = Math.abs(-deg - turn * 90);
    return { id, side: (turn + 4) & 3, q: c, err: best, amb: off > 34 };
  }
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  const det = new Detector(), alt = [[.012], [.03]];
  onmessage = ({ data: m }) => {
    if (m.ids) { det.setIds(m.ids); return; }
    const t = performance.now();
    const r = det.run(new Uint8ClampedArray(m.buf), m.w, m.h, m.full ? [.006, .012, .03, .07] : alt[det.n++ & 1]);
    postMessage({ r, w: m.w, h: m.h, ms: performance.now() - t, tag: m.tag, buf: m.buf }, [m.buf]);
  };
}
if (typeof module !== 'undefined') module.exports = { Detector, codeBits, CODES };
