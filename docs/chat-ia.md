# Chat com IA

O chat da Capivarinha está integrado à rota pública `POST /chat`. O Gemini identifica
o objetivo do visitante e o backend retorna uma orientação do catálogo sobre a navegação
e os processos públicos do ObservaSRS. Frases sociais comuns recebem respostas prontas
sem chamar o provedor.

## Contrato da rota

`POST /chat` (pública, sem login)

Corpo enviado pelo frontend:

```json
{
  "mensagem": "Onde vejo os indicadores e filtro o ano?",
  "historico": [
    { "papel": "usuario", "texto": "Sou novo aqui. Por onde começo?" },
    {
      "papel": "assistente",
      "texto": "Você pode consultar Indicadores e Relatórios."
    }
  ]
}
```

- `mensagem`: a pergunta nova, de 1 a 500 caracteres após remover espaços nas extremidades.
- `historico`: até 10 mensagens da conversa, da mais antiga para a mais nova, com até
  1.000 caracteres em cada `texto`.
  `papel` é `"usuario"` ou `"assistente"`. Na primeira pergunta vem vazio (`[]`).

Resposta esperada (`200`):

```json
{
  "resposta": "No menu, selecione Indicadores e ajuste os filtros disponíveis."
}
```

O histórico ajuda a identificar o próximo passo, mas não acompanha a tela nem comprova
que uma ação foi concluída. Sem contexto suficiente, o assistente pergunta onde o
visitante está. O chat não consulta números do banco, interpreta estatísticas, executa
ações ou ensina operações administrativas. Esses pedidos e assuntos externos recebem:

```json
{ "resposta": "sinto muito, mas isso está além das minhas capacidades" }
```

Erros usam o formato `{ "error": "...", "message": "..." }`; o chat mostra a mensagem
em um aviso. A integração real exige a chave Gemini apenas no `.env` do backend.

## Simulação e configuração

Respostas simuladas são usadas somente com `VITE_USE_MOCKS=true`. Rota inexistente,
backend desligado ou indisponibilidade do provedor aparecem como erro, inclusive no
desenvolvimento. Para usar o Gemini, mantenha essa flag desabilitada.

Veja [configuração, exemplos, limites e verificações](chat-navegacao.md).

## Onde fica o código

- Backend e catálogo: `backend/src/modules/chat/`
- Contrato no Swagger: `backend/src/docs/chat.openapi.ts`
- Links permitidos: `frontend/src/features/chat/ChatResponse.tsx`
- Tela: `frontend/src/features/chat/ChatWidget.tsx`
- Lógica (envio, histórico, simulação): `frontend/src/features/chat/useChat.ts`
- Textos (nome do mascote, saudação, sugestões): `frontend/src/features/chat/content.ts`
- Chamada à API: `frontend/src/services/chat.ts`
- Tipos do contrato: `ChatRequest` e `ChatResponse` em `frontend/src/types/api.ts`
