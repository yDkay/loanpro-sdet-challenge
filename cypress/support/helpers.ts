import { CreateUserPayload } from "./types";

/**
 * Generates a valid user payload with a unique email.
 * Uses timestamp + random suffix to avoid collisions.
 */
export function buildUser(
  overrides?: Partial<CreateUserPayload>,
): CreateUserPayload {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    name: `Test User ${id}`,
    email: `testuser-${id}@example.com`,
    age: 25,
    ...overrides,
  };
}

/**
 * Deletes all users in the current environment (controlled by baseUrl).
 * Call this in beforeEach for test isolation.
 */
export function cleanupUsers(): void {
  cy.request({ method: "GET", url: "/users", failOnStatusCode: false }).then(
    (res) => {
      if (Array.isArray(res.body)) {
        res.body.forEach((user: { email: string }) => {
          cy.request({
            method: "DELETE",
            url: `/users/${encodeURIComponent(user.email)}`,
            headers: { Authentication: "mysecrettoken" },
            failOnStatusCode: false,
          });
        });
      }
    },
  );
}
