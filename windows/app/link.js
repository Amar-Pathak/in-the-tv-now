// Direct messages between devices on the same WiFi. No server and no internet.
const dgram = require('node:dgram');
const { parse } = require('./roam.js');
const { Gate } = require('./gate.js');
const PORT = Number(process.env.DOG_PORT) || 41834; // another number keeps test copies apart from the real ones
const SEEN_FOR = 10000,
  APART = 60;

function link(onMessage, onProblem) {
  const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true }),
    gate = new Gate();
  const known = new Map(); // devices heard lately, so we can also write to them directly
  let closed = false;
  socket.on('message', (bytes, { address }) => {
    if (!gate.lets(address, known.has(address), Date.now())) return;
    const m = parse(bytes);
    if (m && onMessage(m, address)) known.set(address, Date.now());
  });
  socket.on('error', (e) => onProblem(e));
  socket.bind(PORT, () => socket.setBroadcast(true));
  return {
    send(message) {
      const bytes = Buffer.from(JSON.stringify(message)),
        now = Date.now();
      const all = gate.broadcasts(now),
        post = (list) => {
          if (!closed) for (const address of list) socket.send(bytes, PORT, address, () => {});
        }; // a lost message is fine, the next one repeats it
      for (const [address, seen] of known) if (now - seen > SEEN_FOR) known.delete(address);
      post(all);
      const direct = [...known.keys()].filter((a) => !all.has(a));
      if (direct.length) setTimeout(post, APART, direct); // WiFi loses messages in bursts, so the second copy goes a moment later
    },
    close() {
      closed = true;
      socket.close();
    },
  };
}
module.exports = { link };
