export const chatPaths = {
  '/chat': {
    post: {
      tags: ['Assistente de navegação'],
      summary: 'Pedir orientação sobre as páginas e os processos do ObservaSRS',
      description:
        'Público, sem login. O Gemini considera o histórico para identificar o objetivo do visitante e o backend retorna uma orientação do catálogo: primeiro acesso, pesquisa de dados, exploração da cidade, páginas públicas, Cadastur/FNRH e envio de coletas. Frases sociais comuns e isoladas recebem respostas prontas sem chamar o Gemini; outras mensagens são interpretadas pelo modelo, incluindo agradecimentos, elogios, despedidas e insatisfação com o atendimento. Para orientar o próximo passo, usa a etapa informada pelo visitante; sem contexto, pergunta onde ele está. Não acompanha a tela, ensina operações administrativas, consulta dados ou executa ações. Assuntos administrativos, externos ou classificação inválida recebem a recusa padrão com HTTP 200. Limite de 20 requisições por minuto por IP. Conversas não são persistidas; mensagem e histórico são enviados ao Google Gemini. Não envie senhas ou dados pessoais.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/MensagemChat' },
            examples: {
              agradecimento: { value: { mensagem: 'Obrigado pela ajuda!', historico: [] } },
              insatisfacao: { value: { mensagem: 'Não gostei do serviço.', historico: [] } },
              proximoPasso: {
                value: {
                  mensagem: 'Agora que cheguei até aqui, o que faço em seguida?',
                  historico: [
                    { papel: 'usuario', texto: 'Preenchi a Coleta, mas ainda não enviei.' },
                  ],
                },
              },
              primeiroAcesso: {
                value: {
                  mensagem: 'Sou novo aqui, nunca mexi no site. O que deveria fazer primeiro?',
                  historico: [],
                },
              },
              pesquisa: {
                value: {
                  mensagem: 'Preciso encontrar dados para um trabalho. Por onde começo?',
                  historico: [],
                },
              },
              empresa: {
                value: { mensagem: 'Onde posso cadastrar minha empresa?', historico: [] },
              },
              esclarecerCadastro: { value: { mensagem: 'Onde faço os cadastros?', historico: [] } },
              indicadores: { value: { mensagem: 'Onde vejo os indicadores?', historico: [] } },
              relatorios: { value: { mensagem: 'Como baixo um relatório em PDF?', historico: [] } },
              foraDoEscopo: { value: { mensagem: 'Qual é a capital da França?', historico: [] } },
            },
          },
        },
      },
      responses: {
        '200': {
          description: 'Orientação, pergunta de esclarecimento ou recusa padrão.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RespostaChat' },
              examples: {
                recusa: {
                  value: { resposta: 'sinto muito, mas isso está além das minhas capacidades' },
                },
              },
            },
          },
        },
        ...Object.fromEntries(
          Object.entries({
            '400': 'Mensagem inválida: texto vazio, campos desconhecidos ou limites excedidos.',
            '429':
              'Limite geral ou de 20 mensagens por minuto por IP excedido, ou concorrencia do chat ocupada. Uma tarefa por IP e CHAT_MAX_CONCURRENT_REQUESTS no total (padrao 3). Retry-After informa quando tentar novamente.',
            '503':
              'Chave ausente, falha de rede, credencial inválida, cota excedida ou serviço Gemini indisponível. Para 503 do provedor, há somente uma nova tentativa dentro do prazo total; se persistir, retorna chat_provider_unavailable.',
            '504': 'Prazo total excedido, incluindo eventual espera e segunda tentativa ao Gemini.',
          }).map(([status, description]) => [
            status,
            {
              description,
              content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } },
            },
          ]),
        ),
      },
    },
  },
};

export const chatSchemas = {
  MensagemChat: {
    type: 'object',
    additionalProperties: false,
    required: ['mensagem'],
    properties: {
      mensagem: { type: 'string', minLength: 1, maxLength: 500 },
      historico: {
        type: 'array',
        maxItems: 10,
        default: [],
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['papel', 'texto'],
          properties: {
            papel: { type: 'string', enum: ['usuario', 'assistente'] },
            texto: { type: 'string', minLength: 1, maxLength: 1000 },
          },
        },
      },
    },
  },
  RespostaChat: {
    type: 'object',
    required: ['resposta'],
    properties: { resposta: { type: 'string' } },
  },
};
