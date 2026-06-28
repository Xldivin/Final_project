export interface ApiError {
  status: number;
  message: string;
  errors?: Record<string, string[]>;
}

export const formatApiError = (error: any): string => {
  // Handle network errors
  if (!error || typeof error !== 'object') {
    return 'Network error. Please check your connection and try again.';
  }

  // Handle API errors with structured response
  if (error.status && error.message) {
    const apiError = error as ApiError;

    // Handle validation errors (422)
    if (apiError.status === 422 && apiError.errors) {
      const fieldErrors = Object.values(apiError.errors).flat();
      if (fieldErrors.length > 0) {
        return fieldErrors[0]; // Return first validation error
      }
    }

    // Handle authentication errors (401)
    if (apiError.status === 401) {
      return 'Invalid credentials. Please check your email and password.';
    }

    // Handle forbidden errors (403)
    if (apiError.status === 403) {
      return 'Access denied. You do not have permission to perform this action.';
    }

    // Handle not found errors (404)
    if (apiError.status === 404) {
      return 'The requested resource was not found.';
    }

    // Handle server errors (500)
    if (apiError.status >= 500) {
      return 'Server error. Please try again later.';
    }

    // Return the message from the API
    return apiError.message;
  }

  // Handle generic errors
  if (error.message) {
    return error.message;
  }

  // Fallback
  return 'An unexpected error occurred. Please try again.';
};

export const getFieldError = (error: any, field: string): string | null => {
  if (error?.errors?.[field]?.[0]) {
    return error.errors[field][0];
  }
  return null;
};