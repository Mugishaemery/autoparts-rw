// Where each role lands after login.
export const roleHome = (role) => (role === 'seller' ? '/seller' : role === 'admin' ? '/admin' : '/');
