import { buildUser, cleanupUsers } from "../support/helpers";

describe("GET /users/{email} - Get User by Email", () => {
  beforeEach(() => {
    cleanupUsers();
  });

  // ─── Happy Path ───

  describe("Happy path", () => {
    it("should return 200 with the correct user data", () => {
      const user = buildUser();

      cy.createUser(user).then(() => {
        cy.getUser(user.email).then((res) => {
          expect(res.status).to.eq(200);
          expect(res.headers["content-type"]).to.include("application/json");
          expect(res.body).to.have.property("name", user.name);
          expect(res.body).to.have.property("email", user.email);
          expect(res.body).to.have.property("age", user.age);
        });
      });
    });

    it("should return the updated data after a PUT", () => {
      const user = buildUser();
      const updated = { ...user, name: "Updated Name", age: 99 };

      cy.createUser(user);
      cy.updateUser(user.email, updated);

      cy.getUser(user.email).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("name", "Updated Name");
        expect(res.body).to.have.property("age", 99);
      });
    });
  });

  // ─── Not Found (404) ───

  describe("Not found (404)", () => {
    it("should return 404 for a non-existent email", () => {
      cy.getUser("nonexistent@example.com").then((res) => {
        expect(res.status).to.eq(404);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 404 after the user has been deleted", () => {
      const user = buildUser();

      cy.createUser(user);
      cy.deleteUser(user.email);

      cy.getUser(user.email).then((res) => {
        expect(res.status).to.eq(404);
        expect(res.body).to.have.property("error");
      });
    });
  });

  // ─── URL Encoding ───

  describe("URL encoding", () => {
    it("should handle email addresses with special characters", () => {
      const user = buildUser({ email: `user+tag-${Date.now()}@example.com` });

      cy.createUser(user).then((createRes) => {
        expect(createRes.status).to.eq(201);

        cy.getUser(user.email).then((res) => {
          expect(res.status).to.eq(200);
          expect(res.body).to.have.property("email", user.email);
        });
      });
    });
  });

  // ─── Response Schema ───

  describe("Response schema", () => {
    it("should return a body matching the User schema", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.getUser(user.email).then((res) => {
        expect(res.status).to.eq(200);

        expect(res.body).to.have.property("name").that.is.a("string");
        expect(res.body).to.have.property("email").that.is.a("string");
        expect(res.body).to.have.property("age").that.is.a("number");

        const keys = Object.keys(res.body);
        expect(keys).to.have.members(["name", "email", "age"]);
      });
    });

    it("should return an error body matching ErrorResponse schema on 404", () => {
      cy.getUser("nonexistent@example.com").then((res) => {
        // Whether it returns 404 or 500 (known bug), check the error format
        expect(res.body).to.have.property("error").that.is.a("string");

        const keys = Object.keys(res.body);
        expect(keys).to.have.members(["error"]);
      });
    });
  });

  // ─── Authentication ───

  describe("Authentication", () => {
    it("should not require authentication to get a user", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.getUser(user.email).then((res) => {
        expect(res.status).to.eq(200);
      });
    });
  });
});
