/* 
Note that CreateUserPayload, UpdateUserPayload, and User have identical shapes per the spec.
I could use a single type, but keeping them separate mirrors the spec's schema definitions and makes intent clear. 
*/

export interface User {
  name: string;
  email: string;
  age: number;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  age: number;
}

export interface UpdateUserPayload {
  name: string;
  email: string;
  age: number;
}

export interface ErrorResponse {
  error: string;
}

export type Environment = "dev" | "prod";
