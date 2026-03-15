# Bug Report

72 tests were written against the OpenAPI specification (`sdet_challenge_api.yml`).

| Environment | Passing | Failing |
| ----------- | ------- | ------- |
| dev         | 54      | 18      |
| prod        | 60      | 12      |

The difference is that Bugs #2 and #3 (DELETE authentication bypass) only affect the `dev` environment. Authentication works correctly in `prod`. The remaining 5 bugs are present in both environments.

The 18 dev failures map to the 7 bugs documented below.

---

## Bug #1: GET /users/{email} returns 500 instead of 404 for non-existent users

**Endpoint:** `GET /{env}/users/{email}`
**Affected environments:** dev, prod

**Expected behavior (per spec):**
When the email does not match any existing user, the API should return `404` with an `ErrorResponse` body (`{ "error": "..." }`).

**Actual behavior:**
The API returns `500 Internal Server Error` with `{ "error": "Internal server error" }`. This happens for emails that were never created, emails that were deleted, and cross-environment lookups (e.g. looking up a dev-only user in prod).

**Steps to reproduce:**

```bash
curl -i http://localhost:3000/dev/users/nonexistent@example.com
# Returns: HTTP/1.1 500 INTERNAL SERVER ERROR
# Body:    { "error": "Internal server error" }
```

**Failing tests (5):**

- `get-user.cy.ts` -- "should return 404 for a non-existent email"
- `get-user.cy.ts` -- "should return 404 after the user has been deleted"
- `delete-user.cy.ts` -- "should make the user unreachable via GET after deletion"
- `environment-isolation.cy.ts` -- "should not expose a dev user in prod"
- `environment-isolation.cy.ts` -- "should not expose a prod user in dev"

---

## Bug #2: DELETE does not enforce authentication (returns 204 instead of 401)

**Endpoint:** `DELETE /{env}/users/{email}`
**Affected environments:** dev only (prod correctly returns 401)

**Expected behavior (per spec):**
The DELETE endpoint requires an `Authentication` header with the value `mysecrettoken`. Requests with a missing header, wrong token, empty token, or wrong header name (`Authorization` instead of `Authentication`) should be rejected with `401` and an `ErrorResponse` body.

**Actual behavior:**
The API returns `204 No Content` and successfully deletes the user regardless of whether the `Authentication` header is present or correct. No authentication check is performed at all.

**Steps to reproduce:**

```bash
# Create a user first
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"auth-test@example.com","age":25}'

# Delete with no auth header at all
curl -i -X DELETE http://localhost:3000/dev/users/auth-test@example.com
# Returns: HTTP/1.1 204 NO CONTENT (user is deleted)
```

**Failing tests (5):**

- `delete-user.cy.ts` -- "should return 401 when Authentication header is missing"
- `delete-user.cy.ts` -- "should return 401 when Authentication token is wrong"
- `delete-user.cy.ts` -- "should return 401 when Authentication token is empty"
- `delete-user.cy.ts` -- "should return 401 when using Authorization instead of Authentication header"
- `delete-user.cy.ts` -- "should return ErrorResponse schema on 401"

---

## Bug #3: DELETE performs deletion even with invalid credentials

**Endpoint:** `DELETE /{env}/users/{email}`
**Affected environments:** dev only (prod correctly rejects and preserves user data)

**Expected behavior (per spec):**
When authentication fails (wrong or missing token), the server should reject the request with `401` and leave the user data untouched.

**Actual behavior:**
The user is actually deleted from the database even when invalid credentials are provided. A subsequent GET on the same email returns 500 (see Bug #1), confirming the record is gone. This is a data integrity issue on top of the missing auth check in Bug #2.

**Steps to reproduce:**

```bash
# Create a user
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"integrity@example.com","age":25}'

# Delete with wrong token
curl -X DELETE http://localhost:3000/dev/users/integrity@example.com \
  -H "Authentication: wrongtoken"

# Try to fetch the user -- it's gone
curl -i http://localhost:3000/dev/users/integrity@example.com
# Returns: HTTP/1.1 500 INTERNAL SERVER ERROR
```

**Failing tests (1):**

- `delete-user.cy.ts` -- "should not delete the user when authentication fails"

---

## Bug #4: PUT returns 200 with updated data but changes are not persisted

**Endpoint:** `PUT /{env}/users/{email}`
**Affected environments:** dev, prod

**Expected behavior (per spec):**
A successful PUT should update the user record. A subsequent GET on the same email should return the updated fields.

**Actual behavior:**
The PUT response itself returns `200` with the updated values in the body, which looks correct. However, the changes are never actually saved. A follow-up GET returns the original values from when the user was created. The same behavior is confirmed through the list endpoint (GET /users) and across environments.

**Steps to reproduce:**

```bash
# Create a user
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Original","email":"persist@example.com","age":25}'

# Update the name
curl -X PUT http://localhost:3000/dev/users/persist@example.com \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated","email":"persist@example.com","age":30}'
# Returns 200 with { "name": "Updated", "email": "persist@example.com", "age": 30 }

# Fetch the user -- still has original data
curl http://localhost:3000/dev/users/persist@example.com
# Returns: { "name": "Original", "email": "persist@example.com", "age": 25 }
```

**Failing tests (4):**

- `update-user.cy.ts` -- "should persist the update when fetched with GET"
- `get-user.cy.ts` -- "should return the updated data after a PUT"
- `list-user.cy.ts` -- "should return users that reflect the latest state after updates"
- `environment-isolation.cy.ts` -- "should not affect prod when updating a user in dev"

---

## Bug #5: PUT email change (PK mutation) makes the user unreachable at the new email

**Endpoint:** `PUT /{env}/users/{email}`
**Affected environments:** dev, prod

**Expected behavior (per spec):**
The spec allows changing the email field via PUT (since email is the primary key, this is effectively a PK mutation). After a successful PUT that changes the email, the user should be reachable at the new email via GET.

**Actual behavior:**
The PUT returns `200` with the new email in the response body, suggesting success. However, a GET on the new email returns `500` (the non-existent user error from Bug #1), and a GET on the old email still returns the original data (consistent with Bug #4's persistence failure). The PK mutation does not work.

**Steps to reproduce:**

```bash
# Create a user
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"old@example.com","age":25}'

# Change the email
curl -X PUT http://localhost:3000/dev/users/old@example.com \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"new@example.com","age":25}'
# Returns 200 with { "email": "new@example.com", ... }

# Try the new email
curl -i http://localhost:3000/dev/users/new@example.com
# Returns: HTTP/1.1 500 INTERNAL SERVER ERROR
```

**Failing tests (1):**

- `update-user.cy.ts` -- "should allow changing the email (primary key)"

---

## Bug #6: POST accepts invalid email format (no format validation)

**Endpoint:** `POST /{env}/users`
**Affected environments:** dev, prod

**Expected behavior (per spec):**
The `email` field has `format: email` in the OpenAPI schema. Strings that are not valid email addresses (e.g. `"notanemail"`) should be rejected with `400` and an `ErrorResponse` body.

**Actual behavior:**
The API accepts any string as the email value and returns `201 Created`. No format validation is performed.

**Steps to reproduce:**

```bash
curl -i -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"notanemail","age":25}'
# Returns: HTTP/1.1 201 CREATED
# Body:    { "name": "Test", "email": "notanemail", "age": 25 }
```

**Failing tests (1):**

- `create-user.cy.ts` -- "should return 400 when email format is invalid"

---

## Bug #7: POST returns 500 instead of 409 for duplicate email

**Endpoint:** `POST /{env}/users`
**Affected environments:** dev, prod

**Expected behavior (per spec):**
When creating a user with an email that already exists, the API should return `409 Conflict` with an `ErrorResponse` body.

**Actual behavior:**
The API returns `500 Internal Server Error` instead of the expected `409`. The duplicate is correctly rejected (no second record is created), but the error handling is wrong.

**Steps to reproduce:**

```bash
# Create a user
curl -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"dupe@example.com","age":25}'

# Try to create the same user again
curl -i -X POST http://localhost:3000/dev/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"dupe@example.com","age":25}'
# Returns: HTTP/1.1 500 INTERNAL SERVER ERROR
# Body:    { "error": "Internal server error" }
```

**Failing tests (1):**

- `create-user.cy.ts` -- "should return 409 when creating a user with an existing email"
