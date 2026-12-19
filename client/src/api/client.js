import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const apiError = error?.response?.data?.error;
  if (apiError?.details?.length) {
    return `${apiError.message} (${apiError.details[0].message})`;
  }
  if (apiError?.message) {
    return apiError.message;
  }
  if (error?.message === 'Network Error') {
    return 'Unable to reach the ApplyFlow server. Please confirm the backend is running.';
  }
  return fallback;
};

export const getFieldErrors = (error) => {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  return details.reduce((acc, item) => {
    if (item.field && !acc[item.field]) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
};
