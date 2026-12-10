import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const servico = vi.hoisted(() => ({ responder: vi.fn<() => Promise<{ resposta: string }>>() }));
vi.mock('../src/shared/database/prisma.js', () => ({ prisma: {} }));
vi.mock('../src/modules/chat/chat.service.js', () => ({ responderMensagem: servico.responder }));

let app: Express;

function respostaPendente() {
  let concluir!: (valor: { resposta: string }) => void;
  const promessa = new Promise<{ resposta: string }>((resolve) => {
    concluir = resolve;
  });
  return { promessa, concluir: () => concluir({ resposta: 'Orientação de teste.' }) };
}

beforeEach(async () => {
  vi.resetModules();
  servico.responder.mockReset().mockResolvedValue({ resposta: 'Orientação de teste.' });
  vi.stubEnv('API_RATE_LIMIT_MAX', '3');
  vi.stubEnv('TRUST_PROXY_HOPS', '0');
  vi.stubEnv('CHAT_MAX_CONCURRENT_REQUESTS', '2');
  vi.stubEnv('GEMINI_API_KEY', '');
  ({ app } = await import('../src/app.js'));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('Proteções HTTP e uso do chat', () => {
  it('aplica um limite geral compartilhado entre status, documentação e rotas inexistentes', async () => {
    await request(app).get('/status').expect(200);
    await request(app).get('/docs.json').expect(200);
    await request(app).get('/rota-inexistente').expect(404);

    const bloqueada = await request(app)
      .get('/status')
      .set('Origin', 'http://localhost:5173')
      .expect(429);

    expect(bloqueada.body.error).toBe('too_many_requests');
    expect(bloqueada.headers['retry-after']).toBeDefined();
    expect(bloqueada.headers['cache-control']).toBe('no-store');
    expect(bloqueada.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('bloqueia excesso antes de processar o corpo JSON ou chamar serviços', async () => {
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      await request(app).get('/status').expect(200);
    }
    const bloqueada = await request(app)
      .post('/chat')
      .set('Content-Type', 'application/json')
      .send('{invalido')
      .expect(429);

    expect(bloqueada.body.error).toBe('too_many_requests');
    expect(servico.responder).not.toHaveBeenCalled();
  });

  it('não permite trocar de IP com um cabeçalho forjado sem proxy confiável', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(app.get('trust proxy')).toBe(0);
    for (let tentativa = 1; tentativa <= 3; tentativa++) {
      await request(app).get('/status').set('X-Forwarded-For', `192.0.2.${tentativa}`).expect(200);
    }
    const bloqueada = await request(app)
      .get('/status')
      .set('X-Forwarded-For', '192.0.2.99')
      .expect(429);
    expect(bloqueada.body.error).toBe('too_many_requests');
  });

  it('retorna 400 para JSON inválido e 413 para corpo excessivo sem expor ou registrar o conteúdo', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const invalida = await request(app)
      .post('/chat')
      .set('Content-Type', 'application/json')
      .send('{"mensagem":"CONTEUDO_PRIVADO"')
      .expect(400);
    expect(invalida.body.error).toBe('invalid_json');
    expect(JSON.stringify(invalida.body)).not.toContain('CONTEUDO_PRIVADO');

    const grande = await request(app)
      .post('/chat')
      .send({ mensagem: 'a'.repeat(1024 * 1024) })
      .expect(413);
    expect(grande.body.error).toBe('payload_too_large');
    expect(log).not.toHaveBeenCalled();
    expect(servico.responder).not.toHaveBeenCalled();
  });

  it('permite uma mensagem em processamento por IP e libera a vaga após a resposta', async () => {
    const pendente = respostaPendente();
    servico.responder.mockReturnValueOnce(pendente.promessa);
    const primeira = request(app)
      .post('/chat')
      .send({ mensagem: 'Oi' })
      .then((resposta) => resposta);
    try {
      await vi.waitFor(() => expect(servico.responder).toHaveBeenCalledTimes(1));
      const bloqueada = await request(app).post('/chat').send({ mensagem: 'Outra' }).expect(429);
      expect(bloqueada.body.error).toBe('too_many_concurrent_chat_requests');
      expect(bloqueada.headers['retry-after']).toBe('1');
      expect(servico.responder).toHaveBeenCalledTimes(1);
    } finally {
      pendente.concluir();
      expect((await primeira).status).toBe(200);
    }
    await request(app).post('/chat').send({ mensagem: 'Agora' }).expect(200);
  });

  it('limita também o total de mensagens simultâneas vindas de IPs diferentes', async () => {
    // Simula um proxy local confiável apenas neste teste; a aplicação continua com padrão zero.
    app.set('trust proxy', 'loopback');
    const pendentes = [respostaPendente(), respostaPendente()];
    for (const pendente of pendentes) servico.responder.mockReturnValueOnce(pendente.promessa);
    const primeiras = ['192.0.2.1', '192.0.2.2'].map((ip) =>
      request(app)
        .post('/chat')
        .set('X-Forwarded-For', ip)
        .send({ mensagem: 'Oi' })
        .then((r) => r),
    );

    try {
      await vi.waitFor(() => expect(servico.responder).toHaveBeenCalledTimes(2));
      const bloqueada = await request(app)
        .post('/chat')
        .set('X-Forwarded-For', '192.0.2.3')
        .send({ mensagem: 'Oi' })
        .expect(429);
      expect(bloqueada.body.error).toBe('too_many_concurrent_chat_requests');
    } finally {
      for (const pendente of pendentes) pendente.concluir();
      expect((await Promise.all(primeiras)).every((r) => r.status === 200)).toBe(true);
    }
    await request(app)
      .post('/chat')
      .set('X-Forwarded-For', '192.0.2.3')
      .send({ mensagem: 'Agora' })
      .expect(200);
  });

  it('libera a vaga do chat mesmo quando o serviço falha', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    servico.responder.mockRejectedValueOnce(new Error('Falha simulada.'));
    await request(app).post('/chat').send({ mensagem: 'Oi' }).expect(500);
    await request(app).post('/chat').send({ mensagem: 'Outra' }).expect(200);
    expect(servico.responder).toHaveBeenCalledTimes(2);
  });

  it('não libera a vaga prematuramente quando o cliente fecha a conexão', async () => {
    const pendente = respostaPendente();
    servico.responder.mockReturnValueOnce(pendente.promessa);
    const requisicao = request(app).post('/chat').send({ mensagem: 'Oi' });
    const primeira = requisicao.then((r) => r).catch(() => null);

    try {
      await vi.waitFor(() => expect(servico.responder).toHaveBeenCalledTimes(1));
      requisicao.abort();
      const bloqueada = await request(app).post('/chat').send({ mensagem: 'Outra' }).expect(429);
      expect(bloqueada.body.error).toBe('too_many_concurrent_chat_requests');
      expect(servico.responder).toHaveBeenCalledTimes(1);
    } finally {
      pendente.concluir();
      await primeira;
    }
    await request(app).post('/chat').send({ mensagem: 'Agora' }).expect(200);
  });
});
