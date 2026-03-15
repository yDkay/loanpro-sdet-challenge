import { buildUser, cleanupUsers } from "../support/helpers";

describe("DELETE /users/{email} - Delete User", () => {
  beforeEach(() => {
    cleanupUsers();
  });

  // ─── Happy Path ───

  describe("Happy path", () => {
    it("should delete an existing user and return 204 with no body", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.deleteUser(user.email).then((res) => {
        expect(res.status).to.eq(204);
        // 204 No Content should have an empty body
        expect(res.body).to.satisfy(
          (body: any) =>
            body === "" ||
            body === null ||
            body === undefined ||
            (typeof body === "object" && Object.keys(body).length === 0),
          "Expected empty body for 204 response",
        );
      });
    });

    it("should make the user unreachable via GET after deletion", () => {
      const user = buildUser();
      cy.createUser(user);
      cy.deleteUser(user.email);

      cy.getUser(user.email).then((res) => {
        expect(res.status).to.eq(404);
      });
    });

    it("should remove the user from the list after deletion", () => {
      const user = buildUser();
      cy.createUser(user);
      cy.deleteUser(user.email);

      cy.listUsers().then((res) => {
        expect(res.status).to.eq(200);
        const found = res.body.find((u: any) => u.email === user.email);
        expect(found).to.be.undefined;
      });
    });

    it("should only delete the targeted user and not affect others", () => {
      const user1 = buildUser();
      const user2 = buildUser();
      cy.createUser(user1);
      cy.createUser(user2);

      cy.deleteUser(user1.email);

      cy.listUsers().then((res) => {
        expect(res.body).to.have.length(1);
        expect(res.body[0]).to.have.property("email", user2.email);
      });
    });
  });

  // ─── Authentication (401) ───

  describe("Authentication (401)", () => {
    it("should return 401 when Authentication header is missing", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.deleteUser(user.email, {}).then((res) => {
        expect(res.status).to.eq(401);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 401 when Authentication token is wrong", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.deleteUser(user.email, { Authentication: "wrongtoken" }).then(
        (res) => {
          expect(res.status).to.eq(401);
          expect(res.body).to.have.property("error");
        },
      );
    });

    it("should return 401 when Authentication token is empty", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.deleteUser(user.email, { Authentication: "" }).then((res) => {
        expect(res.status).to.eq(401);
        expect(res.body).to.have.property("error");
      });
    });

    it("should not delete the user when authentication fails", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.deleteUser(user.email, { Authentication: "wrongtoken" });

      // User should still exist
      cy.getUser(user.email).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("email", user.email);
      });
    });

    it("should return 401 when using Authorization instead of Authentication header", () => {
      const user = buildUser();
      cy.createUser(user);

      // Spec says the header name is "Authentication", not "Authorization"
      cy.deleteUser(user.email, { Authorization: "mysecrettoken" }).then(
        (res) => {
          expect(res.status).to.eq(401);
          expect(res.body).to.have.property("error");
        },
      );
    });
  });

  // ─── Not Found (404) ───

  describe("Not found (404)", () => {
    it("should return 404 when deleting a non-existent user", () => {
      cy.deleteUser("nonexistent@example.com").then((res) => {
        expect(res.status).to.eq(404);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 404 when deleting the same user twice", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.deleteUser(user.email).then((res) => {
        expect(res.status).to.eq(204);
      });

      cy.deleteUser(user.email).then((res) => {
        expect(res.status).to.eq(404);
        expect(res.body).to.have.property("error");
      });
    });
  });

  // ─── Response Schema ───

  describe("Response schema", () => {
    it("should return ErrorResponse schema on 401", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.deleteUser(user.email, {}).then((res) => {
        expect(res.status).to.eq(401);
        expect(res.body).to.have.property("error").that.is.a("string");

        const keys = Object.keys(res.body);
        expect(keys).to.have.members(["error"]);
      });
    });

    it("should return ErrorResponse schema on 404", () => {
      cy.deleteUser("nonexistent@example.com").then((res) => {
        expect(res.status).to.eq(404);
        expect(res.body).to.have.property("error").that.is.a("string");

        const keys = Object.keys(res.body);
        expect(keys).to.have.members(["error"]);
      });
    });
  });
});
