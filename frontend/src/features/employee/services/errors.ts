export class EmployeeApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'EmployeeApiError';
    this.status = status;
    this.code = code;
  }
}

/** Normalizes demo errors and NestJS/network errors into one readable message. */
export function employeeErrorMessage(error: unknown): string {
  if (error instanceof EmployeeApiError) return error.message;
  if (error && typeof error === 'object' && 'message' in error && typeof (error as { message?: unknown }).message === 'string') {
    return (error as { message: string }).message;
  }
  return 'Something went wrong. Please try again.';
}
