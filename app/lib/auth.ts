export const checkAdminKey = (adminKey: string | null): boolean => {
  const ADMIN_KEY = process.env.ADMIN_KEY;
  if (!ADMIN_KEY || adminKey !== ADMIN_KEY) {
    return false;
  }
  return true;
};
