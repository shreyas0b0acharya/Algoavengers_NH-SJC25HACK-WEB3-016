// backend/index.js
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

/* --- Helpers --- */
function randHex(len = 8) {
  const hex = '0123456789abcdef';
  let s = '0x';
  for (let i = 0; i < len; i++) s += hex[Math.floor(Math.random() * hex.length)];
  return s;
}

function randomGas() {
  return Math.floor(20 + Math.random() * 180);
}

function randFloat(max = 5, fixed = 4) {
  return (Math.random() * max).toFixed(fixed);
}

/* --- In-memory store (for demo) --- */
const store = {
  totalTx: 0,
  totalAttacks: 0,
  totalLossEth: 0,
  attacksPerHour: generateInitialHourly(), // array of last 12 hours
  recentAttacks: [], // keep small list for attack feed
};

function generateInitialHourly() {
  // create 12 hourly buckets (older -> newer)
  const arr = [];
  for (let i = 11; i >= 0; i--) {
    arr.push({ hourLabel: `-${i}h`, attacks: Math.floor(Math.random() * 4) });
  }
  return arr;
}

function maybeAttack() {
  // base 10% but bump randomly so demo has traction
  return Math.random() < 0.12;
}

/* --- Test root route --- */
app.get('/', (req, res) => {
  res.send('MEV Shield fake backend (metrics + live feed) 🚀');
});

/* --- live-feed: returns one tx item (frontend polls every 2s) --- */
app.get('/api/live-feed', (req, res) => {
  const item = {
    txHash: randHex(64),
    from: randHex(20),
    to: randHex(20),
    gasFee: randomGas(),
    valueEth: randFloat(5, 4),
    ts: Date.now(),
  };

  store.totalTx++;

  if (maybeAttack()) {
    const loss = parseFloat(randFloat(3, 4));
    const attackObj = {
      type: ['Sandwich', 'Front-run', 'Arbitrage'][Math.floor(Math.random()*3)],
      victim: randHex(20),
      loss: loss.toFixed(4),
      ts: Date.now()
    };
    item.attack = attackObj;

    // update store aggregates
    store.totalAttacks++;
    store.totalLossEth += loss;

    // push into recentAttacks, keep last 50
    store.recentAttacks.unshift(item);
    if (store.recentAttacks.length > 50) store.recentAttacks.pop();

    // increment latest hour bucket
    if (store.attacksPerHour.length === 0) {
      store.attacksPerHour.push({ hourLabel: '-0h', attacks: 1 });
    } else {
      // increment last bucket
      store.attacksPerHour[store.attacksPerHour.length - 1].attacks += 1;
      // keep only last 12
      if (store.attacksPerHour.length > 12) store.attacksPerHour.shift();
    }
  }

  res.json(item);
});

/* --- simulate endpoint (POST) --- */
app.post('/api/simulate', async (req, res) => {
  await new Promise(r => setTimeout(r, 2000));
  // simulate realistic output; sometimes high
  const possible = ['LOW', 'MEDIUM', 'HIGH'];
  const pick = Math.random() < 0.25 ? 'HIGH' : (Math.random() < 0.5 ? 'MEDIUM' : 'LOW');
  const estimated_loss = (pick === 'HIGH') ? (50 + Math.random()*200).toFixed(2) : (Math.random()*10).toFixed(2);
  res.json({
    risk: pick,
    estimated_loss,
    message: pick === 'HIGH' ? 'Sandwich Attack Detected!' : (pick === 'MEDIUM' ? 'Suspicious pattern' : 'Low risk')
  });
});

/* --- send-secure endpoint (POST) --- */
app.post('/api/send-secure', async (req, res) => {
  await new Promise(r => setTimeout(r, 3000));
  res.json({
    status: 'Success',
    tx_hash: randHex(64),
    message: 'Relayed via private relayer (demo)'
  });
});

/* --- metrics endpoint: totals + attacksPerHour + growth --- */
app.get('/api/metrics', (req, res) => {
  // compute some demo growth%: compare last 3 buckets vs previous 3
  const arr = store.attacksPerHour.slice(-12); // last up to 12
  const last3 = arr.slice(-3);
  const prev3 = arr.slice(-6, -3);
  const sum = a => a.reduce((s, x) => s + (x.attacks || 0), 0);
  const lastSum = sum(last3);
  const prevSum = sum(prev3) || 1; // avoid divide by zero
  const growth = ((lastSum - prevSum) / prevSum) * 100;

  res.json({
    totalTx: store.totalTx,
    totalAttacks: store.totalAttacks,
    totalLossEth: Number(store.totalLossEth.toFixed(4)),
    attacksPerHour: arr.map(a => ({ hour: a.hourLabel, attacks: a.attacks })),
    tractionGrowthPercent: Number(growth.toFixed(2)),
    usersProtected: 1200 + Math.floor(store.totalTx / 10) // fake users number for traction KPI
  });
});

/* --- Start server --- */
app.listen(PORT, () => {
  console.log(`✅ Fake backend with metrics running on http://localhost:${PORT}`);
});
