import { buildUser, cleanupUsers } from "../support/helpers";

describe("PUT /users/{email} - Update User", () => {
  beforeEach(() => {
    cleanupUsers();
  });

  // ─── Happy Path ───

  describe("Happy path", () => {
    it("should update all fields and return 200", () => {
      const user = buildUser();
      cy.createUser(user);

      const updated = {
        name: "Completely New Name",
        email: user.email,
        age: 99,
      };

      cy.updateUser(user.email, updated).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.headers["content-type"]).to.include("application/json");
        expect(res.body).to.have.property("name", updated.name);
        expect(res.body).to.have.property("email", updated.email);
        expect(res.body).to.have.property("age", updated.age);
      });
    });

    it("should persist the update when fetched with GET", () => {
      const user = buildUser();
      cy.createUser(user);

      const updated = { name: "Persisted Name", email: user.email, age: 42 };
      cy.updateUser(user.email, updated);

      cy.getUser(user.email).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("name", "Persisted Name");
        expect(res.body).to.have.property("age", 42);
      });
    });

    it("should allow changing the email (primary key)", () => {
      const user = buildUser();
      cy.createUser(user);

      const newEmail = `new-${Date.now()}@example.com`;
      const updated = { name: user.name, email: newEmail, age: user.age };

      cy.updateUser(user.email, updated).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("email", newEmail);
      });

      // New email should be reachable
      cy.getUser(newEmail).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("email", newEmail);
      });

      // Old email should no longer exist
      cy.getUser(user.email).then((res) => {
        expect(res.status).to.eq(404);
      });
    });

    it("should accept age at minimum boundary (1)", () => {
      const user = buildUser();
      cy.createUser(user);

      const updated = { ...user, age: 1 };

      cy.updateUser(user.email, updated).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("age", 1);
      });
    });

    it("should accept age at maximum boundary (150)", () => {
      const user = buildUser();
      cy.createUser(user);

      const updated = { ...user, age: 150 };

      cy.updateUser(user.email, updated).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("age", 150);
      });
    });

    it("should update only the name while keeping other fields the same", () => {
      const user = buildUser({ age: 30 });
      cy.createUser(user);

      const updated = { ...user, name: "Only Name Changed" };

      cy.updateUser(user.email, updated).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("name", "Only Name Changed");
        expect(res.body).to.have.property("email", user.email);
        expect(res.body).to.have.property("age", 30);
      });
    });
  });

  // ─── Validation Errors (400) ───

  describe("Validation errors (400)", () => {
    it("should return 400 when name is missing", () => {
      const user = buildUser();
      cy.createUser(user);

      const { name, ...noName } = { name: "X", email: user.email, age: 25 };

      cy.updateUser(user.email, noName as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when email is missing from the body", () => {
      const user = buildUser();
      cy.createUser(user);

      const { email, ...noEmail } = { name: "X", email: user.email, age: 25 };

      cy.updateUser(user.email, noEmail as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is missing", () => {
      const user = buildUser();
      cy.createUser(user);

      const { age, ...noAge } = { name: "X", email: user.email, age: 25 };

      cy.updateUser(user.email, noAge as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when email format is invalid in the body", () => {
      const user = buildUser();
      cy.createUser(user);

      const updated = { name: "X", email: "notanemail", age: 25 };

      cy.updateUser(user.email, updated).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is below minimum (0)", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.updateUser(user.email, { ...user, age: 0 } as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is negative", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.updateUser(user.email, { ...user, age: -5 } as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is above maximum (151)", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.updateUser(user.email, { ...user, age: 151 } as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is a string", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.updateUser(user.email, { ...user, age: "thirty" } as any).then(
        (res) => {
          expect(res.status).to.eq(400);
          expect(res.body).to.have.property("error");
        },
      );
    });

    it("should return 400 when body is empty", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.updateUser(user.email, {} as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });
  });

  // ─── Not Found (404) ───

  describe("Not found (404)", () => {
    it("should return 404 when updating a non-existent user", () => {
      const payload = {
        name: "Ghost",
        email: "ghost@example.com",
        age: 30,
      };

      cy.updateUser("ghost@example.com", payload).then((res) => {
        expect(res.status).to.eq(404);
        expect(res.body).to.have.property("error");
      });
    });
  });

  // ─── Duplicate Email (409) ───

  describe("Duplicate email (409)", () => {
    it("should return 409 when changing email to one that already exists", () => {
      const userA = buildUser();
      const userB = buildUser();

      cy.createUser(userA);
      cy.createUser(userB);

      // Try to change userA's email to userB's email
      const updated = { name: userA.name, email: userB.email, age: userA.age };

      cy.updateUser(userA.email, updated).then((res) => {
        expect(res.status).to.eq(409);
        expect(res.body).to.have.property("error");
      });
    });

    it("should allow updating a user with their own existing email (no conflict)", () => {
      const user = buildUser();
      cy.createUser(user);

      // PUT with the same email should NOT be a conflict
      const updated = {
        name: "Same Email New Name",
        email: user.email,
        age: 50,
      };

      cy.updateUser(user.email, updated).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.have.property("name", "Same Email New Name");
      });
    });
  });

  // ─── Response Schema ───

  describe("Response schema", () => {
    it("should return a body matching the User schema on success", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.updateUser(user.email, { ...user, name: "Schema Check" }).then(
        (res) => {
          expect(res.status).to.eq(200);

          expect(res.body).to.have.property("name").that.is.a("string");
          expect(res.body).to.have.property("email").that.is.a("string");
          expect(res.body).to.have.property("age").that.is.a("number");

          const keys = Object.keys(res.body);
          expect(keys).to.have.members(["name", "email", "age"]);
        },
      );
    });

    it("should return an ErrorResponse body on validation error", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.updateUser(user.email, {} as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error").that.is.a("string");

        const keys = Object.keys(res.body);
        expect(keys).to.have.members(["error"]);
      });
    });
  });

  // ─── Authentication ───

  describe("Authentication", () => {
    it("should not require authentication to update a user", () => {
      const user = buildUser();
      cy.createUser(user);

      // updateUser sends no auth header, so this inherently tests it
      cy.updateUser(user.email, { ...user, name: "No Auth Needed" }).then(
        (res) => {
          expect(res.status).to.eq(200);
        },
      );
    });
  });
});
