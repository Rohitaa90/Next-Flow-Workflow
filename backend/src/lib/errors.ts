// Custom error types for workflow operations

export class WorkflowError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 400,
  ) {
    super(message);
    this.name = 'WorkflowError';
  }
}

export class ValidationError extends WorkflowError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message, 400);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends WorkflowError {
  constructor(message: string = 'Resource not found') {
    super('NOT_FOUND', message, 404);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends WorkflowError {
  constructor(message: string = 'Unauthorized') {
    super('UNAUTHORIZED', message, 401);
    this.name = 'UnauthorizedError';
  }
}

export class DAGValidationError extends WorkflowError {
  constructor(message: string) {
    super('DAG_VALIDATION_ERROR', message, 400);
    this.name = 'DAGValidationError';
  }
}

export class ExecutionError extends WorkflowError {
  constructor(message: string) {
    super('EXECUTION_ERROR', message, 500);
    this.name = 'ExecutionError';
  }
}

export class TypeMismatchError extends WorkflowError {
  constructor(message: string) {
    super('TYPE_MISMATCH', message, 400);
    this.name = 'TypeMismatchError';
  }
}

// Response format helper
export function createErrorResponse(error: unknown) {
  if (error instanceof WorkflowError) {
    return {
      success: false,
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  if (error instanceof Error) {
    return {
      success: false,
      code: 'INTERNAL_ERROR',
      message: error.message,
      statusCode: 500,
    };
  }

  return {
    success: false,
    code: 'UNKNOWN_ERROR',
    message: 'An unknown error occurred',
    statusCode: 500,
  };
}

export function createSuccessResponse<T>(data: T, statusCode: number = 200) {
  return {
    success: true,
    data,
    statusCode,
  };
}
