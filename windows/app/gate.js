// Which messages are read at all: only from the home network, and only so many a second.
const os = require('node:os');
const EACH = 60,
  NEW = 40,
  FRESH = 5000; // messages from one device, and new devices, in a second

const number = (ip) => ip.split('.').reduce((n, part) => n * 256 + Number(part), 0);
const text = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
/** The addresses routers give out at home. */
const isHome = (n) => n >>> 24 === 10 || n >>> 20 === 0xac1 || n >>> 16 === 0xc0a8 || n >>> 16 === 0xa9fe;

function networks() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a.family === 'IPv4' && !a.internal)
    .map((a) => ({ ip: number(a.address), mask: number(a.netmask) }))
    .filter((a) => isHome(a.ip));
}

class Gate {
  constructor(read = networks) {
    this.read = read;
    this.list = [];
    this.readAt = -Infinity;
    this.second = -1;
    this.counts = new Map();
    this.newcomers = 0;
  }
  near(now) {
    if (now - this.readAt > FRESH) {
      this.list = this.read();
      this.readAt = now;
    }
    return this.list;
  }
  /** known: we already talk to this device, so newcomers can't push it out. */
  lets(address, known, now) {
    const second = Math.floor(now / 1000);
    if (second !== this.second) {
      this.second = second;
      this.counts.clear();
      this.newcomers = 0;
    }
    const count = this.counts.get(address) ?? 0;
    if (count >= EACH) return false;
    if (!count) {
      const n = number(address);
      if (!this.near(now).some((a) => ((n ^ a.ip) & a.mask) === 0) || (!known && ++this.newcomers > NEW)) return false;
    }
    this.counts.set(address, count + 1);
    return true;
  }
  broadcasts(now) {
    return new Set(this.near(now).map((a) => text((a.ip | ~a.mask) >>> 0)));
  }
}
module.exports = { Gate, number };
