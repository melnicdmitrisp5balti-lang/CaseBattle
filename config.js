const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production');
  }
  console.warn('Warning: JWT_SECRET not set. Using insecure default — do not use in production.');
}

module.exports = { JWT_SECRET: JWT_SECRET || 'casebattle_secret_2024' };
