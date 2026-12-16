export class ApiError extends Error {
  constructor(
    readonly status: number,
    message = `request failed: ${status}`,
  ) {
    super(message);
  }
}

export function isPermanentRejection(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status >= 400 &&
    error.status < 500 &&
    ![401, 403, 408, 429].includes(error.status)
  );
}
