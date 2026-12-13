export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  const isProdOrVercel =
    process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

  if (isProdOrVercel && !secret) {
    throw new Error('JWT_SECRET environment variable must be configured in production');
  }

  return secret || 'super_secret_careerpilot_jwt_key_2025_at_least_32_chars';
};
