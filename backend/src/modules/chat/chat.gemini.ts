import { setTimeout as aguardar } from 'node:timers/promises';
import { z } from 'zod';

import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/app-error.js';
import { instrucoesChat, intencoes } from './chat.conteudo.js';
import type { MensagemChat } from './chat.schemas.js';

const classificacaoSchema = z.strictObject({ intencao: z.enum(intencoes) });
const retornoGeminiSchema = z.object({
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
  candidates: z
    .array(
      z.object({
        finishReason: z.string().optional(),
        content: z
          .object({
            parts: z.array(
              z.object({ text: z.string().optional(), thought: z.boolean().optional() }),
            ),
          })
          .optional(),
      }),
    )
    .optional(),
});

function lerIntencao(retorno: unknown): string {
  const resultado = retornoGeminiSchema.safeParse(retorno);
  if (!resultado.success || resultado.data.promptFeedback?.blockReason) return 'fora_escopo';
  const candidato = resultado.data.candidates?.[0];
  if (candidato?.finishReason !== 'STOP') return 'fora_escopo';
  const texto = candidato.content?.parts
    .filter((parte) => !parte.thought)
    .map((parte) => parte.text ?? '')
    .join('');
  try {
    const classificacao = classificacaoSchema.safeParse(JSON.parse(texto ?? ''));
    return classificacao.success ? classificacao.data.intencao : 'fora_escopo';
  } catch {
    return 'fora_escopo';
  }
}

export async function classificarMensagem(dados: MensagemChat): Promise<string> {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(503, 'chat_not_configured', 'O assistente está indisponível no momento.');
  }

  try {
    // As duas tentativas e a espera compartilham o mesmo prazo total.
    const signal = AbortSignal.timeout(env.CHAT_TIMEOUT_MS);
    const consultar = () =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: instrucoesChat }] },
            contents: [{ role: 'user', parts: [{ text: JSON.stringify(dados) }] }],
            generationConfig: {
              maxOutputTokens: 1024,
              responseMimeType: 'application/json',
              responseJsonSchema: {
                type: 'object',
                properties: { intencao: { type: 'string', enum: intencoes } },
                required: ['intencao'],
                additionalProperties: false,
              },
            },
          }),
        },
      );

    let resposta = await consultar();
    if (resposta.status === 503) {
      await resposta.body?.cancel();
      await aguardar(500 + Math.floor(Math.random() * 250), undefined, { signal });
      resposta = await consultar();
    }

    if (!resposta.ok) {
      await resposta.body?.cancel();
      if (resposta.status === 503) {
        throw new AppError(
          503,
          'chat_provider_unavailable',
          'O serviço de IA está temporariamente indisponível. Aguarde alguns segundos e tente novamente.',
        );
      }
      if (resposta.status === 429) {
        throw new AppError(
          503,
          'chat_quota_exceeded',
          'O assistente atingiu o limite temporário de uso. Tente novamente mais tarde.',
        );
      }
      throw new AppError(503, 'chat_unavailable', 'O assistente está indisponível no momento.');
    }

    return lerIntencao(await resposta.json());
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)) {
      throw new AppError(
        504,
        'chat_timeout',
        'O assistente demorou para responder. Tente novamente.',
      );
    }
    throw new AppError(503, 'chat_unavailable', 'O assistente está indisponível no momento.');
  }
}
