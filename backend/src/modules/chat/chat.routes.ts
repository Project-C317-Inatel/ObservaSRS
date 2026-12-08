import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import { enviarMensagem } from './chat.controller.js';

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'too_many_chat_requests',
    message: 'Muitas mensagens em pouco tempo. Aguarde um minuto para tentar novamente.',
  },
});

export const chatRoutes = Router();

chatRoutes.post(
  '/chat',
  (_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  },
  chatLimiter,
  enviarMensagem,
);
