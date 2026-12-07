# Chat com IA

O frontend já tem o chat pronto (botão com o mascote no canto da tela, em todas as páginas públicas).
Falta só a rota do backend que responde com a IA.

## Contrato da rota

`POST /chat` (pública, sem login)

Corpo enviado pelo frontend:

```json
{
  "mensagem": "Quantos leitos a cidade tem?",
  "historico": [
    { "papel": "usuario", "texto": "Oi" },
    { "papel": "assistente", "texto": "Oi! Sou o assistente do ObservaSRS..." }
  ]
}
```

- `mensagem`: a pergunta nova (até 500 caracteres).
- `historico`: as últimas 10 mensagens da conversa, da mais antiga para a mais nova.
  `papel` é `"usuario"` ou `"assistente"`. Na primeira pergunta vem vazio (`[]`).

Resposta esperada (`200`):

```json
{ "resposta": "Santa Rita do Sapucaí tem ..." }
```

Em caso de erro, use o mesmo formato das outras rotas (`{ "error": "...", "message": "..." }`):
o chat mostra a `message` num aviso vermelho.

## Como testar antes da rota existir

Em desenvolvimento (`npm run dev`), se a rota `/chat` ainda não existir (404) ou o backend estiver
desligado, o chat mostra uma **resposta simulada**. Com `VITE_USE_MOCKS=true` ele nem chama a API.
Assim que a rota existir, a resposta de verdade aparece sozinha, sem mudar nada no frontend.

## Onde fica o código

- Tela: `frontend/src/features/chat/ChatWidget.tsx`
- Lógica (envio, histórico, simulação): `frontend/src/features/chat/useChat.ts`
- Textos (nome do mascote, saudação, sugestões): `frontend/src/features/chat/content.ts`
- Chamada à API: `frontend/src/services/chat.ts`
- Tipos do contrato: `ChatRequest` e `ChatResponse` em `frontend/src/types/api.ts`