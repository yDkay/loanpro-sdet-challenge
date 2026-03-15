import { buildUser } from "../support/helpers";

/**
 * Environment Isolation Tests
 *
 * These tests verify that /dev and /prod are fully isolated databases.
 * Unlike other spec files, this one uses ABSOLUTE URLs to hit both
 * environments directly, regardless of the baseUrl configuration.
 */

const BASE = "http://localhost:3000";
const DEV = `${BASE}/dev`;
const PROD = `${BASE}/prod`;
const AUTH_HEADER = { Authentication: "mysecrettoken" };

function cleanupEnv(envUrl: string) {
  cy.request({
    method: "GET",
    url: `${envUrl}/users`,
    failOnStatusCode: false,
  }).then((res) => {
    if (Array.isArray(res.body)) {
      res.body.forEach((user: { email: string }) => {
        cy.request({
          method: "DELETE",
          url: `${envUrl}/users/${encodeURIComponent(user.email)}`,
          headers: AUTH_HEADER,
          failOnStatusCode: false,
        });
      });
    }
  });
}

function createUserIn(envUrl: string, payload: any) {
  return cy.request({
    method: "POST",
    url: `${envUrl}/users`,
    body: payload,
    headers: { "Content-Type": "application/json" },
    failOnStatusCode: false,
  });
}

function listUsersIn(envUrl: string) {
  return cy.request({
    method: "GET",
    url: `${envUrl}/users`,
    failOnStatusCode: false,
  });
}

function getUserIn(envUrl: string, email: string) {
  return cy.request({
    method: "GET",
    url: `${envUrl}/users/${encodeURIComponent(email)}`,
    failOnStatusCode: false,
  });
}

function updateUserIn(envUrl: string, email: string, payload: any) {
  return cy.request({
    method: "PUT",
    url: `${envUrl}/users/${encodeURIComponent(email)}`,
    body: payload,
    headers: { "Content-Type": "application/json" },
    failOnStatusCode: false,
  });
}

function deleteUserIn(envUrl: string, email: string) {
  return cy.request({
    method: "DELETE",
    url: `${envUrl}/users/${encodeURIComponent(email)}`,
    headers: AUTH_HEADER,
    failOnStatusCode: false,
  });
}

describe("Environment Isolation - dev vs prod", () => {
  beforeEach(() => {
    cleanupEnv(DEV);
    cleanupEnv(PROD);
  });

  it("should not expose a dev user in prod", () => {
    const user = buildUser();

    createUserIn(DEV, user).then((res) => {
      expect(res.status).to.eq(201);
    });

    // User should NOT appear in prod list
    listUsersIn(PROD).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.be.an("array").that.is.empty;
    });

    // User should NOT be found in prod by email
    getUserIn(PROD, user.email).then((res) => {
      expect(res.status).to.eq(404);
    });
  });

  it("should not expose a prod user in dev", () => {
    const user = buildUser();

    createUserIn(PROD, user).then((res) => {
      expect(res.status).to.eq(201);
    });

    listUsersIn(DEV).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.be.an("array").that.is.empty;
    });

    getUserIn(DEV, user.email).then((res) => {
      expect(res.status).to.eq(404);
    });
  });

  it("should allow the same email to exist in both environments", () => {
    const user = buildUser();

    createUserIn(DEV, user).then((res) => {
      expect(res.status).to.eq(201);
    });

    createUserIn(PROD, user).then((res) => {
      expect(res.status).to.eq(201);
    });

    // Both should be retrievable in their respective environments
    getUserIn(DEV, user.email).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.property("email", user.email);
    });

    getUserIn(PROD, user.email).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.property("email", user.email);
    });
  });

  it("should not affect prod when deleting a user in dev", () => {
    const user = buildUser();

    createUserIn(DEV, user);
    createUserIn(PROD, user);

    // Delete from dev only
    deleteUserIn(DEV, user.email).then((res) => {
      expect(res.status).to.eq(204);
    });

    // Prod user should still exist
    getUserIn(PROD, user.email).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.property("email", user.email);
    });

    // Dev user should be gone
    listUsersIn(DEV).then((res) => {
      expect(res.body).to.be.an("array").that.is.empty;
    });
  });

  it("should not affect dev when deleting a user in prod", () => {
    const user = buildUser();

    createUserIn(DEV, user);
    createUserIn(PROD, user);

    deleteUserIn(PROD, user.email).then((res) => {
      expect(res.status).to.eq(204);
    });

    getUserIn(DEV, user.email).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.property("email", user.email);
    });

    listUsersIn(PROD).then((res) => {
      expect(res.body).to.be.an("array").that.is.empty;
    });
  });

  it("should not affect prod when updating a user in dev", () => {
    const user = buildUser();

    createUserIn(DEV, user);
    createUserIn(PROD, user);

    // Update name only in dev
    const updatedPayload = { ...user, name: "Dev Only Update" };
    updateUserIn(DEV, user.email, updatedPayload);

    // Dev should reflect the update
    getUserIn(DEV, user.email).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.property("name", "Dev Only Update");
    });

    // Prod should still have the original name
    getUserIn(PROD, user.email).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.property("name", user.name);
    });
  });

  it("should maintain independent user counts across environments", () => {
    const user1 = buildUser();
    const user2 = buildUser();
    const user3 = buildUser();

    // Create 3 users in dev, 1 in prod
    createUserIn(DEV, user1);
    createUserIn(DEV, user2);
    createUserIn(DEV, user3);
    createUserIn(PROD, user1);

    listUsersIn(DEV).then((res) => {
      expect(res.body).to.have.length(3);
    });

    listUsersIn(PROD).then((res) => {
      expect(res.body).to.have.length(1);
    });
  });
});
