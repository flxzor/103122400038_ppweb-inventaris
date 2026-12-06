export function validateEnv(config: Record<string, unknown>) {
  const secret = config.JWT_SECRET;
  if (typeof secret !== 'string' || secret.trim() === '') {
    throw new Error(
      'JWT_SECRET wajib diisi di file .env (aplikasi tidak mau start tanpa secret)',
    );
  }
  return config;
}
