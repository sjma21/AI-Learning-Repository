export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = "INTERNAL_ERROR",
    public readonly isOperational = true
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class GuardrailError extends AppError {
  constructor(message: string, code: string, statusCode = 400) {
    super(message, statusCode, code);
    this.name = "GuardrailError";
  }
}

export class ApprovalRequiredError extends AppError {
  constructor(
    message: string,
    public readonly pendingActionId: string
  ) {
    super(message, 202, "APPROVAL_REQUIRED");
    this.name = "ApprovalRequiredError";
  }
}
