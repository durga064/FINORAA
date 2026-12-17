import fs from 'fs';
import path from 'path';

export const REQUIRED_COLLECTIONS = [
  'user',
  'healthScore',
  'transactions',
  'budgets',
  'bills',
  'goals',
  'anomalies',
  'notifications',
  'debtLoans',
  'debtCreditCards',
  'debtReceivables',
  'debtBorrowed'
];

export class DatabaseError extends Error {
  constructor(message, code = 'DATABASE_ERROR', cause) {
    super(message);
    this.name = 'DatabaseError';
    this.code = code;
    this.cause = cause;
  }
}

export function validateDatabase(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new DatabaseError('Database must be a JSON object', 'INVALID_DATABASE');
  }

  for (const key of REQUIRED_COLLECTIONS) {
    if (!(key in data)) {
      throw new DatabaseError(`Database is missing "${key}"`, 'INVALID_DATABASE');
    }
  }

  for (const key of ['transactions', 'budgets', 'bills', 'goals', 'anomalies', 'notifications', 'debtLoans', 'debtCreditCards', 'debtReceivables', 'debtBorrowed']) {
    if (!Array.isArray(data[key])) {
      throw new DatabaseError(`"${key}" must be an array`, 'INVALID_DATABASE');
    }
  }

  if (!data.user || typeof data.user !== 'object' || Array.isArray(data.user)) {
    throw new DatabaseError('"user" must be an object', 'INVALID_DATABASE');
  }
  if (!data.healthScore || typeof data.healthScore !== 'object' || Array.isArray(data.healthScore)) {
    throw new DatabaseError('"healthScore" must be an object', 'INVALID_DATABASE');
  }

  return data;
}

export function createDatabaseStore({ seedFile, runtimeFile, fsImpl = fs }) {
  function ensureParentDirectory(file) {
    fsImpl.mkdirSync(path.dirname(file), { recursive: true });
  }

  function backupCorruptFile() {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backup = `${runtimeFile}.corrupt-${stamp}`;
    if (fsImpl.existsSync(runtimeFile)) {
      fsImpl.copyFileSync(runtimeFile, backup);
    }
  }

  function copySeedToRuntime(reason) {
    if (!fsImpl.existsSync(seedFile)) {
      throw new DatabaseError('The immutable demo seed file is missing', 'SEED_MISSING');
    }

    let seed;
    try {
      seed = validateDatabase(JSON.parse(fsImpl.readFileSync(seedFile, 'utf8')));
    } catch (error) {
      throw new DatabaseError('The demo seed file is invalid', 'INVALID_SEED', error);
    }

    ensureParentDirectory(runtimeFile);
    const tempFile = `${runtimeFile}.${process.pid}.tmp`;
    fsImpl.writeFileSync(tempFile, `${JSON.stringify(seed, null, 2)}\n`, 'utf8');
    fsImpl.renameSync(tempFile, runtimeFile);
    return { data: JSON.parse(JSON.stringify(seed)), initialized: true, reason };
  }

  function initialize() {
    ensureParentDirectory(runtimeFile);
    if (!fsImpl.existsSync(runtimeFile)) {
      return copySeedToRuntime('missing');
    }

    try {
      const data = validateDatabase(JSON.parse(fsImpl.readFileSync(runtimeFile, 'utf8')));
      return { data, initialized: false, reason: null };
    } catch (error) {
      backupCorruptFile();
      return copySeedToRuntime('corrupt');
    }
  }

  function read() {
    try {
      if (!fsImpl.existsSync(runtimeFile)) {
        return initialize().data;
      }
      return validateDatabase(JSON.parse(fsImpl.readFileSync(runtimeFile, 'utf8')));
    } catch (error) {
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError('Unable to read the database', 'DATABASE_READ_FAILED', error);
    }
  }

  function write(data) {
    let validated;
    try {
      validated = validateDatabase(data);
    } catch (error) {
      throw error instanceof DatabaseError
        ? error
        : new DatabaseError('Invalid database structure', 'INVALID_DATABASE', error);
    }

    ensureParentDirectory(runtimeFile);
    const tempFile = `${runtimeFile}.${process.pid}.tmp`;
    try {
      fsImpl.writeFileSync(tempFile, `${JSON.stringify(validated, null, 2)}\n`, 'utf8');
      fsImpl.renameSync(tempFile, runtimeFile);
      return JSON.parse(JSON.stringify(validated));
    } catch (error) {
      try {
        if (fsImpl.existsSync(tempFile)) fsImpl.unlinkSync(tempFile);
      } catch {
        // Preserve the primary write error.
      }
      throw new DatabaseError('Unable to persist database changes', 'DATABASE_WRITE_FAILED', error);
    }
  }

  function reset() {
    // Always copy from seed.json; never use or overwrite the runtime file as the source.
    if (!fsImpl.existsSync(seedFile)) {
      throw new DatabaseError('The immutable demo seed file is missing', 'SEED_MISSING');
    }
    let seed;
    try {
      seed = validateDatabase(JSON.parse(fsImpl.readFileSync(seedFile, 'utf8')));
    } catch (error) {
      throw new DatabaseError('The demo seed file is invalid', 'INVALID_SEED', error);
    }
    return write(seed);
  }

  return { initialize, read, write, reset };
}
