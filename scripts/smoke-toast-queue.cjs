/**
 * Node smoke test — uygulamanın kullandığı gerçek ToastQueue + legacy mapper.
 * Çalıştır: npm test
 */
const assert = require('assert');
const {
  createToastQueue,
} = require('../src/main/toast/ToastQueue');
const {
  mapLegacyToastConfig,
} = require('../src/main/toast/mapLegacyToastConfig');
const {
  clampSheetHeight,
  getAppleToastStackStyle,
  getPanelInsets,
} = require('../src/main/shared/viewport');
const packageManifest = require('../package.json');

// --- tests ---
assert.strictEqual(
  packageManifest.files.some(path => path === 'examples' || path.startsWith('examples/')),
  false,
  'examples must stay out of the npm package',
);

const q = createToastQueue();
let s = q.enqueue({id: '1'}, {mode: 'stack', maxVisible: 2});
s = q.enqueue({id: '2'}, {mode: 'stack', maxVisible: 2});
s = q.enqueue({id: '3'}, {mode: 'stack', maxVisible: 2});
assert.strictEqual(s.visible.length, 2, 'stack maxVisible=2');
assert.strictEqual(s.pending.length, 1, 'overflow pending');

s = q.dismiss('1');
assert.strictEqual(s.visible.map(x => x.id).join(','), '2,3', 'promote after dismiss');

// Queue yeni kartı öne alır; stack grubu queue kapanınca geri gelir.
const q2 = createToastQueue();
q2.enqueue({id: 'a'}, {mode: 'stack', maxVisible: 3});
q2.enqueue({id: 'b'}, {mode: 'stack', maxVisible: 3});
s = q2.enqueue({id: 'legacy'}, {mode: 'queue'});
assert.strictEqual(s.visible.length, 1, 'queue interrupts to 1 visible');
assert.strictEqual(s.visible[0].id, 'legacy');
assert.strictEqual(s.pending.length, 2, 'previous parked in pending');
s = q2.dismiss('legacy');
assert.strictEqual(s.visible.map(x => x.id).join(','), 'a,b', 'stack resumes after queue');

// Art arda queue çağrıları hiçbir zaman aynı anda görünmez.
const q3 = createToastQueue();
q3.enqueue({id: 'queue-a'}, {mode: 'queue'});
q3.enqueue({id: 'queue-b'}, {mode: 'queue'});
s = q3.enqueue({id: 'queue-c'}, {mode: 'queue'});
assert.deepStrictEqual(s.visible.map(x => x.id), ['queue-c']);
s = q3.dismiss('queue-c');
assert.deepStrictEqual(s.visible.map(x => x.id), ['queue-b']);
s = q3.dismiss('queue-b');
assert.deepStrictEqual(s.visible.map(x => x.id), ['queue-a']);

// Aktif queue sırasında gelen stack kartı beklemeli.
const q4 = createToastQueue();
q4.enqueue({id: 'queue'}, {mode: 'queue'});
s = q4.enqueue({id: 'stack'}, {mode: 'stack', maxVisible: 3});
assert.deepStrictEqual(s.visible.map(x => x.id), ['queue']);
assert.deepStrictEqual(s.pending.map(x => x.id), ['stack']);

// Aynı id içerik olarak güncellenir, yeni kart oluşturmaz.
const q5 = createToastQueue();
q5.enqueue({id: 'same', message: 'old'}, {mode: 'stack'});
s = q5.enqueue({id: 'same', message: 'new'}, {mode: 'stack'});
assert.strictEqual(s.visible.length, 1);
assert.strictEqual(s.visible[0].message, 'new');

// clear görünür ve bekleyen tüm öğeleri döndürür.
const q6 = createToastQueue();
q6.enqueue({id: 'visible'}, {mode: 'stack', maxVisible: 1});
q6.enqueue({id: 'pending'}, {mode: 'stack', maxVisible: 1});
s = q6.clear();
assert.deepStrictEqual(s.removed.map(x => x.id), ['visible', 'pending']);
assert.strictEqual(s.visible.length, 0);
assert.strictEqual(s.pending.length, 0);

const legacy = mapLegacyToastConfig({
  id: 0,
  title: 'T',
  text: 'Hello',
  position: 'top',
  timing: 3000,
  backgroundColor: '#702c91',
});
assert.strictEqual(legacy.id, '0');
assert.strictEqual(legacy.position, 'top');
assert.strictEqual(legacy.message, 'Hello');
assert.strictEqual(legacy.mode, 'stack');
assert.strictEqual(legacy.duration, 3000);

console.log('OK — ToastQueue + legacy map smoke passed');

// Geometry shared by native overlays, including a safe area that changes with the window.
const innerInsets = {top: 12, right: 72, bottom: 21, left: 8};
const outerInsets = {top: 0, right: 43, bottom: 0, left: 2};
assert.deepStrictEqual(getAppleToastStackStyle({isTop: true, isRight: true}, 10, 951, innerInsets), {
  position: 'absolute', top: 22, right: 88, width: 360,
});
assert.deepStrictEqual(getAppleToastStackStyle({isTop: true, isRight: true}, 10, 390, outerInsets), {
  position: 'absolute', top: 10, right: 59, width: 313,
});
assert.deepStrictEqual(getAppleToastStackStyle({isLeft: true}, 10, 390, outerInsets), {
  position: 'absolute', bottom: 10, left: 18, width: 313,
});
assert.deepStrictEqual(getAppleToastStackStyle({isCenter: true}, 10, 951, innerInsets), {
  position: 'absolute', left: 24, right: 88, top: 12, bottom: 21, justifyContent: 'center',
});
assert.deepStrictEqual(getPanelInsets(innerInsets, 'right', 951, 669, 420), {
  paddingTop: 12, paddingRight: 72, paddingBottom: 21, paddingLeft: 0,
});
assert.deepStrictEqual(getPanelInsets(outerInsets, 'left', 390, 678, 380), {
  paddingTop: 0, paddingRight: 33, paddingBottom: 0, paddingLeft: 2,
});
assert.deepStrictEqual(getPanelInsets(innerInsets, 'top', 951, 669, 660), {
  paddingTop: 12, paddingRight: 72, paddingBottom: 12, paddingLeft: 8,
});
assert.strictEqual(clampSheetHeight(600, null, 320, 100, 0.92), 294);
assert.strictEqual(clampSheetHeight(600, null, 700, 100, 0.92), 600);
assert.strictEqual(clampSheetHeight(600, 700, 40, 100, 0.92), 40);
console.log('OK — adaptive overlay geometry passed');
