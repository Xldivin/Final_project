// Utility to clear authentication data for testing
// Run this in browser console: import('./clearAuth.js').then(m => m.clearAuth())

export const clearAuth = () => {
  localStorage.removeItem('user');
  localStorage.removeItem('auth_token');
  console.log('User data cleared. HttpOnly cookie will be cleared by /auth/logout endpoint.');
  window.location.reload();
};
