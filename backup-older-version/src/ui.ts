import type { Stage } from './gestures';
import type { DoughShape } from './dough';
import type { TrackerError } from './hands';

export type Lang = 'en' | 'zh';
export type CamStatus = 'off' | 'loading' | 'on' | TrackerError;
export type GuideKey = null | 'raise' | 'poke' | 'mouse' | 'nice' | 'proofing' | 'proofed' | 'season' | 'baking' | 'done';

export const STAGES: Stage[] = ['knead', 'proof', 'season', 'bake', 'done'];

type Hint = [icon: string, title: string, desc: string];

interface Strings {
  brand: string; title: string; intro: string; privacy: string; useHands: string; useMouse: string; start: string; mobile: string;
  stages: Record<Stage, string>;
  next: Record<Stage, string>; busy: Record<'proof' | 'bake', string>;
  back: string; loaf: string; muffin: string; reset: string; cinnamon: string; butter: string; save: string; again: string;
  hands: string; handsOn: string; sound: string; hints: string; camera: string; other: string;
  cam: Record<CamStatus, string>; camNote: string;
  guide: Record<Exclude<GuideKey, null>, string>;
  hintsHands: Record<Stage, Hint[]>; hintsMouse: Record<Stage, Hint[]>;
}

const EN: Strings = {
  brand: 'Morning Bakery',
  title: 'Gesture Baking Studio',
  intro: 'Knead a soft lump of dough with your own hands in front of the webcam, then let it rise, dust it with cinnamon and bake it golden.',
  privacy: 'Your camera video stays on this computer. Nothing is uploaded.',
  useHands: 'Bake with my hands',
  useMouse: 'Use the mouse instead',
  start: 'Start baking',
  mobile: 'Hand gestures need a computer with a webcam. You can still play here by touch.',
  stages: { knead: 'Knead', proof: 'Proof', season: 'Season', bake: 'Bake', done: 'Enjoy' },
  next: { knead: 'Let it rise', proof: 'Add flavour', season: 'Into the oven', bake: 'Baking…', done: 'Bake another' },
  busy: { proof: 'Rising…', bake: 'Baking…' },
  back: 'Back',
  loaf: 'Loaf', muffin: 'Muffin', reset: 'Fresh dough',
  cinnamon: 'Cinnamon', butter: 'Butter', save: 'Save a picture', again: 'Bake another',
  hands: 'Turn on hands', handsOn: 'Hands on', sound: 'Sound', hints: 'How to', camera: 'Camera', other: '中文',
  cam: {
    off: 'Camera off',
    loading: 'Loading the hand model…',
    on: 'Show a hand',
    insecure: 'The camera needs HTTPS or localhost, so mouse mode is on.',
    denied: 'Camera access was declined, so mouse mode is on. Everything still works.',
    nocamera: 'No camera was found, so mouse mode is on.',
    model: 'The hand model could not be loaded (network?), so mouse mode is on.',
  },
  camNote: 'Processed on this computer only. Never uploaded.',
  guide: {
    raise: 'Raise a hand so the camera can see it',
    poke: 'There you are. Point one finger at the dough to poke it',
    mouse: 'Press and drag on the dough',
    nice: 'Lovely. Keep going, then let it rise',
    proofing: 'Resting under a cloth…',
    proofed: 'Puffed up and smooth',
    season: 'Sprinkle cinnamon, then rub on some butter',
    baking: 'Watch it through the glass',
    done: 'Fresh out of the oven',
  },
  hintsHands: {
    knead: [
      ['☝️', 'Point', 'Poke a small dimple'],
      ['🤏', 'Pinch', 'Grab and pull the dough out'],
      ['🖐️', 'Open palm, push in', 'Press wide and flatten'],
      ['✊', 'Fist', 'Knead: press and smooth round'],
      ['🤏🤏', 'Two pinches apart', 'Stretch it longer'],
      ['🖐️🖐️', 'Two open hands, turn', 'Rotate the dough'],
    ],
    proof: [['⏳', 'Wait a moment', 'The dough is resting']],
    season: [
      ['🤏', 'Pinch over the dough', 'Sprinkle cinnamon'],
      ['☝️', 'Point or fist', 'Rub on butter'],
      ['🖐️🖐️', 'Two open hands, turn', 'Rotate the dough'],
    ],
    bake: [['🔥', 'Wait a moment', 'Watch the colour change']],
    done: [['🖐️🖐️', 'Two open hands, turn', 'Admire it from all sides']],
  },
  hintsMouse: {
    knead: [
      ['drag', 'Drag', 'Press the dough in'],
      ['⌥ drag', 'Option + drag', 'Pull the dough out'],
      ['⇧ drag', 'Shift + drag', 'Smooth it round'],
      ['right drag', 'Right-drag', 'Look around'],
      ['scroll', 'Scroll', 'Brush size'],
    ],
    proof: [['⏳', 'Wait a moment', 'The dough is resting']],
    season: [
      ['drag', 'Drag on the dough', 'Apply cinnamon or butter'],
      ['right drag', 'Right-drag', 'Look around'],
    ],
    bake: [['🔥', 'Wait a moment', 'Watch the colour change']],
    done: [['drag', 'Drag', 'Look around']],
  },
};

const ZH: Strings = {
  brand: '晨光面包房',
  title: '手势烘焙工作台',
  intro: '对着摄像头,用自己的双手揉一团软软的面,然后发酵、撒肉桂粉,烤成金黄色。',
  privacy: '摄像头画面只在这台电脑上处理,不会上传到任何地方。',
  useHands: '用双手来做',
  useMouse: '改用鼠标',
  start: '开始',
  mobile: '手势需要带摄像头的电脑。在这里也可以用触摸来玩。',
  stages: { knead: '揉面', proof: '发酵', season: '调味', bake: '烘烤', done: '出炉' },
  next: { knead: '去发酵', proof: '去调味', season: '送进烤箱', bake: '烘烤中…', done: '再做一个' },
  busy: { proof: '发酵中…', bake: '烘烤中…' },
  back: '上一步',
  loaf: '面包', muffin: '松饼', reset: '换一团面',
  cinnamon: '肉桂粉', butter: '黄油', save: '保存截图', again: '再做一个',
  hands: '开启手势', handsOn: '手势已开', sound: '声音', hints: '手势提示', camera: '摄像头', other: 'EN',
  cam: {
    off: '摄像头已关闭',
    loading: '正在加载手部模型…',
    on: '请举起一只手',
    insecure: '摄像头需要 HTTPS 或 localhost,已切换到鼠标模式。',
    denied: '未获得摄像头授权,已切换到鼠标模式,所有功能照常可用。',
    nocamera: '没有找到摄像头,已切换到鼠标模式。',
    model: '手部模型加载失败(可能是网络原因),已切换到鼠标模式。',
  },
  camNote: '只在本机处理,不会上传。',
  guide: {
    raise: '举起一只手,让摄像头看到',
    poke: '看到你了。伸出食指,对着面团戳一下',
    mouse: '按住面团拖动试试',
    nice: '就是这样。揉好了就去发酵吧',
    proofing: '盖上布,让它歇一会儿…',
    proofed: '发好了,又鼓又光滑',
    season: '撒点肉桂粉,再抹一层黄油',
    baking: '隔着玻璃看它慢慢变色',
    done: '新鲜出炉',
  },
  hintsHands: {
    knead: [
      ['☝️', '伸出食指', '戳一个小坑'],
      ['🤏', '捏合', '抓住面团往外拉'],
      ['🖐️', '手掌张开前推', '大范围按压、压扁'],
      ['✊', '握拳', '揉:按压并抹圆'],
      ['🤏🤏', '双手捏住拉开', '把面团拉长'],
      ['🖐️🖐️', '双手张开转动', '旋转面团'],
    ],
    proof: [['⏳', '稍等片刻', '面团正在发酵']],
    season: [
      ['🤏', '在面团上方捏合', '撒肉桂粉'],
      ['☝️', '食指或握拳', '抹黄油'],
      ['🖐️🖐️', '双手张开转动', '旋转面团'],
    ],
    bake: [['🔥', '稍等片刻', '看颜色慢慢变化']],
    done: [['🖐️🖐️', '双手张开转动', '转着欣赏']],
  },
  hintsMouse: {
    knead: [
      ['拖拽', '拖拽', '按压面团'],
      ['⌥ 拖拽', 'Option + 拖拽', '把面团拉出来'],
      ['⇧ 拖拽', 'Shift + 拖拽', '抚平抹圆'],
      ['右键拖拽', '右键拖拽', '旋转视角'],
      ['滚轮', '滚轮', '笔刷大小'],
    ],
    proof: [['⏳', '稍等片刻', '面团正在发酵']],
    season: [
      ['拖拽', '在面团上拖拽', '撒肉桂粉或抹黄油'],
      ['右键拖拽', '右键拖拽', '旋转视角'],
    ],
    bake: [['🔥', '稍等片刻', '看颜色慢慢变化']],
    done: [['拖拽', '拖拽', '旋转欣赏']],
  },
};

const DICT: Record<Lang, Strings> = { en: EN, zh: ZH };

export interface UIState {
  lang: Lang; stage: Stage; busy: boolean; welcome: boolean; mobile: boolean;
  cam: CamStatus; handSeen: boolean; sound: boolean;
  tool: 'cin' | 'butter'; shape: DoughShape; guide: GuideKey;
}

export type Act =
  | 'hands' | 'mouse' | 'toggle-cam' | 'sound' | 'lang' | 'next' | 'back' | 'reset' | 'save'
  | `shape:${DoughShape}` | `tool:${'cin' | 'butter'}` | `goto:${Stage}`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class UI {
  readonly video: HTMLVideoElement;
  readonly overlay: HTMLCanvasElement;
  private root = document.getElementById('ui')!;
  private el: Record<string, HTMLElement> = {};
  private hintsOpen = true;
  private camOpen = true;
  private last = '';

  constructor(private onAct: (a: Act) => void) {
    this.root.innerHTML = `
      <header class="top">
        <div class="brand" data-el="brand"></div>
        <div class="top-actions" data-el="actions"></div>
      </header>
      <div class="guide panel" data-el="guide" role="status" aria-live="polite"></div>
      <aside class="hints panel" data-el="hints"></aside>
      <aside class="cam panel" data-el="cam" hidden>
        <button class="card-head" data-ui="cam"><span data-el="camTitle"></span><span class="chev">▾</span></button>
        <div class="cam-view"><video playsinline muted></video><canvas></canvas><div class="veil" data-el="veil"></div></div>
        <p class="cam-note" data-el="camNote"></p>
      </aside>
      <div class="toast panel" data-el="toast" role="status"></div>
      <footer class="dock">
        <div class="tools" data-el="tools"></div>
        <div class="steps panel" data-el="steps"></div>
      </footer>
      <div class="welcome" data-el="welcome"></div>`;
    this.root.querySelectorAll<HTMLElement>('[data-el]').forEach((e) => (this.el[e.dataset.el!] = e));
    this.video = this.root.querySelector('video')!;
    this.overlay = this.root.querySelector('.cam-view canvas')!;
    this.root.addEventListener('click', (e) => {
      const t = (e.target as Element).closest<HTMLElement>('[data-act],[data-ui]');
      if (!t || (t as HTMLButtonElement).disabled) return;
      if (t.dataset.ui === 'hints') { this.hintsOpen = !this.hintsOpen; this.el.hints.classList.toggle('closed', !this.hintsOpen); return; }
      if (t.dataset.ui === 'cam') { this.camOpen = !this.camOpen; this.el.cam.classList.toggle('closed', !this.camOpen); return; }
      if (t.dataset.act) this.onAct(t.dataset.act as Act);
    });
  }

  render(s: UIState) {
    const key = JSON.stringify(s);
    if (key === this.last) return;
    this.last = key;
    const t = DICT[s.lang];
    document.documentElement.lang = s.lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t.title;
    const handsOn = s.cam === 'on' || s.cam === 'loading';

    this.el.brand.textContent = t.brand;
    this.el.actions.innerHTML = `
      ${s.mobile ? '' : `<button class="chip ${handsOn ? 'on' : ''}" data-act="toggle-cam" aria-pressed="${handsOn}"><span class="dot"></span>${esc(handsOn ? t.handsOn : t.hands)}</button>`}
      <button class="chip ${s.sound ? 'on' : ''}" data-act="sound" aria-pressed="${s.sound}">${s.sound ? '♪' : '♪̸'} ${esc(t.sound)}</button>
      <button class="chip" data-act="lang">${esc(t.other)}</button>`;

    // guide
    const g = this.el.guide;
    if (s.guide && !s.welcome) { g.textContent = t.guide[s.guide]; g.classList.add('show'); }
    else g.classList.remove('show');

    // hints
    const list = (handsOn && s.cam === 'on' ? t.hintsHands : t.hintsMouse)[s.stage];
    this.el.hints.classList.toggle('closed', !this.hintsOpen);
    this.el.hints.innerHTML = `
      <button class="card-head" data-ui="hints"><span>${esc(t.hints)}</span><span class="chev">▾</span></button>
      <ul>${list.map(([i, a, b]) => `<li><div class="ico ${/\p{Extended_Pictographic}/u.test(i) ? '' : 'key'}">${esc(i)}</div><div><b>${esc(a)}</b><span class="d">${esc(b)}</span></div></li>`).join('')}</ul>`;

    // camera card
    const camShown = s.cam !== 'off';
    this.el.cam.hidden = !camShown;
    this.el.cam.classList.toggle('closed', !this.camOpen);
    this.el.camTitle.innerHTML = `${esc(t.camera)}${s.cam === 'on' && s.handSeen ? `<span class="badge">●</span>` : ''}`;
    const veil = this.el.veil;
    const veilText = s.cam === 'on' ? (s.handSeen ? '' : t.cam.on) : t.cam[s.cam];
    veil.textContent = veilText;
    veil.style.display = veilText ? '' : 'none';
    this.el.camNote.textContent = t.camNote;

    // tools
    let tools = '';
    if (s.stage === 'knead') {
      tools = `<button class="chip ${s.shape === 'bread' ? 'on' : ''}" data-act="shape:bread">${esc(t.loaf)}</button>
        <button class="chip ${s.shape === 'muffin' ? 'on' : ''}" data-act="shape:muffin">${esc(t.muffin)}</button>
        <button class="chip" data-act="reset">↺ ${esc(t.reset)}</button>`;
    } else if (s.stage === 'season') {
      tools = `<button class="chip ${s.tool === 'cin' ? 'on' : ''}" data-act="tool:cin"><span class="dot" style="background:#7a4322"></span>${esc(t.cinnamon)}</button>
        <button class="chip ${s.tool === 'butter' ? 'on' : ''}" data-act="tool:butter"><span class="dot" style="background:#f0c64f"></span>${esc(t.butter)}</button>`;
    } else if (s.stage === 'done') {
      tools = `<button class="chip" data-act="save">⤓ ${esc(t.save)}</button>`;
    }
    this.el.tools.innerHTML = tools;

    // steps
    const idx = STAGES.indexOf(s.stage);
    const nextLabel = s.busy && (s.stage === 'proof' || s.stage === 'bake') ? t.busy[s.stage] : t.next[s.stage];
    this.el.steps.innerHTML = `
      <button class="back" data-act="back" ${idx === 0 ? 'disabled' : ''}>‹ ${esc(t.back)}</button>
      <ol class="dots">${STAGES.map((st, i) =>
        `<li class="${i < idx ? 'past' : i === idx ? 'now' : ''}"><button ${i < idx ? `data-act="goto:${st}"` : 'tabindex="-1"'} ${i === idx ? 'aria-current="step"' : ''}><i></i><span>${esc(t.stages[st])}</span></button></li>`).join('')}</ol>
      <button class="primary" data-act="next" ${s.busy ? 'disabled' : ''}>${esc(nextLabel)}${s.busy ? '' : ' ›'}</button>`;

    // welcome
    const w = this.el.welcome;
    w.classList.toggle('hide', !s.welcome);
    if (s.welcome) {
      w.innerHTML = `<div class="box panel">
        <h1>${esc(t.title)}</h1>
        <p>${esc(t.intro)}</p>
        ${s.mobile ? `<div class="note">${esc(t.mobile)}</div>` : ''}
        <div class="acts">
          ${s.mobile ? '' : `<button class="primary" data-act="hands">${esc(t.useHands)}</button>`}
          <button class="${s.mobile ? 'primary' : 'ghost'}" data-act="mouse">${esc(s.mobile ? t.start : t.useMouse)}</button>
        </div>
        <p class="fine"><span>🔒</span><span>${esc(t.privacy)}</span></p>
      </div>`;
    }

    // error toast when the camera could not be used
    const toast = this.el.toast;
    const isErr = s.cam !== 'off' && s.cam !== 'on' && s.cam !== 'loading';
    toast.textContent = isErr ? t.cam[s.cam] : '';
    toast.classList.toggle('show', isErr && !s.welcome);
    if (isErr) this.el.cam.hidden = true;
  }
}
