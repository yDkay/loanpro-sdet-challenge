import { buildUser, cleanupUsers } from "../support/helpers";

describe("GET /users - List Users", () => {
  beforeEach(() => {
    cleanupUsers();
  });

  // ─── Happy Path ───

  describe("Happy path", () => {
    it("should return 200 with an empty array when no users exist", () => {
      cy.listUsers().then((res) => {
        expect(res.status).to.eq(200);
        expect(res.headers["content-type"]).to.include("application/json");
        expect(res.body).to.be.an("array").that.is.empty;
      });
    });

    it("should return 200 with all created users", () => {
      const user1 = buildUser();
      const user2 = buildUser();
      const user3 = buildUser();

      cy.createUser(user1);
      cy.createUser(user2);
      cy.createUser(user3);

      cy.listUsers().then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.be.an("array").with.length(3);

        const emails = res.body.map((u: any) => u.email);
        expect(emails).to.include(user1.email);
        expect(emails).to.include(user2.email);
        expect(emails).to.include(user3.email);
      });
    });

    it("should return users that reflect the latest state after updates", () => {
      const user = buildUser();

      cy.createUser(user);
      cy.updateUser(user.email, { ...user, name: "Updated Name" });

      cy.listUsers().then((res) => {
        const found = res.body.find((u: any) => u.email === user.email);
        expect(found).to.not.be.undefined;
        expect(found.name).to.eq("Updated Name");
      });
    });

    it("should not include deleted users in the list", () => {
      const user = buildUser();

      cy.createUser(user);
      cy.deleteUser(user.email);

      cy.listUsers().then((res) => {
        const found = res.body.find((u: any) => u.email === user.email);
        expect(found).to.be.undefined;
      });
    });
  });

  // ─── Response Schema ───

  describe("Response schema", () => {
    it("should return users matching the User schema", () => {
      const user = buildUser();
      cy.createUser(user);

      cy.listUsers().then((res) => {
        expect(res.body).to.be.an("array").with.length(1);

        const returned = res.body[0];
        expect(returned).to.have.property("name").that.is.a("string");
        expect(returned).to.have.property("email").that.is.a("string");
        expect(returned).to.have.property("age").that.is.a("number");

        const keys = Object.keys(returned);
        expect(keys).to.have.members(["name", "email", "age"]);
      });
    });
  });

  // ─── Authentication ───

  describe("Authentication", () => {
    it("should not require authentication to list users", () => {
      // listUsers sends no auth header, so this inherently tests it
      cy.listUsers().then((res) => {
        expect(res.status).to.eq(200);
      });
    });
  });
});
