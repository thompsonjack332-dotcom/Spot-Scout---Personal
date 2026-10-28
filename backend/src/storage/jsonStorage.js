
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const DATA_FILE =
  process.env.STORAGE_FILE ||
  path.join(__dirname, "../../data/storage.json");

function initialData() {
  return {
    spots: [],
    preferences: {},
    saved: {}
  };
}

let pending = Promise.resolve();

async function readData() {
  try {
    const contents = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(contents);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }

    return initialData();
  }
}

async function writeData(data) {
  await fs.mkdir(path.dirname(DATA_FILE), {
    recursive: true
  });

  const temporaryFile = `${DATA_FILE}.${randomUUID()}.tmp`;

  try {
    await fs.writeFile(
      temporaryFile,
      JSON.stringify(data, null, 2),
      "utf8"
    );

    await fs.rename(temporaryFile, DATA_FILE);
  } finally {
    await fs.rm(temporaryFile, { force: true });
  }
}

function updateData(updater) {
  const operation = pending.then(async () => {
    const data = await readData();
    const result = await updater(data);

    await writeData(data);
    return result;
  });

  pending = operation.then(
    () => undefined,
    () => undefined
  );

  return operation;
}

async function getData() {
  await pending;
  return readData();
}

module.exports = {
  getData,
  updateData
};
