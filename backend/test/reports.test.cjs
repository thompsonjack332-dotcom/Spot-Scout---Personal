
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const testDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), "parking-reports-test-")
);

// Use isolated test storage, not the real project data.
process.env.REPORTS_FILE = path.join(testDirectory, "reports.json");

const request = require("supertest");
const app = require("../src/server");
const { RegisterUser } = require("../src/auth/loginSystems");

const PASSWORD = "TestPassword123!";

async function login(email, password) {
  const response = await request(app)
    .post("/api/login")
    .send({ username: email, password });

  expect(response.status).toBe(200);

  return response.headers["set-cookie"][0].split(";")[0];
}

afterAll(() => {
  delete process.env.REPORTS_FILE;
  fs.rmSync(testDirectory, {
    recursive: true,
    force: true
  });
});

describe("User Spot Reporting", () => {
  let ownerCookie;
  let otherCookie;
  let spotID;
  let reportID;

  beforeAll(async () => {
    RegisterUser("report-owner@example.com", PASSWORD);
    RegisterUser("report-other@example.com", PASSWORD);

    ownerCookie = await login(
      "report-owner@example.com",
      PASSWORD
    );

    otherCookie = await login(
      "report-other@example.com",
      PASSWORD
    );
  });

  test("owner can create a user spot", async () => {
    const response = await request(app)
      .post("/api/reports/spots")
      .set("Cookie", ownerCookie)
      .send({
        name: "Reporting Test Lot",
        location: { lat: 39.6295, lng: -79.9559 },
        price: 0,
        hours: "24/7"
      });

    expect(response.status).toBe(201);
    spotID = response.body.spotID;
    expect(spotID).toBeDefined();
  });

  test("another user can report the spot", async () => {
    const response = await request(app)
      .post("/api/reports")
      .set("Cookie", otherCookie)
      .send({
        spotID,
        reason: "This spot no longer exists."
      });

    expect(response.status).toBe(201);
    reportID = response.body.reportID;
    expect(reportID).toBeDefined();
  });

  test("owner can view their report", async () => {
    const response = await request(app)
      .get("/api/reports")
      .set("Cookie", ownerCookie);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ reportID, spotID })
      ])
    );
  });

  test("another user cannot view the owner's report", async () => {
    const response = await request(app)
      .get("/api/reports")
      .set("Cookie", otherCookie);

    expect(response.status).toBe(200);
    expect(
      response.body.some(r => r.reportID === reportID)
    ).toBe(false);
  });

  test("another user cannot resolve the owner's report", async () => {
    const response = await request(app)
      .patch(`/api/reports/${reportID}`)
      .set("Cookie", otherCookie);

    expect(response.status).toBe(404);
  });

  test("owner can resolve their own report", async () => {
    const response = await request(app)
      .patch(`/api/reports/${reportID}`)
      .set("Cookie", ownerCookie);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("resolved");
  });

  test("unauthenticated users cannot view reports", async () => {
    const response = await request(app)
      .get("/api/reports");

    expect(response.status).toBe(401);
  });
});
