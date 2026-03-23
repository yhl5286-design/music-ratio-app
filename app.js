// ============================================================
// 소리 탐험대 - app.js
// ============================================================

class AudioEngine {
  constructor() { this.ctx = null; }
  _e() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  play(freq, dur = 0.8, wave = 'triangle') {
    this._e(); const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = wave; o.frequency.setValueAtTime(freq, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.4, t + 0.03);
    g.gain.linearRampToValueAtTime(0.25, t + 0.15);
    g.gain.setValueAtTime(0.25, t + dur - 0.2);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  playTwo(f1, f2, dur = 1.2) { this.play(f1, dur, 'sine'); this.play(f2, dur, 'sine'); }
  async seq(freqs, gap = 0.35) {
    for (const f of freqs) { this.play(f, 0.6); await new Promise(r => setTimeout(r, gap * 1000)); }
  }
  // Water pouring sound
  playWaterPour(dur = 0.4) {
    this._e();
    const c = this.ctx, t = c.currentTime;
    const sr = c.sampleRate;
    const bufSize = Math.floor(sr * dur);
    const buf = c.createBuffer(1, bufSize, sr);
    const data = buf.getChannelData(0);

    const dripRate = 20;
    const dripSamples = Math.floor(sr / dripRate);

    for (let i = 0; i < bufSize; i++) {
      const p = i / bufSize;
      const dripPhase = (i % dripSamples) / dripSamples;
      const dripFreq = 1500 + Math.sin(i * 0.0005) * 500;
      const dripEnv = Math.exp(-dripPhase * 10);
      const dripTone = Math.sin(2 * Math.PI * dripFreq * dripPhase / dripRate) * dripEnv;
      const noise = (Math.random() * 2 - 1) * 0.1;
      const env = (1 - p) * (1 - p);
      data[i] = (dripTone * 0.4 + noise) * env;
    }

    const src = c.createBufferSource(); src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 1.5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.3, t); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t); src.stop(t + dur + 0.05);
  }

  // 정답 효과음: 도미솔도 (딩동댕동)
  playClap() {
    this._e();
    const c = this.ctx, t = c.currentTime;
    const notes = [523.25, 659.26, 783.99, 1046.50];
    const gap = 0.15;
    notes.forEach((freq, i) => {
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(freq, t + i * gap);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t + i * gap);
      g.gain.linearRampToValueAtTime(0.35, t + i * gap + 0.02);
      g.gain.setValueAtTime(0.35, t + i * gap + 0.1);
      g.gain.linearRampToValueAtTime(0, t + i * gap + 0.25);
      o.connect(g); g.connect(c.destination);
      o.start(t + i * gap); o.stop(t + i * gap + 0.3);
    });
  }

  // 오답 효과음: 베토벤 운명 따따따딴~
  playWrong() {
    this._e();
    const c = this.ctx, t = c.currentTime;
    const short = 0.12, longD = 0.5;
    const gap = 0.18;
    const pattern = [
      { freq: 392, start: 0, dur: short },
      { freq: 392, start: gap, dur: short },
      { freq: 392, start: gap * 2, dur: short },
      { freq: 311.13, start: gap * 3, dur: longD },
    ];
    pattern.forEach(n => {
      const o = c.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(n.freq, t + n.start);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t + n.start);
      g.gain.linearRampToValueAtTime(0.35, t + n.start + 0.02);
      g.gain.setValueAtTime(0.35, t + n.start + n.dur * 0.7);
      g.gain.linearRampToValueAtTime(0, t + n.start + n.dur);
      o.connect(g); g.connect(c.destination);
      o.start(t + n.start); o.stop(t + n.start + n.dur + 0.05);
    });
  }
}

// === Constants ===
const C4 = 261.63;

// Real cup frequencies: tapping a glass with water
// Empty glass vibrates fast (high pitch ~880Hz). Adding water lowers pitch.
// Each 1/8 fill lowers pitch by roughly one scale step.
// We map 8 levels to actual musical frequencies (C6 down to C5 range for glass)
const CUP_FREQS = [
  1046.50, // level 0: empty = C6
   987.77, // level 1: B5
   880.00, // level 2: A5
   783.99, // level 3: G5
   698.46, // level 4: F5
   659.26, // level 5: E5
   587.33, // level 6: D5
   523.25, // level 7: C5
   0       // level 8: muted
];
// Cup mission: target water levels for 도레미파솔라시도 (high→low, cups 1-8)
// Cup 1 = 높은도(C6, empty=0), Cup 2 = 시(B5, 1컵), ... Cup 8 = 도(C5, 7컵)
const CUP_TARGETS = [0, 1, 2, 3, 4, 5, 6, 7];
const CUP_NOTE_NAMES = ['높은도','시','라','솔','파','미','레','도'];

// 8-note major scale (도레미파솔라시도) — Pythagorean tuning
const SCALE_NAMES = ['C','D','E','F','G','A','B','C5'];
const SCALE_KR = ['도','레','미','파','솔','라','시','높은도'];
const STR_COLORS = ['#FF6B6B','#FDCB6E','#FFEAA7','#96CEB4','#4ECDC4','#45B7D1','#A29BFE','#FD79A8'];
// Target string length fractions [numerator, denominator] for Pythagorean tuning
const TARGET_FRAC = [
  [1,1],      // 도: 1/1
  [8,9],      // 레: 8/9 (= ⅔ × ¾ ... or 5도↑ 옥타브↓)
  [64,81],    // 미: 64/81
  [3,4],      // 파: 3/4
  [2,3],      // 솔: 2/3
  [16,27],    // 라: 16/27
  [128,243],  // 시: 128/243
  [1,2],      // 높은도: 1/2
];
const TARGET_HINT = [
  '기본음 (그대로!)',
  '슬라이더를 8/9 위치로',
  '슬라이더를 64/81 위치로',
  '슬라이더를 3/4 위치로',
  '슬라이더를 2/3 위치로',
  '슬라이더를 16/27 위치로',
  '슬라이더를 128/243 위치로',
  '슬라이더를 1/2 위치로',
];

// Pythagorean scale construction order (5도 쌓기)
// string index, and narrative for each step
const PYTH_STEPS = [
  { si: 0, name:'도(C)', title:'Step 1: 기본음 도(C)',
    ratioChain:'1/1 (기본)',
    story:'모든 음계의 시작! 현의 길이를 1(전체)로 놓으면 그게 바로 도(C)예요.',
    action:'도 현을 클릭해서 기본음을 들어보세요! (이미 완성!)',
    auto: true },
  { si: 4, name:'솔(G)', title:'Step 2: 완전5도 -- 솔(G)',
    ratioChain:'1 x 2/3 = 2/3',
    story:'피타고라스의 비밀: 현을 2/3로 줄이면 도와 가장 잘 어울리는 소리가 나요! 이 비율(2:3)이 바로 "완전5도"의 비밀이에요.',
    action:'솔 현의 슬라이더를 2/3 목표 지점까지 움직여보세요!' },
  { si: 1, name:'레(D)', title:'Step 3: 5도를 또 쌓으면 -- 레(D)',
    ratioChain:'2/3 x 2/3 = 4/9 (너무 짧아!) -> x2 = 8/9',
    story:'솔(2/3)에서 다시 x2/3을 하면 4/9인데, 이건 한 옥타브를 벗어나요. 그래서 x2(한 옥타브 내리기)를 하면 8/9! 이렇게 5도를 쌓고 옥타브로 돌아오는 게 피타고라스의 방법이에요.',
    action:'레 현의 슬라이더를 8/9 목표 지점까지 움직여보세요!' },
  { si: 5, name:'라(A)', title:'Step 4: 또 5도를 쌓으면 -- 라(A)',
    ratioChain:'8/9 x 2/3 = 16/27',
    story:'레(8/9)에서 다시 x2/3! 8/9 x 2/3 = 16/27이에요. 5도를 계속 쌓아가면 새 음이 태어나요.',
    action:'라 현의 슬라이더를 16/27 목표 지점까지 움직여보세요!' },
  { si: 2, name:'미(E)', title:'Step 5: 계속 쌓자 -- 미(E)',
    ratioChain:'16/27 x 2/3 = 32/81 (너무 짧아!) -> x2 = 64/81',
    story:'라(16/27)에서 x2/3 = 32/81인데, 또 옥타브를 벗어나요! x2를 해서 64/81로. 보이나요? x2/3을 반복하고, 짧아지면 x2로 옥타브 안에 넣는 패턴이에요!',
    action:'미 현의 슬라이더를 64/81 목표 지점까지 움직여보세요!' },
  { si: 6, name:'시(B)', title:'Step 6: 한 번 더 -- 시(B)',
    ratioChain:'64/81 x 2/3 = 128/243',
    story:'미(64/81)에서 x2/3 = 128/243. 이번엔 아직 1/2보다 크니까 옥타브 조정 없이 바로 시가 돼요!',
    action:'시 현의 슬라이더를 128/243 목표 지점까지 움직여보세요!' },
  { si: 3, name:'파(F)', title:'Step 7: 반대 방향 -- 파(F)',
    ratioChain:'1 x 3/4 = 3/4 (완전4도 = 5도의 뒤집기)',
    story:'파만 다르게 만들어요! 도에서 5도 아래로 가면 = 4도 위. 비율로는 2/3의 뒤집기인 3/4이에요. (2:3을 뒤집으면 3:4)',
    action:'파 현의 슬라이더를 3/4 목표 지점까지 움직여보세요!' },
  { si: 7, name:'높은도(C5)', title:'Step 8: 옥타브 -- 높은도',
    ratioChain:'1 x 1/2 = 1/2 (옥타브 = 주파수 2배)',
    story:'마지막! 현을 정확히 반(1/2)으로 줄이면 한 옥타브 위의 도. 주파수가 정확히 2배가 돼요! 피타고라스 음계 완성!',
    action:'높은도 현의 슬라이더를 1/2 목표 지점까지 움직여보세요!' },
];

// Piano keys — Pythagorean ratios from C4
const PIANO_KEYS = [
  { name:'도', nameEn:'C',  ratio:[1,1],     color:'#FF6B6B' },
  { name:'레', nameEn:'D',  ratio:[9,8],     color:'#FDCB6E' },
  { name:'미', nameEn:'E',  ratio:[81,64],   color:'#FFEAA7' },
  { name:'파', nameEn:'F',  ratio:[4,3],     color:'#96CEB4' },
  { name:'솔', nameEn:'G',  ratio:[3,2],     color:'#4ECDC4' },
  { name:'라', nameEn:'A',  ratio:[27,16],   color:'#45B7D1' },
  { name:'시', nameEn:'B',  ratio:[243,128], color:'#A29BFE' },
  { name:'높은도', nameEn:'C5', ratio:[2,1], color:'#FD79A8' },
];
const INTERVAL_NAMES = {
  '1:1':'같은음(유니슨)', '9:8':'장2도', '81:64':'장3도(피타고라스)',
  '4:3':'완전4도', '3:2':'완전5도', '27:16':'장6도',
  '243:128':'장7도', '2:1':'옥타브',
};


// Quiz
const Q1 = [
  {q:'현의 길이를 반으로 줄이면?', o:['소리가 높아진다','소리가 낮아진다','변화 없다','소리가 작아진다'], a:0},
  {q:'현이 짧을수록 소리는?', o:['낮아진다','높아진다','같다','작아진다'], a:1},
  {q:'유리컵에 물이 많을수록 탭 소리는?', o:['높아진다','낮아진다','같다','커진다'], a:1},
  {q:'옥타브란 주파수가 몇 배?', o:['1.5배','2배','3배','4배'], a:1},
  {q:'도(262Hz)의 한 옥타브 위는?', o:['131Hz','393Hz','524Hz','786Hz'], a:2},
  {q:'옥타브를 만드는 현 길이 비율은?', o:['1:2','2:3','3:4','4:5'], a:0},
  {q:'현 길이가 2배가 되면?', o:['1옥타브 위','1옥타브 아래','변화 없음','2옥타브 위'], a:1},
];
const Q2 = [
  {q:'현 길이가 2/3이면 주파수는 원래의 몇 배?', o:['2/3배','3/2배','2배','1/2배'], a:1},
  {q:'현 길이가 3/4이면 주파수는 원래의 몇 배?', o:['3/4배','4/3배','2배','3배'], a:1},
  {q:'주파수를 2배로 만들려면 현 길이를?', o:['2배로','1/2로','1/3로','3/2로'], a:1},
  {q:'라(440Hz)의 한 옥타브 아래는?', o:['220Hz','330Hz','880Hz','110Hz'], a:0},
  {q:'두 음의 주파수가 300Hz와 450Hz일 때 비율은?', o:['1:2','2:3','3:4','4:5'], a:1},
  {q:'현 길이 비율과 주파수 비율의 관계는?', o:['같다','역수 관계','2배 관계','무관하다'], a:1},
  {q:'이 두 음의 주파수 비율은 약?', o:['1:2','3:2','3:4','4:5'], a:1, audio:[261.63,392]},
  {q:'이 두 음의 주파수 비율은 약?', o:['3:2','3:4','1:2','4:5'], a:2, audio:[261.63,523.25]},
];
const Q3 = [
  {q:'현의 장력을 높이면?', o:['소리 낮아짐','소리 높아짐','변화 없음','소리 작아짐'], a:1},
  {q:'현 길이 2/3 x 2/3 = 4/9, 옥타브 안에 넣으면?', o:['4/9','8/9','2/9','1/9'], a:1},
  {q:'현 길이 비율이 2/3이면 주파수 비율은?', o:['2/3','3/2','1/2','2/1'], a:1},
  {q:'현 길이를 1/2로 줄이면 주파수는?', o:['반으로','2배로','3배로','변화없음'], a:1},
  {q:'도(262Hz)와 솔(393Hz)의 주파수 비는 약?', o:['2:1','3:2','4:3','5:4'], a:1},
  {q:'두 파형의 만남점이 많으면?', o:['안 어울림','잘 어울림','소리 커짐','변화없음'], a:1},
  {q:'비율이 2:3인 두 음은 어떤 관계?', o:['같은 음','옥타브','잘 어울림','안 어울림'], a:2},
  {q:'16/27 x 2/3 = 32/81, 옥타브 안에 넣으면?', o:['32/81','64/81','16/81','128/81'], a:1},
];

// ============================================================
class App {
  constructor() {
    this.audio = new AudioEngine();
    // Cups: 8 cups, all start empty (level 0)
    this.cups = [0,0,0,0,0,0,0,0];
    this.selectedCup = 0;
    // Strings: 8 strings stored as fractions [numerator, denominator]
    this.strings = Array.from({length:8}, () => [1,1]);
    this.selectedString = 0;
    // Monochord: two-note selection for interval
    this.scaffoldStep = 0; // current Pythagorean construction step
    this.pianoCompare = 0;
    // Quiz
    this.quizLevel = 1;
    this.quizState = null;
    this.levelStars = [0,0,0];
    this._waveAnimId = null;
  }

  init() {
    this._setupTabs();
    this._buildCups();
    this._renderScaffold();
    this._buildStrings();
    this._initSlider();
    this._setupMono();
    this._setupQuiz();
    this._loadSaved();
  }

  _loadSaved() {
    try {
      const s = JSON.parse(localStorage.getItem('quizStars'));
      if (s) this.levelStars = s;
    } catch(e) {}
    this._updateLevelUI();
  }

  // === Navigation ===
  _setupTabs() {
    document.querySelectorAll('.tab-item').forEach(t => {
      t.addEventListener('click', () => this.goToTab(t.dataset.tab));
    });
  }
  goToTab(tab) {
    document.querySelectorAll('.tab-item').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    const sec = document.getElementById('sec-' + tab);
    if (sec) sec.classList.add('active');
    if (tab === 'mono') this._stopWaveAnim();
  }

  // ============================================================
  // 1. Glass Cup Instrument (real frequencies)
  // ============================================================
  _cupFreq(level) {
    if (level >= 8) return 440; // full cup still makes some sound
    return CUP_FREQS[level];
  }

  _buildCups() {
    const row = document.getElementById('cupsRow');
    row.innerHTML = '';
    for (let i = 0; i < 8; i++) {
      const lv = this.cups[i];
      const freq = this._cupFreq(lv);
      const w = document.createElement('div');
      w.className = 'cup-wrapper';

      // Build beaker with 8 cells: DOM order top→bottom (8,7,...,1), filled from bottom (1→up)
      let cellsHtml = '';
      for (let c = 8; c >= 1; c--) {
        const filled = c <= lv ? ' filled' : '';
        cellsHtml += `<div class="beaker-cell${filled}"><span class="cell-num">${c}</span></div>`;
      }

      const matched = lv === CUP_TARGETS[i];
      w.innerHTML = `
        <div class="beaker${i===this.selectedCup?' selected-beaker':''}" data-cup="${i}">
          ${cellsHtml}
        </div>
        <div class="cup-label">${CUP_NOTE_NAMES[i]} ${matched ? '&#10003;' : ''}</div>
        <div class="cup-note" style="color:${STR_COLORS[i]}">${lv === 0 ? '빈컵' : lv+'컵'} ${freq.toFixed(0)}Hz</div>
      `;
      w.querySelector('.beaker').addEventListener('click', () => {
        this.selectedCup = i;
        const cupLv = this.cups[i];
        if (cupLv > 0 && cupLv < 8) this.audio.play(this._cupFreq(cupLv), 0.6, 'sine');
        const beakers = document.querySelectorAll('.beaker');
        beakers.forEach(b => b.classList.remove('selected-beaker'));
        beakers[i].classList.add('selected-beaker');
        beakers[i].classList.remove('tapped'); void beakers[i].offsetWidth; beakers[i].classList.add('tapped');
        this._updateCupInfo();
      });
      row.appendChild(w);
    }
    document.getElementById('btnAddWater').onclick = () => {
      if (this.cups[this.selectedCup] < 8) { this.cups[this.selectedCup]++; this.audio.playWaterPour(0.5); this._buildCups(); this._updateCupInfo(); }
    };
    document.getElementById('btnRemoveWater').onclick = () => {
      if (this.cups[this.selectedCup] > 0) { this.cups[this.selectedCup]--; this._buildCups(); this._updateCupInfo(); }
    };
    document.getElementById('btnPlayCups').onclick = () => this._playAllCups();
    document.getElementById('btnResetCups').onclick = () => { this.cups = [0,0,0,0,0,0,0,0]; this._buildCups(); };
  }

  async _playAllCups() {
    for (let i = 0; i < 8; i++) {
      this.audio.play(this._cupFreq(this.cups[i]), 0.5, 'sine');
      const beakers = document.querySelectorAll('.beaker');
      if (beakers[i]) { beakers[i].classList.remove('tapped'); void beakers[i].offsetWidth; beakers[i].classList.add('tapped'); }
      await new Promise(r => setTimeout(r, 350));
    }
  }

  _updateCupInfo() {
    const el = document.getElementById('cupExplain');
    const i = this.selectedCup;
    const lv = this.cups[i];
    const freq = this._cupFreq(lv).toFixed(0);
    if (lv === 0) {
      el.innerHTML = `<strong>${i+1}번 컵</strong>: 빈 컵 → <strong>${freq}Hz</strong> (가장 높은 소리)<br>물을 넣으면 유리의 진동이 느려져서 소리가 낮아져요!`;
    } else {
      const emptyFreq = CUP_FREQS[0];
      const ratio = (emptyFreq / parseFloat(freq)).toFixed(2);
      el.innerHTML = `<strong>${i+1}번 컵</strong>: 물 ${lv}/8 → <strong>${freq}Hz</strong><br>빈 컵(${emptyFreq}Hz) 대비 주파수가 <strong>${ratio}분의 1</strong>로 줄었어요!<br>물이 많을수록 유리가 느리게 떨려서 소리가 낮아져요.`;
    }
  }

  // ============================================================
  // 2. String Instrument — Pythagorean scaffolding
  // ============================================================
  _renderScaffold() {
    const card = document.getElementById('scaffoldCard');
    if (this.scaffoldStep >= PYTH_STEPS.length) {
      card.innerHTML = `<div class="scaffold-complete"><div class="check">&#127881;</div>
        <div style="font-size:1.1rem;font-weight:800;margin-bottom:4px">피타고라스 음계 완성!</div>
        <div style="font-size:0.8rem;opacity:0.9">완전5도를 쌓아 도레미파솔라시도를 모두 만들었어요!</div>
        <button class="str-btn play-all-str" id="btnPlayComplete" style="margin-top:10px">&#9654; 완성된 음계 듣기</button></div>`;
      card.querySelector('#btnPlayComplete').onclick = () => this._playAllStr();
      return;
    }
    const step = PYTH_STEPS[this.scaffoldStep];
    const pct = (this.scaffoldStep / PYTH_STEPS.length) * 100;
    document.getElementById('scaffoldStep').textContent = `Step ${this.scaffoldStep + 1} / ${PYTH_STEPS.length}`;
    document.getElementById('scaffoldFill').style.width = pct + '%';
    document.getElementById('scaffoldTitle').textContent = step.title;
    document.getElementById('scaffoldStory').innerHTML =
      `<div style="font-size:0.9rem;font-weight:800;background:rgba(255,255,255,0.25);display:inline-block;padding:3px 10px;border-radius:6px;margin-bottom:6px;letter-spacing:0.5px">${step.ratioChain}</div><br>${step.story}`;
    document.getElementById('scaffoldAction').textContent = step.action;

    // Auto-complete step 1 (도 is already 1/1)
    if (step.auto && this.scaffoldStep === 0) {
      setTimeout(() => {
        this.selectedString = 0;
        this._buildStrings();
      }, 300);
    }
  }

  _checkScaffoldStep() {
    if (this.scaffoldStep >= PYTH_STEPS.length) return;
    const step = PYTH_STEPS[this.scaffoldStep];
    if (this._fracMatch(step.si)) {
      this.scaffoldStep++;
      // Auto-select next step's string
      if (this.scaffoldStep < PYTH_STEPS.length) {
        this.selectedString = PYTH_STEPS[this.scaffoldStep].si;
      }
      this._renderScaffold();
      this._buildStrings();
      }
  }

  // Strings: which strings are unlocked at current step
  _isStringUnlocked(i) {
    if (this.scaffoldStep >= PYTH_STEPS.length) return true;
    // Unlock current step's string + all completed steps' strings
    for (let s = 0; s <= this.scaffoldStep && s < PYTH_STEPS.length; s++) {
      if (PYTH_STEPS[s].si === i) return true;
    }
    return false;
  }
  _isCurrentTarget(i) {
    if (this.scaffoldStep >= PYTH_STEPS.length) return false;
    return PYTH_STEPS[this.scaffoldStep].si === i;
  }

  _strLen(i) { return this.strings[i][0] / this.strings[i][1]; }
  _strFrac(i) { return `${this.strings[i][0]}/${this.strings[i][1]}`; }
  _fracGcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a,b] = [b, a%b]; } return a; }
  _fracSimplify(n, d) { const g = this._fracGcd(n, d); return [n/g, d/g]; }
  _fracMatch(i) {
    const [n,d] = this.strings[i];
    const [tn,td] = TARGET_FRAC[i];
    return n * td === d * tn; // cross multiply for exact comparison
  }

  _buildStrings() {
    const area = document.getElementById('stringInstrument');
    area.innerHTML = '';
    for (let i = 0; i < 8; i++) {
      const len = this._strLen(i);
      const freq = C4 / len;
      const pct = Math.min(len * 100, 100);
      const matched = this._fracMatch(i);
      const unlocked = this._isStringUnlocked(i);
      const isCurrent = this._isCurrentTarget(i);
      const row = document.createElement('div');
      let cls = 'string-row';
      if (i === this.selectedString) cls += ' selected-string';
      if (!unlocked) cls += ' locked';
      if (isCurrent) cls += ' current-target';
      row.className = cls;
      row.innerHTML = `
        <div class="string-label" style="color:${STR_COLORS[i]}">${SCALE_KR[i]}</div>
        <div class="string-visual">
          <div class="string-fill" style="width:${pct}%;background:${STR_COLORS[i]}33">
            <div class="string-line-inner"></div>
            <span class="ratio-tag">${this._strFrac(i)}</span>
          </div>
        </div>
        <div class="string-info">${freq.toFixed(0)}Hz ${matched ? '<span style="color:#00b894">✓</span>' : ''}</div>
      `;
      row.addEventListener('click', () => {
        this.selectedString = i;
        this._playStr(i);
        this._buildStrings();
        this._updateSlider();
      });
      area.appendChild(row);
    }
    this._updateSlider();
    document.getElementById('btnPlayStr').onclick = () => this._playStr(this.selectedString);
    document.getElementById('btnPlayAllStr').onclick = () => this._playAllStr();
    document.getElementById('btnResetStr').onclick = () => { this.strings = Array.from({length:8}, () => [1,1]); this.scaffoldStep = 0; this._renderScaffold(); this._buildStrings(); };
  }

  // === Slider logic ===
  _initSlider() {
    const slider = document.getElementById('stringSlider');
    const snap = document.getElementById('btnSnapTarget');
    let playTimeout = null;

    slider.addEventListener('input', () => {
      const val = parseInt(slider.value);
      const len = val / 100;
      this.strings[this.selectedString] = this._decToFrac(len);
      this._buildStringsOnly();
      this._updateSliderInfo(len);

      clearTimeout(playTimeout);
      playTimeout = setTimeout(() => {
        this.audio.play(C4 / len, 0.4);
      }, 80);
    });

    slider.addEventListener('change', () => {
      // Auto-snap on release if close to target
      const i = this.selectedString;
      const [tn, td] = TARGET_FRAC[i];
      const targetLen = tn / td;
      const curLen = this._strLen(i);
      if (Math.abs(curLen - targetLen) < 0.03) {
        this.strings[i] = [tn, td];
        slider.value = Math.round(targetLen * 100);
        this._buildStringsOnly();
        this._updateSliderInfo(targetLen);
        this.audio.play(C4 / targetLen, 0.5);
      }
      this._checkScaffoldStep();
      this._updateStrInfo();
    });

    snap.addEventListener('click', () => {
      const i = this.selectedString;
      const [tn, td] = TARGET_FRAC[i];
      this.strings[i] = [tn, td];
      this._buildStrings();
      this._playStr(i);
      this._updateStrInfo();
      this._checkScaffoldStep();
    });
  }

  _decToFrac(len) {
    for (const [tn, td] of TARGET_FRAC) {
      const target = tn / td;
      if (Math.abs(len - target) < 0.008) return [tn, td];
    }
    let bestN = 1, bestD = 1, bestErr = Infinity;
    for (let d = 1; d <= 243; d++) {
      const n = Math.round(len * d);
      if (n < 1) continue;
      const err = Math.abs(n / d - len);
      if (err < bestErr) { bestErr = err; bestN = n; bestD = d; }
      if (err < 0.0001) break;
    }
    return this._fracSimplify(bestN, bestD);
  }

  _updateSlider() {
    const slider = document.getElementById('stringSlider');
    if (!slider) return;
    const i = this.selectedString;
    const len = this._strLen(i);
    slider.value = Math.round(len * 100);
    const title = document.getElementById('sliderTitle');
    title.textContent = `${SCALE_KR[i]} 현 길이 조절`;
    this._renderSliderMarkers();
    this._updateSliderInfo(len);
  }

  _renderSliderMarkers() {
    const container = document.getElementById('sliderMarkers');
    if (!container) return;
    container.innerHTML = '';
    const i = this.selectedString;
    const markers = [
      { frac: [1, 2], label: '1/2' },
      { frac: [2, 3], label: '2/3' },
      { frac: [3, 4], label: '3/4' },
      { frac: [8, 9], label: '8/9' },
      { frac: [1, 1], label: '1/1' },
      { frac: [16, 27], label: '16/27' },
      { frac: [64, 81], label: '64/81' },
      { frac: [128, 243], label: '128/243' },
    ];
    const [tn, td] = TARGET_FRAC[i];
    for (const m of markers) {
      const val = m.frac[0] / m.frac[1];
      if (val < 0.20 || val > 1.00) continue;
      const pct = ((val - 0.20) / 0.80) * 100;
      const isTarget = m.frac[0] * td === m.frac[1] * tn;
      const el = document.createElement('div');
      el.className = 'slider-marker ' + (isTarget ? 'target' : 'ref');
      el.style.left = pct + '%';
      if (isTarget) {
        el.innerHTML = `<div class="marker-line"></div><div class="marker-label">${m.label}<br>목표!</div>`;
      } else {
        el.innerHTML = `<div class="marker-line"></div><div class="marker-label">${m.label}</div>`;
      }
      container.appendChild(el);
    }

    // Draw target zone highlight
    const targetVal = tn / td;
    const zone = document.getElementById('targetZone');
    if (zone) {
      const zonePctCenter = ((targetVal - 0.20) / 0.80) * 100;
      const zoneHalfWidth = (0.03 / 0.80) * 100;
      zone.style.left = `calc(8px + ${Math.max(0, zonePctCenter - zoneHalfWidth)}%)`;
      zone.style.width = `${zoneHalfWidth * 2}%`;
    }
  }

  _updateSliderInfo(len) {
    const info = document.getElementById('sliderInfo');
    const snap = document.getElementById('btnSnapTarget');
    const slider = document.getElementById('stringSlider');
    const distBar = document.getElementById('sliderDistFill');
    if (!info) return;
    const i = this.selectedString;
    const freq = C4 / len;
    const [tn, td] = TARGET_FRAC[i];
    const targetLen = tn / td;
    const targetFreq = C4 / targetLen;
    const matched = this._fracMatch(i);
    const diff = Math.abs(len - targetLen);

    // Distance bar
    const maxDiff = 0.5;
    const closeness = Math.max(0, Math.min(100, (1 - diff / maxDiff) * 100));
    if (distBar) {
      distBar.style.width = closeness + '%';
      distBar.style.background = matched ? '#00b894' : closeness > 90 ? '#FF6B6B' : closeness > 70 ? '#FDCB6E' : '#ddd';
    }

    // Slider thumb color feedback
    slider.classList.remove('near-target', 'matched');
    if (matched) slider.classList.add('matched');
    else if (diff < 0.05) slider.classList.add('near-target');

    let html = `<strong>${freq.toFixed(1)}Hz</strong> (현 길이: ${this._strFrac(i)})`;
    html += `<br>목표: <strong>${tn}/${td}</strong> = ${targetFreq.toFixed(1)}Hz`;
    if (matched) {
      html += `<br><span class="match-ok">정확히 맞았어!</span>`;
      snap.style.display = 'none';
    } else if (diff < 0.05) {
      html += `<br><span class="snap-hint">거의 다 왔어! 슬라이더를 놓으면 자동으로 맞춰져요!</span>`;
      snap.style.display = '';
    } else {
      const direction = len > targetLen ? '왼쪽(짧게)' : '오른쪽(길게)';
      html += `<br><span style="color:var(--gray)">${direction}으로 더 움직여보세요</span>`;
      snap.style.display = 'none';
    }
    info.innerHTML = html;
  }

  _buildStringsOnly() {
    const area = document.getElementById('stringInstrument');
    const rows = area.querySelectorAll('.string-row');
    for (let i = 0; i < 8; i++) {
      const len = this._strLen(i);
      const freq = C4 / len;
      const pct = Math.min(len * 100, 100);
      const matched = this._fracMatch(i);
      const fill = rows[i]?.querySelector('.string-fill');
      const tag = rows[i]?.querySelector('.ratio-tag');
      const infoEl = rows[i]?.querySelector('.string-info');
      if (fill) fill.style.width = pct + '%';
      if (tag) tag.textContent = this._strFrac(i);
      if (infoEl) infoEl.innerHTML = `${freq.toFixed(0)}Hz ${matched ? '<span style="color:#00b894">✓</span>' : ''}`;
    }
  }

  _playStr(i) {
    const freq = C4 / this._strLen(i);
    this.audio.play(freq, 0.8);
    const rows = document.querySelectorAll('.string-row');
    if (rows[i]) { rows[i].classList.remove('vibrating'); void rows[i].offsetWidth; rows[i].classList.add('vibrating'); setTimeout(() => rows[i].classList.remove('vibrating'), 800); }
    this._updateStrInfo();
    // For auto-complete steps (like 도), clicking it advances
    if (this.scaffoldStep < PYTH_STEPS.length && PYTH_STEPS[this.scaffoldStep].auto && PYTH_STEPS[this.scaffoldStep].si === i) {
      this._checkScaffoldStep();
    }
  }

  async _playAllStr() {
    for (let i = 0; i < 8; i++) { this._playStr(i); await new Promise(r => setTimeout(r, 300)); }
  }

  _updateStrInfo() {
    const el = document.getElementById('strExplain');
    const i = this.selectedString;
    const len = this._strLen(i);
    const freq = (C4 / len).toFixed(0);
    const [tn,td] = TARGET_FRAC[i];
    const targetFreq = (C4 * td / tn).toFixed(0);
    const matched = this._fracMatch(i);
    const status = matched
      ? '<span style="color:#00b894;font-weight:800">✓ 정확히 맞았어!</span>'
      : `<span style="color:#e17055">아직 목표와 달라요</span>`;
    el.innerHTML = `<strong>${SCALE_KR[i]}(${SCALE_NAMES[i]})</strong>: 현 길이 <strong>${this._strFrac(i)}</strong> → <strong>${freq}Hz</strong><br>
    <strong>목표:</strong> ${tn}/${td} = ${targetFreq}Hz ${status}<br>
    <strong>힌트:</strong> ${TARGET_HINT[i]}`;
  }

  // ============================================================
  // 3. Monochord Lab (enhanced: consonance & dissonance)
  // ============================================================
  _setupMono() {
    this._buildPiano();
    document.getElementById('btnPlayTogether').onclick = () => {
      const f1 = C4;
      const k = PIANO_KEYS[this.pianoCompare];
      const f2 = C4 * k.ratio[0] / k.ratio[1];
      this.audio.playTwo(f1, f2, 1.5);
      this._drawWave();
    };
    document.getElementById('btnPlaySeq').onclick = async () => {
      const f1 = C4;
      const k = PIANO_KEYS[this.pianoCompare];
      const f2 = C4 * k.ratio[0] / k.ratio[1];
      this.audio.play(f1, 0.6);
      await new Promise(r => setTimeout(r, 700));
      this.audio.play(f2, 0.6);
    };
  }

  _buildPiano() {
    const wrap = document.getElementById('pianoKeys');
    wrap.innerHTML = '';
    for (let i = 0; i < PIANO_KEYS.length; i++) {
      const k = PIANO_KEYS[i];
      const freq = C4 * k.ratio[0] / k.ratio[1];
      const key = document.createElement('div');
      let cls = 'piano-key';
      if (i === 0) cls += ' ref-key';
      if (i === this.pianoCompare && i !== 0) cls += ' compare-key';
      key.className = cls;
      key.innerHTML = `
        ${i === 0 ? '<div class="key-ref-tag">기본음</div>' : ''}
        <div class="key-note" style="color:${k.color}">${k.name}</div>
        <div class="key-hz">${freq.toFixed(1)}Hz</div>
        <div class="key-ratio">${k.ratio[0]}:${k.ratio[1]}</div>
      `;
      key.addEventListener('click', () => {
        this.audio.play(freq, 0.7);
        key.classList.remove('playing'); void key.offsetWidth; key.classList.add('playing');
        if (i !== 0) {
          this.pianoCompare = i;
          this._buildPiano();
          this._updatePianoInfo();
          this._drawWave();
        } else {
          this._updatePianoInfo();
        }
      });
      wrap.appendChild(key);
    }
  }

  _updatePianoInfo() {
    const info = document.getElementById('pianoInfo');
    const k = PIANO_KEYS[this.pianoCompare];
    const freq = C4 * k.ratio[0] / k.ratio[1];
    const ratioKey = `${k.ratio[0]}:${k.ratio[1]}`;
    const intervalName = INTERVAL_NAMES[ratioKey] || '';

    if (this.pianoCompare === 0) {
      info.innerHTML = `
        <div class="info-title">도 (기본음) ${C4.toFixed(1)}Hz</div>
        <div class="info-detail">다른 건반을 눌러서 도와 비교해보세요!</div>
      `;
      return;
    }

    info.innerHTML = `
      <div class="info-title">도 vs ${k.name}(${k.nameEn})</div>
      <div class="info-ratio-big">${k.ratio[0]} : ${k.ratio[1]}</div>
      <div class="info-detail">
        <strong>도:</strong> ${C4.toFixed(1)}Hz &nbsp; <strong>${k.name}:</strong> ${freq.toFixed(1)}Hz<br>
        <strong>음정:</strong> ${intervalName}<br>
        <strong>비율:</strong> ${k.name}은 도의 <strong>${(k.ratio[0]/k.ratio[1]).toFixed(3)}배</strong>
      </div>
    `;
  }

  _drawWave() {
    const waveCard = document.getElementById('waveCard');
    if (waveCard) waveCard.style.display = 'block';
    this._startWaveAnim();
    this._updateWaveExplain();
  }

  _stopWaveAnim() {
    if (this._waveAnimId) {
      cancelAnimationFrame(this._waveAnimId);
      this._waveAnimId = null;
    }
  }

  _startWaveAnim() {
    this._stopWaveAnim();
    const canvas = document.getElementById('waveCanvas');
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = 2;
    const H = 160;
    canvas.width = rect.width * dpr;
    canvas.height = H * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = H + 'px';

    const k = PIANO_KEYS[this.pianoCompare];
    const f1 = 1;
    const f2 = k.ratio[0] / k.ratio[1];
    const cycles = 4;
    const startTime = performance.now();
    const P1 = 2000, P2 = 4000, TOTAL = 15000;
    const [rp, rq] = k.ratio;
    const periodW = (rq / cycles) * rect.width;

    const animate = (now) => {
      const elapsed = now - startTime;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = rect.width;
      const mid = H / 2;
      const amp = H * 0.18;
      ctx.clearRect(0, 0, W, H);

      ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke();
      ctx.setLineDash([]);

      const reveal1 = Math.min(1, elapsed / P1);
      const reveal2 = elapsed < P1 ? 0 : Math.min(1, (elapsed - P1) / (P2 - P1));
      const flowPhase = elapsed < P2 ? 0 : ((elapsed - P2) / 600) * Math.PI * 2;
      const flowing = elapsed >= P2;

      // Repeat period highlight (behind waves)
      if (flowing && periodW > 20 && periodW <= W) {
        ctx.fillStyle = 'rgba(162, 155, 254, 0.07)';
        ctx.fillRect(0, 8, periodW, H - 32);
        ctx.strokeStyle = 'rgba(162, 155, 254, 0.35)';
        ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(periodW, 8); ctx.lineTo(periodW, H - 24); ctx.stroke();
        ctx.setLineDash([]);
      }

      const drawW = flowing ? W : Math.floor(W * reveal1);
      if (drawW > 0) {
        ctx.strokeStyle = '#FF6B6B'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= drawW; x++) {
          const t = (x / W) * cycles * 2 * Math.PI - flowPhase * f1;
          const y = mid - amp * Math.sin(t);
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      const drawW2 = flowing ? W : Math.floor(W * reveal2);
      if (drawW2 > 0) {
        ctx.strokeStyle = '#45B7D1'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= drawW2; x++) {
          const t = (x / W) * cycles * 2 * Math.PI * f2 - flowPhase * f2;
          const y = mid - amp * Math.sin(t);
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Meeting points & consonance annotations
      if (flowing) {
        const meets = [];
        for (let x = 0; x < W; x += 2) {
          const t1 = (x / W) * cycles * 2 * Math.PI - flowPhase * f1;
          const t2 = (x / W) * cycles * 2 * Math.PI * f2 - flowPhase * f2;
          if (Math.abs(Math.sin(t1)) < 0.12 && Math.abs(Math.sin(t2)) < 0.12) {
            if (meets.length === 0 || x - meets[meets.length - 1] > 15) meets.push(x);
          }
        }
        ctx.fillStyle = 'rgba(0, 184, 148, 0.35)';
        ctx.strokeStyle = '#00b894'; ctx.lineWidth = 1.5;
        for (const mx of meets) {
          ctx.beginPath(); ctx.arc(mx, mid, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        // Repeat bracket at bottom
        if (periodW > 20 && periodW <= W) {
          const by = H - 20;
          ctx.strokeStyle = '#7c6fe0'; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(4, by); ctx.lineTo(4, by + 12); ctx.lineTo(periodW - 4, by + 12); ctx.lineTo(periodW - 4, by);
          ctx.stroke();
          ctx.font = 'bold 9px sans-serif'; ctx.fillStyle = '#7c6fe0'; ctx.textAlign = 'center';
          ctx.fillText(`도 ${rq}번 = ${k.name} ${rp}번 → 반복!`, periodW / 2, by + 10);
          ctx.textAlign = 'left';
        } else if (periodW > W) {
          ctx.font = 'bold 9px sans-serif'; ctx.fillStyle = '#e17055'; ctx.globalAlpha = 0.8;
          ctx.fillText(`반복: 도 ${rq}번 = ${k.name} ${rp}번 (너무 길어서 안 보임)`, 6, H - 6);
          ctx.globalAlpha = 1;
        }
        ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'right'; ctx.globalAlpha = 0.8;
        ctx.fillStyle = '#00b894';
        ctx.fillText(`만남점 ${meets.length}개`, W - 6, 14);
        ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      }

      ctx.font = 'bold 10px sans-serif'; ctx.globalAlpha = 0.7;
      if (reveal1 > 0.1) { ctx.fillStyle = '#FF6B6B'; ctx.fillText('도', 6, 14); }
      if (reveal2 > 0.1) { ctx.fillStyle = '#45B7D1'; ctx.fillText(k.name, 6, 26); }
      ctx.globalAlpha = 1;

      if (elapsed < TOTAL) {
        this._waveAnimId = requestAnimationFrame(animate);
      }
    };
    this._waveAnimId = requestAnimationFrame(animate);
  }

  _updateWaveExplain() {
    const el = document.getElementById('waveExplain');
    if (!el) return;
    const k = PIANO_KEYS[this.pianoCompare];
    const [p, q] = k.ratio;
    const sum = p + q;
    let stars, level, desc;
    if (sum <= 3) { stars = 5; level = '완벽한 어울림'; desc = `같은 음이거나 옥타브! 파형이 완전히 겹쳐요.`; }
    else if (sum <= 5) { stars = 4; level = '아주 잘 어울림'; desc = `도가 ${q}번 진동할 때 ${k.name}은 ${p}번 진동해요. 자주 만나서 아주 잘 어울려요!`; }
    else if (sum <= 7) { stars = 4; level = '잘 어울림'; desc = `도가 ${q}번 진동할 때 ${k.name}은 ${p}번 진동해요. 규칙적으로 만나서 잘 어울려요!`; }
    else if (sum <= 20) { stars = 2; level = '좀 어울림'; desc = `도가 ${q}번 진동해야 ${k.name}이 ${p}번 진동해요. 만남 간격이 넓어 어울림이 약해요.`; }
    else { stars = 1; level = '잘 안 어울림'; desc = `도가 ${q}번이나 진동해야 ${k.name}이 ${p}번 진동해요. 거의 만나지 않아 규칙이 안 보여요.`; }
    el.innerHTML = `
      <div style="font-size:1.1em;margin-bottom:4px">${'\u2B50'.repeat(stars)}${'\u2606'.repeat(5-stars)} <strong>${level}</strong></div>
      <div>${desc}</div>
      <div style="margin-top:6px;font-size:0.9em;color:var(--gray)">
        <strong>핵심:</strong> 비율이 단순할수록 두 파형이 자주 만나고 규칙 반복 → 잘 어울림!<br>
        <span style="color:#00b894">●</span> 초록 점 = 두 파형이 동시에 중심선을 지나는 만남점
      </div>`;
  }

  // ============================================================
  // 4. Quiz
  // ============================================================
  _setupQuiz() {
    document.querySelectorAll('.level-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.quizLevel = parseInt(btn.dataset.level);
        document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
    document.getElementById('btnStartQuiz').onclick = () => this._startQuiz();
    document.getElementById('btnRetry').onclick = () => this._startQuiz();
    document.getElementById('qzNext').onclick = () => this._nextQ();
    document.getElementById('qzListen').onclick = () => {
      const q = this.quizState?.questions[this.quizState.cur];
      if (q?.audio) this.audio.playTwo(q.audio[0], q.audio[1], 1.2);
    };
    document.querySelectorAll('.quiz-opt').forEach(btn => {
      btn.addEventListener('click', () => this._answerQ(parseInt(btn.dataset.i)));
    });
  }

  _updateLevelUI() {
    for (let i = 0; i < 3; i++) {
      const el = document.getElementById('lv'+(i+1)+'stars');
      if (el) el.textContent = '\u2B50'.repeat(this.levelStars[i]) + '\u2606'.repeat(3-this.levelStars[i]);
    }
  }

  _startQuiz() {
    const pools = [Q1, Q2, Q3];
    const pool = pools[this.quizLevel - 1];
    const questions = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
    this.quizState = { questions, cur: 0, score: 0, answered: false };
    document.getElementById('quizBox').style.display = 'block';
    document.getElementById('quizResult').classList.remove('show');
    document.getElementById('quizLevelArea').style.display = 'none';
    this._renderQ();
  }

  _renderQ() {
    const qs = this.quizState, q = qs.questions[qs.cur];
    qs.answered = false;
    document.getElementById('qzNum').textContent = `${qs.cur+1}/${qs.questions.length}`;
    document.getElementById('qzFill').style.width = ((qs.cur/qs.questions.length)*100)+'%';
    document.getElementById('qzQ').textContent = q.q;
    document.getElementById('qzListen').classList.toggle('show', !!q.audio);
    document.querySelectorAll('.quiz-opt').forEach((btn, i) => { btn.textContent = q.o[i]; btn.className = 'quiz-opt'; btn.disabled = false; });
    document.getElementById('qzFb').className = 'quiz-feedback';
    document.getElementById('qzNext').classList.remove('show');
  }

  _answerQ(idx) {
    const q = this.quizState.questions[this.quizState.cur];
    const correct = idx === q.a;
    const fb = document.getElementById('qzFb');

    if (correct) {
      if (this.quizState.answered) return;
      this.quizState.answered = true;
      this.quizState.score++;
      this.audio.playClap();
      document.querySelectorAll('.quiz-opt').forEach((btn, i) => {
        btn.disabled = true;
        if (i === q.a) btn.classList.add('correct');
      });
      fb.textContent = '정답! 잘했어!';
      fb.className = 'quiz-feedback show correct';
      document.getElementById('qzNext').classList.add('show');
    } else {
      this.audio.playWrong();
      const btn = document.querySelectorAll('.quiz-opt')[idx];
      btn.classList.add('wrong');
      btn.disabled = true;
      fb.textContent = '다시 생각해봐!';
      fb.className = 'quiz-feedback show wrong';
    }
  }

  _nextQ() {
    this.quizState.cur++;
    if (this.quizState.cur < this.quizState.questions.length) this._renderQ();
    else this._showResult();
  }

  _showResult() {
    document.getElementById('quizBox').style.display = 'none';
    document.getElementById('quizResult').classList.add('show');
    const t = this.quizState.questions.length, s = this.quizState.score;
    const pct = Math.round((s/t)*100);
    const stars = pct>=80?3:pct>=60?2:pct>=40?1:0;
    const li = this.quizLevel - 1;
    if (stars > this.levelStars[li]) { this.levelStars[li] = stars; localStorage.setItem('quizStars', JSON.stringify(this.levelStars)); }
    document.getElementById('resultStars').textContent = '\u2B50'.repeat(stars)+'\u2606'.repeat(3-stars);
    document.getElementById('resultMsg').textContent = pct>=80?'대단해! 음악 수학 천재!':pct>=60?'잘했어!':pct>=40?'좋아! 조금만 더!':'괜찮아! 다시 도전!';
    document.getElementById('resultScore').textContent = `레벨${this.quizLevel}: ${t}문제 중 ${s}개 정답 (${pct}%)`;
    document.getElementById('btnRetry').onclick = () => {
      document.getElementById('quizResult').classList.remove('show');
      document.getElementById('quizLevelArea').style.display = 'block';
      this._updateLevelUI();
    };
  }
}

let app;
document.addEventListener('DOMContentLoaded', () => { app = new App(); app.init(); });
