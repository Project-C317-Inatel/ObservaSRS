# Roteiro do vídeo: testes do frontend e E2E

## Contexto

Este roteiro corresponde somente à parte sobre frontend e E2E. A parte de backend e pipeline será apresentada pelo Rodrigo.

**Duração sugerida:** até 2 minutos e 10 segundos.

## Roteiro de fala

### Introdução — 10 segundos

> Vou apresentar os testes do frontend e a estrutura E2E do ObservaSRS. O frontend valida comportamentos isolados; o E2E valida a aplicação integrada.

### Testes do frontend — 1 minuto

> Utilizamos Vitest, React Testing Library, `user-event` e `jsdom`.
>
> Os componentes são testados porque representam as interações visíveis, como preencher formulários, clicar e visualizar erros.
>
> Os hooks são testados porque concentram estado e regras de negócio. No formulário de coleta autônoma, por exemplo, validamos CNPJ, período, leitos e os estados de envio.
>
> Os serviços são testados para garantir métodos HTTP, parâmetros, payloads e tratamento de erros nas chamadas da API.
>
> Também testamos rotas e sessões, verificando redirecionamentos e permissões de usuários ADMIN e SUPER_ADMIN.
>
> As entidades priorizadas foram coleta autônoma, indicadores, inventário PIT, relatórios e usuários, pois representam os principais fluxos e riscos de regressão do frontend.

### Testes E2E — 50 segundos

> Para validar a integração, estamos implementando testes E2E com Playwright. Essa abordagem é necessária para encontrar problemas que só aparecem quando navegador, frontend, backend, autenticação e banco funcionam juntos.
>
> Criamos um banco PostgreSQL separado e um seed com usuários, solicitações, indicadores, itens PIT e relatórios.
>
> Usuários e sessões representam autenticação; solicitações representam autorização; coletas representam entrada de dados; indicadores e PIT representam consultas públicas; e relatórios representam publicação e download.
>
> A estrutura ainda está em implementação, mas já possui configuração do Playwright, inicialização dos serviços e dados determinísticos. Os fluxos principais usarão `VITE_USE_MOCKS=false`.

### Encerramento — 10 segundos

> Assim, o frontend oferece validação rápida de componentes, regras e serviços, enquanto o E2E aumenta a confiança nas jornadas completas do sistema.

## O que mostrar na tela

### Testes do frontend

Mostrar rapidamente:

```text
frontend/src/components/forms/ColetaAutonomaForm.test.tsx
frontend/src/hooks/useColetaAutonomaForm.test.ts
frontend/src/components/routing/ProtectedRoute.test.tsx
frontend/src/services/api.test.ts
frontend/src/features/indicators/useIndicators.test.ts
```

Comando:

```bash
cd frontend
npm test
```

Exemplo de código para mostrar:

```tsx
it("deve exibir erros ao submeter formulário vazio", async () => {
  render(<ColetaAutonomaForm onSubmit={vi.fn()} />);

  await userEvent.click(screen.getByRole("button", { name: /enviar/i }));

  expect(screen.getByText(/campo obrigatório/i)).toBeInTheDocument();
});
```

### Estrutura E2E

Mostrar:

```text
playwright.config.ts
docker-compose.e2e.yml
backend/prisma-e2e.config.ts
backend/prisma/seed-e2e.ts
```

Destacar:

```text
VITE_USE_MOCKS=false
E2E_DATABASE_URL=...:5434/observasrs_e2e
```

Comandos, caso seja necessário demonstrar a preparação:

```bash
docker compose -f docker-compose.e2e.yml up -d --wait --wait-timeout 60 postgres-e2e
cd backend
npm run db:e2e:setup
cd ..
npm run e2e
```

## Observação importante

A suíte E2E possui 17 cenários executáveis em quatro arquivos: autenticação e autorização,
coleta, navegação pública e download de PDF. O job `teste_e2e` prepara o banco separado e
executa esses cenários com Playwright. Durante a gravação, mostre o resultado da execução
atual e diferencie os testes E2E dos testes de componentes e serviços do frontend.
