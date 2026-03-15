import { buildUser, cleanupUsers } from "../support/helpers";

describe("POST /users - Create User", () => {
  beforeEach(() => {
    cleanupUsers();
  });

  // ─── Happy Path ───

  describe("Happy path", () => {
    it("should create a user with valid data and return 201", () => {
      const user = buildUser();

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(201);
        expect(res.headers["content-type"]).to.include("application/json");
        expect(res.body).to.have.property("name", user.name);
        expect(res.body).to.have.property("email", user.email);
        expect(res.body).to.have.property("age", user.age);
      });
    });

    it("should make the created user appear in the users list", () => {
      const user = buildUser();

      cy.createUser(user).then(() => {
        cy.listUsers().then((res) => {
          expect(res.status).to.eq(200);
          const found = res.body.find((u: any) => u.email === user.email);
          expect(found).to.not.be.undefined;
          expect(found.name).to.eq(user.name);
          expect(found.age).to.eq(user.age);
        });
      });
    });

    it("should accept age at minimum boundary (1)", () => {
      const user = buildUser({ age: 1 });

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(201);
        expect(res.body).to.have.property("age", 1);
      });
    });

    it("should accept age at maximum boundary (150)", () => {
      const user = buildUser({ age: 150 });

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(201);
        expect(res.body).to.have.property("age", 150);
      });
    });
  });

  // ─── Validation Errors (400) ───

  describe("Validation errors (400)", () => {
    it("should return 400 when name is missing", () => {
      const { name, ...noName } = buildUser();

      cy.createUser(noName as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when email is missing", () => {
      const { email, ...noEmail } = buildUser();

      cy.createUser(noEmail as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is missing", () => {
      const { age, ...noAge } = buildUser();

      cy.createUser(noAge as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when body is empty", () => {
      cy.createUser({} as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when email format is invalid", () => {
      const user = buildUser({ email: "notanemail" });

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is below minimum (0)", () => {
      const user = buildUser({ age: 0 });

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is negative", () => {
      const user = buildUser({ age: -5 });

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is above maximum (151)", () => {
      const user = buildUser({ age: 151 });

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is a string", () => {
      const user = buildUser();

      cy.createUser({ ...user, age: "twenty" } as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });

    it("should return 400 when age is a float", () => {
      const user = buildUser();

      cy.createUser({ ...user, age: 25.5 } as any).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body).to.have.property("error");
      });
    });
  });

  // ─── Duplicate Email (409) ───

  describe("Duplicate email (409)", () => {
    it("should return 409 when creating a user with an existing email", () => {
      const user = buildUser();

      cy.createUser(user).then((firstRes) => {
        expect(firstRes.status).to.eq(201);

        cy.createUser(user).then((secondRes) => {
          expect(secondRes.status).to.eq(409);
          expect(secondRes.body).to.have.property("error");
        });
      });
    });
  });

  // ─── Response Schema ───

  describe("Response schema", () => {
    it("should return a response body matching the User schema", () => {
      const user = buildUser();

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(201);

        expect(res.body).to.have.property("name").that.is.a("string");
        expect(res.body).to.have.property("email").that.is.a("string");
        expect(res.body).to.have.property("age").that.is.a("number");

        const keys = Object.keys(res.body);
        expect(keys).to.have.members(["name", "email", "age"]);
      });
    });
  });

  // ─── No Auth Required ───

  describe("Authentication", () => {
    it("should not require authentication to create a user", () => {
      const user = buildUser();

      cy.createUser(user).then((res) => {
        expect(res.status).to.eq(201);
      });
    });
  });
});
