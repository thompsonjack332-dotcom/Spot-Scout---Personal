
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const FILE = process.env.REPORTS_FILE ||
  path.join(__dirname, "../../data/reports.json");

let pending = Promise.resolve();

async function readStore() {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      return { spots: [], reports: [] };
    }
    throw error;
  }
}

async function updateStore(updater) {
  const operation = pending.then(async () => {
    const store = await readStore();
    const result = await updater(store);

    await fs.mkdir(path.dirname(FILE), { recursive: true });

    const temporaryFile = `${FILE}.${randomUUID()}.tmp`;

    try {
      await fs.writeFile(
        temporaryFile,
        JSON.stringify(store, null, 2),
        "utf8"
      );

      await fs.rename(temporaryFile, FILE);
    } finally {
      await fs.rm(temporaryFile, { force: true });
    }

    return result;
  });

  pending = operation.then(
    () => undefined,
    () => undefined
  );

  return operation;
}

async function getStore() {
  await pending;
  return readStore();
}

module.exports = { getStore, updateStore };
