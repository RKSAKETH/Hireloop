/** An error whose message is safe to show to the user. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/** Used for missing resources and for resources the user may not know exist. */
export class NotFoundError extends AppError {
  constructor() {
    super("Not found.", 404);
    this.name = "NotFoundError";
  }
}
