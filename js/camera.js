// Camera + MediaPipe Pose. Mọi thứ chạy trên máy, hình ảnh không được gửi đi hay lưu lại.
import { Coach } from './coach.js';
let lmkP; const base = new URL('../vendor/mp/', import.meta.url).href;
export const MODEL_FILES = ['vision_bundle.mjs', 'vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'pose_landmarker_lite.task'].map(f => base + f);
export function landmarker() {
  return lmkP ||= (async () => {
    const { PoseLandmarker } = await import(base + 'vision_bundle.mjs');
    const files = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
    const mk = delegate => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: base + 'pose_landmarker_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 });
    try { return await mk('GPU'); } catch { return await mk('CPU'); }
  })().catch(e => { lmkP = null; throw e; });
}
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
let lastTs = 0;
export class Tracker {
  constructor({ video, canvas, ex, facing = 'user', onFrame }) { Object.assign(this, { video, canvas, ex, facing, onFrame }); this.coach = new Coach(ex); this.on = false; }
  async start(file) {
    this.on = true;
    if (file) { this.url = URL.createObjectURL(file); this.video.srcObject = null; this.video.src = this.url; this.facing = 'file'; }
    else {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Trình duyệt chặn camera. Mở app bằng địa chỉ https:// hoặc localhost.');
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: this.facing, width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
      if (!this.on) return this.stop();
      this.video.srcObject = this.stream;
    }
    this.video.muted = true; this.video.playsInline = true; await this.video.play();
    this.lm = await landmarker(); if (!this.on) return;
    if (file) { this.video.currentTime = 0; await this.video.play(); }
    this.#loop();
  }
  #loop() {
    if (!this.on) return;
    const v = this.video;
    if (v.readyState >= 2 && v.currentTime !== this.vt) {
      this.vt = v.currentTime;
      const now = Math.max(performance.now(), lastTs + 1); lastTs = now;
      let lm; try { lm = this.lm.detectForVideo(v, now).landmarks?.[0]; } catch (e) { this.err = e; }
      // Video quay sẵn: dùng thời gian của video để tốc độ máy không ảnh hưởng điểm nhịp
      const s = this.coach.push(lm, this.facing === 'file' ? v.currentTime * 1000 + 1 : now, v.videoWidth / v.videoHeight);
      this.#paint(lm, s); this.onFrame(s, this.coach);
    }
    if (this.facing === 'file' && v.ended) { this.on = false; this.onFrame({ events: [{ type: 'end' }], count: this.coach.count, status: 'end', p: 0 }, this.coach); return; }
    this.raf = requestAnimationFrame(() => this.#loop());
  }
  #paint(lm, s) {
    const c = this.canvas, v = this.video; if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
    const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); if (!lm) return;
    const bad = new Set(s.faultJoints), u = c.height / 720; x.lineCap = 'round';
    for (const [a, b] of BONES) { const A = lm[a], B = lm[b]; if (Math.min(A.visibility ?? 1, B.visibility ?? 1) < .4) continue; x.strokeStyle = bad.has(a) || bad.has(b) ? '#ff5f0f' : s.status === 'ok' ? '#3ccb92' : '#ffffff'; x.lineWidth = 6 * u; x.beginPath(); x.moveTo(A.x * c.width, A.y * c.height); x.lineTo(B.x * c.width, B.y * c.height); x.stroke(); }
    for (let i = 11; i < 33; i++) { const q = lm[i]; if ((q.visibility ?? 1) < .4 || (i > 16 && i < 23)) continue; x.fillStyle = bad.has(i) ? '#ff5f0f' : '#fff'; x.beginPath(); x.arc(q.x * c.width, q.y * c.height, (bad.has(i) ? 13 : 7) * u, 0, 7); x.fill(); }
  }
  stop() { this.on = false; cancelAnimationFrame(this.raf); this.stream?.getTracks().forEach(t => t.stop()); this.video.pause(); this.video.srcObject = null; if (this.url) { URL.revokeObjectURL(this.url); this.video.removeAttribute('src'); } }
}
let voice; const pickVoice = () => voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('vi'));
if ('speechSynthesis' in globalThis) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
let lastSay = 0, lastTxt = '';
export function say(txt, on, urgent) {
  if (!on || !('speechSynthesis' in globalThis)) return; const t = Date.now();
  if (!urgent && (speechSynthesis.speaking || (txt === lastTxt && t - lastSay < 5000))) return;
  if (urgent) speechSynthesis.cancel(); lastSay = t; lastTxt = txt;
  const u = new SpeechSynthesisUtterance(txt); u.lang = 'vi-VN'; if (voice) u.voice = voice; u.rate = 1.1; speechSynthesis.speak(u);
}
let ac; export function beep(f = 660, d = .12) { try { ac ||= new AudioContext(); ac.resume(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.18, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch { } }
