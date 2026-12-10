import { z } from 'zod';

export const mensagemChatSchema = z.strictObject({
  mensagem: z.string().trim().min(1).max(500),
  historico: z
    .array(
      z.strictObject({
        papel: z.enum(['usuario', 'assistente']),
        texto: z.string().trim().min(1).max(1000),
      }),
    )
    .max(10)
    .default([]),
});

export type MensagemChat = z.infer<typeof mensagemChatSchema>;
