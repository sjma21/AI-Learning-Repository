import type { Request, Response, NextFunction } from "express";
import type { z } from "zod";
import { GuardrailError } from "../utils/errors.js";

export function validateBody<T>(schema: z.ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(
        new GuardrailError(
          `Validation failed: ${result.error.message}`,
          "VALIDATION_ERROR",
          400
        )
      );
      return;
    }
    req.body = result.data;
    next();
  };
}
