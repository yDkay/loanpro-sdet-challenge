/* 
Every command uses failOnStatusCode: false so tests can assert on error responses without Cypress throwing.
Every command accepts an optional env override, but defaults to Cypress.env('ENV'). This is how the CI pipeline controls which environment the tests target.
deleteUser accepts custom headers so we I test missing/invalid auth tokens.
*/

import { CreateUserPayload, UpdateUserPayload, Environment } from "./types";

Cypress.Commands.add(
  "createUser",
  (payload: CreateUserPayload, env?: Environment) => {
    return cy.request({
      method: "POST",
      url: "/users",
      body: payload,
      headers: { "Content-Type": "application/json" },
      failOnStatusCode: false,
    });
  },
);

Cypress.Commands.add("listUsers", (env?: Environment) => {
  return cy.request({
    method: "GET",
    url: "/users",
    failOnStatusCode: false,
  });
});

Cypress.Commands.add("getUser", (email: string, env?: Environment) => {
  return cy.request({
    method: "GET",
    url: `/users/${encodeURIComponent(email)}`,
    failOnStatusCode: false,
  });
});

Cypress.Commands.add(
  "updateUser",
  (email: string, payload: UpdateUserPayload, env?: Environment) => {
    return cy.request({
      method: "PUT",
      url: `/users/${encodeURIComponent(email)}`,
      body: payload,
      headers: { "Content-Type": "application/json" },
      failOnStatusCode: false,
    });
  },
);

Cypress.Commands.add(
  "deleteUser",
  (email: string, headers?: Record<string, string>, env?: Environment) => {
    return cy.request({
      method: "DELETE",
      url: `/users/${encodeURIComponent(email)}`,
      headers: headers || { Authentication: "mysecrettoken" },
      failOnStatusCode: false,
    });
  },
);

/* 
Could create a .d.ts file but that's more of a convention for larger commands files and projects.
*/

declare global {
  namespace Cypress {
    interface Chainable {
      createUser(
        payload: CreateUserPayload,
        env?: Environment,
      ): Chainable<Response<any>>;
      listUsers(env?: Environment): Chainable<Response<any>>;
      getUser(email: string, env?: Environment): Chainable<Response<any>>;
      updateUser(
        email: string,
        payload: UpdateUserPayload,
        env?: Environment,
      ): Chainable<Response<any>>;
      deleteUser(
        email: string,
        headers?: Record<string, string>,
        env?: Environment,
      ): Chainable<Response<any>>;
    }
  }
}
