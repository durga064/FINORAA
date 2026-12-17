import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabaseStore } from '../src/database.js';

function seedDatabase() {
  return {
    user: { id: 'u_1', name: 'Demo', monthlyIncome: 50000, totalBalance: 100000 },
    healthScore: { score: 80, grade: 'Good', breakdown: {} },
    transactions: [],
    budgets: [],
    bills: [],
    goals: [],
    anomalies: [],
    notifications: [],
    debtLoans: [],
    debtCreditCards: [],
    debtReceivables: [],
    debtBorrowed: []
  };
}

test('first-time initialization creates runtime database from seed', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'finoraa-db-'));
  const seedFile = path.join(dir, 'seed.json');
  const runtimeFile = path.join(dir, 'runtime.json');
  fs.writeFileSync(seedFile, JSON.stringify(seedDatabase()));
  const store = createDatabaseStore({ seedFile, runtimeFile });

  const result = store.initialize();
  assert.equal(result.initialized, true);
  assert.equal(result.reason, 'missing');
  assert.equal(store.read().user.name, 'Demo');
  assert.equal(fs.existsSync(runtimeFile), true);
});

test('normal restart preserves runtime database mutations', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'finoraa-db-'));
  const seedFile = path.join(dir, 'seed.json');
  const runtimeFile = path.join(dir, 'runtime.json');
  fs.writeFileSync(seedFile, JSON.stringify(seedDatabase()));
  const store = createDatabaseStore({ seedFile, runtimeFile });
  store.initialize();

  const database = store.read();
  database.user.name = 'Updated User';
  store.write(database);

  const restartedStore = createDatabaseStore({ seedFile, runtimeFile });
  assert.equal(restartedStore.initialize().initialized, false);
  assert.equal(restartedStore.read().user.name, 'Updated User');
});

test('demo reset restores seed without modifying seed file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'finoraa-db-'));
  const seedFile = path.join(dir, 'seed.json');
  const runtimeFile = path.join(dir, 'runtime.json');
  const seed = seedDatabase();
  fs.writeFileSync(seedFile, JSON.stringify(seed));
  const store = createDatabaseStore({ seedFile, runtimeFile });
  store.initialize();

  const changed = store.read();
  changed.user.name = 'Mutated';
  changed.goals.push({ id: 'g_mutated' });
  store.write(changed);

  const reset = store.reset();
  assert.equal(reset.user.name, 'Demo');
  assert.equal(reset.goals.length, 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(seedFile, 'utf8')), seed);
});

test('corrupt runtime database is backed up and regenerated safely', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'finoraa-db-'));
  const seedFile = path.join(dir, 'seed.json');
  const runtimeFile = path.join(dir, 'runtime.json');
  fs.writeFileSync(seedFile, JSON.stringify(seedDatabase()));
  fs.writeFileSync(runtimeFile, '{bad json');

  const store = createDatabaseStore({ seedFile, runtimeFile });
  const result = store.initialize();
  assert.equal(result.initialized, true);
  assert.equal(result.reason, 'corrupt');
  assert.equal(store.read().user.name, 'Demo');
  assert.equal(fs.readdirSync(dir).some(name => name.includes('.corrupt-')), true);
});

test('invalid database structure is rejected before write', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'finoraa-db-'));
  const seedFile = path.join(dir, 'seed.json');
  const runtimeFile = path.join(dir, 'runtime.json');
  fs.writeFileSync(seedFile, JSON.stringify(seedDatabase()));
  const store = createDatabaseStore({ seedFile, runtimeFile });
  store.initialize();

  assert.throws(
    () => store.write({ user: {} }),
    error => error.code === 'INVALID_DATABASE'
  );
});
