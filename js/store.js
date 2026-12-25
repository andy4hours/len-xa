import { iso } from './program.js';
const KEY = 'xa.v1';
const fresh = () => ({ v: 1, ready: false, start: iso(new Date()), freqLog: [], level: 0, loc: 'home', eq: { home: ['db', 'bench'], park: ['bar', 'bench'] }, tier: {}, target: {}, kg: {}, log: [], xp: 0, quest: {}, plan: {}, moves: [], makeup: {}, badges: [], anchor: '', time: '18:00', voice: true, face: 'user' });
let mem;
export function load() { if (mem) return mem; try { mem = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { mem = fresh(); } if (mem.ready && !mem.rules) mem.rules = iso(new Date()); return mem; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); return true; } catch { return false; } }
export function reset() { mem = fresh(); save(); }
export function restore(txt) { const d = JSON.parse(txt); if (d?.v !== 1 || !Array.isArray(d.log) || !Array.isArray(d.freqLog) || !d.freqLog.length) throw new Error('Tệp không phải bản sao lưu của app'); mem = { ...fresh(), ...d }; mem.rules ||= iso(new Date()); save(); }
