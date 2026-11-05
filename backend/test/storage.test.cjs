
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const testDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), "parking-storage-test-")
);

const testFile = path.join(testDirectory, "storage.json");
const spotsFile = path.join(testDirectory, "spots.json");

// Use isolated test storage, not the real project data.
process.env.STORAGE_FILE = testFile;
process.env.SPOTS_FILE = spotsFile;

const request = require("supertest");
const app = require("../src/server");

const EMAIL = "student@example.com";
const PASSWORD = "Password123!";

let cookie;

beforeAll(async () => {
  const response = await request(app)
    .post("/api/login")
    .send({
      username: EMAIL,
      password: PASSWORD
    });

  expect(response.status).toBe(200);
  cookie = response.headers["set-cookie"][0].split(";")[0];
});

afterAll(() => {
  delete process.env.STORAGE_FILE;
  delete process.env.SPOTS_FILE;
  fs.rmSync(testDirectory, {
    recursive: true,
    force: true
  });
});

describe("Parking Spots API", () => {
  test("GET returns an array", async () => {
    const response = await request(app).get("/api/spots");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  });

  test("POST requires authentication", async () => {
    const response = await request(app)
      .post("/api/spots")
      .send({
        name: "Test Morgantown Lot",
        location: { lat: 39.6295, lng: -79.9559 },
        price: 0
      });

    expect(response.status).toBe(401);
  });

  test("POST creates a parking spot", async () => {
    const response = await request(app)
      .post("/api/spots")
      .set("Cookie", cookie)
      .send({
        name: "Test Morgantown Lot",
        location: { lat: 39.6295, lng: -79.9559 },
        price: 0
      });

    expect(response.status).toBe(201);
    expect(response.body.spot.name).toBe("Test Morgantown Lot");
    expect(response.body.spotID).toBeDefined();
  });

  test("rejects invalid coordinates", async () => {
    const response = await request(app)
      .post("/api/spots")
      .set("Cookie", cookie)
      .send({
        name: "Invalid Lot",
        location: { lat: 200, lng: -79.9559 },
        price: 0
      });

    expect(response.status).toBe(400);
  });
});

describe("Preferences API", () => {
  test("requires authentication", async () => {
    const response = await request(app)
      .get("/api/preferences");

    expect(response.status).toBe(401);
  });

  test("PUT saves preferences", async () => {
    const response = await request(app)
      .put("/api/preferences")
      .set("Cookie", cookie)
      .send({
        budget: 10,
        maxWalkTime: 15,
        permitType: "standard"
      });

    expect(response.status).toBe(200);
    expect(response.body.budget).toBe(10);
  });

  test("GET retrieves saved preferences", async () => {
    const response = await request(app)
      .get("/api/preferences")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);
    expect(response.body.maxWalkTime).toBe(15);
  });

  test("rejects invalid preferences", async () => {
    const response = await request(app)
      .put("/api/preferences")
      .set("Cookie", cookie)
      .send({
        budget: -5,
        maxWalkTime: 15,
        permitType: "standard"
      });

    expect(response.status).toBe(400);
  });
});

describe("Saved Locations API", () => {
  let savedId;

  test("requires authentication", async () => {
    const response = await request(app).get("/api/saved");

    expect(response.status).toBe(401);
  });

  test("POST saves a location", async () => {
    const response = await request(app)
      .post("/api/saved")
      .set("Cookie", cookie)
      .send({
        spotId: "test-lot-1",
        name: "Test Parking Lot"
      });

    expect(response.status).toBe(201);
    savedId = response.body.id;
  });

  test("GET retrieves saved locations", async () => {
    const response = await request(app)
      .get("/api/saved")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
  });

  test("rejects duplicate saved locations", async () => {
    const response = await request(app)
      .post("/api/saved")
      .set("Cookie", cookie)
      .send({
        spotId: "test-lot-1",
        name: "Test Parking Lot"
      });

    expect(response.status).toBe(409);
  });

  test("DELETE removes a saved location", async () => {
    const response = await request(app)
      .delete(`/api/saved/${savedId}`)
      .set("Cookie", cookie);

    expect(response.status).toBe(200);

    const remaining = await request(app)
      .get("/api/saved")
      .set("Cookie", cookie);

    expect(remaining.body).toHaveLength(0);
  });
});

describe("JSON Persistence", () => {
  test("creates a JSON file on disk", () => {
    expect(fs.existsSync(testFile)).toBe(true);
  });

  test("retains data when read from disk", () => {
    const data = JSON.parse(
      fs.readFileSync(testFile, "utf8")
    );
    const spots = JSON.parse(
      fs.readFileSync(spotsFile, "utf8")
    );

    expect(spots).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "Test Morgantown Lot"
        })
      ])
    );

    expect(data.preferences[EMAIL].budget).toBe(10);
    expect(data.saved[EMAIL]).toEqual([]);
  });
});
