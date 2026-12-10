import { rateLimit } from 'express-rate-limit';

import { env } from '../../config/env.js';

export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: env.API_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'too_many_requests',
    message: 'Muitas requisições em pouco tempo. Aguarde antes de tentar novamente.',
  },
  handler: (_request, response, _next, options) => {
    response.setHeader('Cache-Control', 'no-store');
    response.status(options.statusCode).json(options.message);
  },
});
