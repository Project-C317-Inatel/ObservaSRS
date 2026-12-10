# Casos de teste do ObservaSRS

Este documento lista os principais cenários de teste do sistema, com pré-condições, passos e
resultado esperado. Cada caso indica **onde está automatizado** ou se é **manual**, para que
qualquer pessoa da equipe consiga repetir o teste ou encontrar o código que o verifica.

Situação em 10/12/2026, na `main`:

| Camada                | Ferramenta               | Onde fica                  | Resultado                |
| --------------------- | ------------------------ | -------------------------- | ------------------------ |
| Unidade e componentes | Vitest + Testing Library | `frontend/src/**/*.test.*` | 262 testes, 48 arquivos  |
| Backend (sem banco)   | Vitest + Supertest       | `backend/test/`            | 109 testes               |
| Backend (com banco)   | Vitest + PostgreSQL      | `backend/test/integration` | `npm run test:all`       |
| E2E (navegador)       | Playwright               | `e2e/`                     | 17 testes, rodam no CI   |
| Cobertura do front    | Vitest (v8)              | `npm run test:coverage`    | 84% linhas, 73% branches |

## Como ler as tabelas

- **ID**: identificador do caso (`CT-<módulo>-<número>`).
- **Req.**: funcionalidade da proposta da Prefeitura que o caso cobre (1 a 8, ver o fim do documento).
- **Automação**: arquivo do teste automatizado. `Manual` indica um caso conferido à mão,
  geralmente porque depende de duas sessões, de tempo ou da aparência da tela.

Para os casos manuais, o ambiente é o da seção "Como rodar" do README, com os dados de
demonstração (`npm run db:demo` no backend) quando o caso precisar de dados publicados.

---

## 1. Navegação pública

| ID       | Req. | Cenário                   | Pré-condições                       | Passos                                                   | Resultado esperado                                               | Automação                            |
| -------- | ---- | ------------------------- | ----------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------ |
| CT-PUB-1 | 3    | Home com dados publicados | Registros de indicadores publicados | Abrir `/`                                                | Cards da hero mostram o último valor publicado de cada indicador | `e2e/public.spec.ts`                 |
| CT-PUB-2 | 3    | Navegação pelas páginas   | —                                   | Clicar em cada item do menu principal                    | Cada página abre com o seu título                                | `e2e/public.spec.ts`                 |
| CT-PUB-3 | —    | Menu no celular           | Tela estreita (celular)             | Abrir o menu e escolher uma página                       | O menu abre, navega e fecha                                      | `e2e/public.spec.ts`                 |
| CT-PUB-4 | —    | Endereço inexistente      | —                                   | Abrir `/pagina-que-nao-existe`                           | Volta para a home                                                | `e2e/public.spec.ts`, `App.test.tsx` |
| CT-PUB-5 | —    | Site sem dados            | Banco sem registros publicados      | Abrir a home e Indicadores                               | Mensagens de "sem dados"; nenhum número inventado                | `IndicatorsPage.test.tsx`            |
| CT-PUB-6 | —    | Materiais da cidade       | —                                   | Abrir `/cidade` e clicar nos links do álbum e do livreto | Abrem a fonte oficial em uma nova aba                            | `CityPage.test.tsx`                  |

## 2. Indicadores e relatórios

| ID       | Req. | Cenário                           | Pré-condições                          | Passos                                                          | Resultado esperado                                                       | Automação                                                                                    |
| -------- | ---- | --------------------------------- | -------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| CT-IND-1 | 1, 4 | Filtro por setor                  | Indicadores de dois setores publicados | Em Indicadores, escolher um setor                               | Só aparecem indicadores do setor; "Limpar filtros" volta ao início       | `e2e/public.spec.ts`                                                                         |
| CT-IND-2 | 4    | Filtro por ano e mês              | Série com vários meses                 | Escolher ano e mês                                              | Gráfico e tabela mostram só o período escolhido                          | `IndicatorsPage.test.tsx`                                                                    |
| CT-IND-3 | 1    | Fontes diferentes não se misturam | Mesmo indicador em duas fontes         | Abrir o indicador                                               | É preciso escolher a fonte; os valores das fontes não são somados        | `IndicatorsPage.test.tsx`                                                                    |
| CT-IND-4 | 1    | Rascunho não aparece no site      | Registro salvo sem publicar            | Consultar a API pública e a página Indicadores                  | O registro não aparece                                                   | `backend/test/integration/catalogo.test.ts`                                                  |
| CT-REL-1 | 2    | Baixar relatório publicado        | Relatório publicado com PDF            | Na home, clicar em "Baixar PDF"                                 | O PDF original é baixado                                                 | `e2e/reports.spec.ts`                                                                        |
| CT-REL-2 | 2    | Publicar exige PDF                | Relatório sem arquivo                  | Tentar publicar                                                 | A publicação é recusada até o PDF ser enviado                            | `backend/test/e2e/fluxos.test.ts`, `AdminReportsPage.test.tsx`                               |
| CT-REL-3 | 2    | PDF inválido ou grande            | —                                      | Enviar um texto renomeado para `.pdf`, ou um PDF acima de 10 MB | O arquivo é recusado, com mensagem                                       | `backend/test/unit/pdf-validacao.test.ts`, `FileInput.test.tsx`, `AdminReportsPage.test.tsx` |
| CT-REL-4 | 2    | Despublicar bloqueia o download   | Relatório publicado                    | Despublicar e tentar baixar                                     | O download deixa de funcionar; o arquivo é mantido para publicar de novo | `backend/test/e2e/fluxos.test.ts`                                                            |

## 3. Coleta autônoma (formulário dos hotéis)

| ID       | Req. | Cenário                    | Pré-condições                | Passos                                            | Resultado esperado                                            | Automação                                                 |
| -------- | ---- | -------------------------- | ---------------------------- | ------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------- |
| CT-COL-1 | 6    | Formulário vazio           | —                            | Abrir `/coleta` e enviar sem preencher            | Mensagens de campo obrigatório; nada é enviado                | `e2e/collection.spec.ts`                                  |
| CT-COL-2 | 6    | CNPJ inválido e mês futuro | —                            | Informar CNPJ com dígito errado e mês futuro      | Os dois campos são recusados, com mensagem                    | `e2e/collection.spec.ts`, `useColetaAutonomaForm.test.ts` |
| CT-COL-3 | 6    | Envio válido               | —                            | Preencher corretamente e enviar                   | Mensagem de sucesso; a coleta fica **Pendente** para a SMCELT | `e2e/collection.spec.ts`                                  |
| CT-COL-4 | 6    | Uma coleta por mês         | Coleta já enviada para o mês | Enviar de novo para o mesmo estabelecimento e mês | O segundo envio é recusado                                    | `backend/test/integration/coletas-pit-pdf.test.ts`        |
| CT-COL-5 | 6    | Leitos inválidos           | —                            | Informar leitos negativos ou com vírgula          | O valor é recusado; zero é aceito                             | `backend/test/unit/coleta-pit-regras.test.ts`             |

## 4. Acesso ao painel

| ID       | Req. | Cenário                         | Pré-condições        | Passos                                                                                    | Resultado esperado                                   | Automação                                                      |
| -------- | ---- | ------------------------------- | -------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------- |
| CT-ACE-1 | 5    | Painel sem login                | Sem sessão           | Abrir `/admin`                                                                            | Vai para `/login`                                    | `e2e/authentication.spec.ts`                                   |
| CT-ACE-2 | 5    | Senha incorreta                 | —                    | Entrar com senha errada                                                                   | Mensagem de erro; nenhuma sessão criada              | `e2e/authentication.spec.ts`, `backend/test/auth.test.ts`      |
| CT-ACE-3 | 5    | Conta pendente ou rejeitada     | Conta não aprovada   | Tentar entrar                                                                             | O acesso é negado, com mensagem                      | `e2e/authentication.spec.ts`                                   |
| CT-ACE-4 | 5    | Permissão do ADMIN              | Conta ADMIN aprovada | Entrar e abrir `/admin/solicitacoes`                                                      | Entra no painel, mas não vê nem abre as Solicitações | `e2e/authentication.spec.ts`, `AdminLayout.test.tsx`           |
| CT-ACE-5 | 5    | Sessão mantida                  | Logada no painel     | Recarregar a página                                                                       | Continua logada                                      | `e2e/authentication.spec.ts`                                   |
| CT-ACE-6 | 5    | Sair                            | Logada no painel     | Clicar em Sair                                                                            | Vai para o login; `/admin` volta a pedir login       | `e2e/authentication.spec.ts`, `AdminLayout.test.tsx`           |
| CT-ACE-7 | 5    | Sessão expirada (401)           | Logada no painel     | Encerrar a sessão por fora (`POST /auth/logout` no Swagger) e clicar em "Atualizar lista" | Vai para o login, em qualquer tela do painel         | `api.test.ts`, `AdminLayout.test.tsx`; **Manual** no navegador |
| CT-ACE-8 | 5    | Sem permissão (403) não desloga | Conta ADMIN          | Chamar uma rota só do SUPER_ADMIN                                                         | Mensagem de permissão; a sessão continua             | `api.test.ts`                                                  |
| CT-ACE-9 | 5    | Token adulterado ou expirado    | —                    | Usar um JWT de outra chave ou vencido                                                     | A API recusa                                         | `backend/test/unit/auth-regras.test.ts`                        |

## 5. Solicitações de acesso (SUPER_ADMIN)

| ID       | Req. | Cenário                           | Pré-condições              | Passos                                                       | Resultado esperado                                   | Automação                                                          |
| -------- | ---- | --------------------------------- | -------------------------- | ------------------------------------------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------ |
| CT-SOL-1 | 5    | Solicitar acesso                  | —                          | Preencher `/solicitar-acesso`                                | A conta fica Pendente; a senha é guardada como hash  | `RegisterPage.test.tsx`, `backend/test/integration/acesso.test.ts` |
| CT-SOL-2 | 5    | Aprovar                           | Solicitação pendente       | Clicar em Aprovar e confirmar na caixa                       | A pessoa sai da lista de pendentes e consegue entrar | `e2e/authentication.spec.ts`, `AccessRequestsPage.test.tsx`        |
| CT-SOL-3 | 5    | Rejeitar                          | Solicitação pendente       | Clicar em Rejeitar e confirmar                               | A conta fica Rejeitada e não consegue entrar         | `e2e/authentication.spec.ts`                                       |
| CT-SOL-4 | 5    | Cancelar a confirmação            | Solicitação pendente       | Clicar em Aprovar e depois em Cancelar (ou Esc)              | Nada muda                                            | `AccessRequestsPage.test.tsx`, `ConfirmDialog.test.tsx`            |
| CT-SOL-5 | 5    | Duas pessoas ao mesmo tempo (409) | Painel aberto em duas abas | Aprovar na aba 1 e, sem atualizar, rejeitar a mesma na aba 2 | A aba 2 mostra o erro e recarrega a lista            | `AccessRequestsPage.test.tsx`; **Manual** com duas abas            |

## 6. Coletas no painel

| ID       | Req. | Cenário                           | Pré-condições               | Passos                                               | Resultado esperado                                           | Automação                                             |
| -------- | ---- | --------------------------------- | --------------------------- | ---------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| CT-CAD-1 | 6    | Filtros de avaliação e publicação | Coletas em vários estados   | Combinar "Avaliação" e "Publicação"                  | Só aparecem as coletas que passam nos dois filtros           | `AdminCollectionsPage.test.tsx`                       |
| CT-CAD-2 | 6    | Formatação                        | Coleta com CNPJ sem máscara | Abrir a lista e "Gerenciar"                          | Mês como `11/2026`, avaliação por extenso e CNPJ com máscara | `AdminCollectionsPage.test.tsx`, `formatters.test.ts` |
| CT-CAD-3 | 6    | Aprovar não publica               | Coleta pendente             | Aprovar                                              | Fica Aprovada e Não publicada                                | `backend/test/e2e/fluxos.test.ts`                     |
| CT-CAD-4 | 6    | Publicar entra no resumo público  | Coleta aprovada             | Publicar e abrir Indicadores › Coletas de hospedagem | O total de estabelecimentos e de leitos inclui a coleta      | `backend/test/e2e/fluxos.test.ts`                     |
| CT-CAD-5 | 6    | Estabelecimento desativado        | Coleta publicada            | Desativar o estabelecimento                          | A coleta sai do resumo público                               | `backend/test/integration/coletas-pit-pdf.test.ts`    |

## 7. Cadastros do painel e PIT

| ID       | Req. | Cenário                      | Pré-condições             | Passos                                                 | Resultado esperado                                        | Automação                                                           |
| -------- | ---- | ---------------------------- | ------------------------- | ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------- |
| CT-CAT-1 | 1, 5 | Fluxo completo de indicador  | —                         | Cadastrar setor, indicador, fonte e registro; publicar | O valor aparece na consulta pública; ao despublicar, some | `backend/test/e2e/fluxos.test.ts`                                   |
| CT-CAT-2 | 5    | Nome de setor repetido       | Setor existente           | Cadastrar outro com o mesmo nome                       | Mensagem de conflito                                      | `backend/test/integration/catalogo.test.ts`                         |
| CT-CAT-3 | 5    | Excluir cadastro             | Cadastro sem vínculos     | Clicar em Excluir e confirmar                          | Some da lista; cancelar não exclui                        | `EntityManager.test.tsx`, `backend/test/exclusao-cadastros.test.ts` |
| CT-CAT-4 | 5    | Excluir cadastro com vínculo | Setor com indicadores     | Tentar excluir                                         | A exclusão é bloqueada e o motivo aparece                 | `EntityManager.test.tsx`                                            |
| CT-PIT-1 | 8    | Item ativo e inativo         | Itens do PIT cadastrados  | Abrir `/inventario`                                    | Só aparecem os itens ativos                               | `e2e/public.spec.ts`, `backend/test/e2e/fluxos.test.ts`             |
| CT-PIT-2 | 8    | Categoria sem itens          | —                         | Filtrar uma categoria vazia                            | Mensagem "Nenhum item cadastrado nesta categoria."        | `e2e/public.spec.ts`                                                |
| CT-PIT-3 | 8    | Revisão do item              | Item com revisão pendente | Registrar a revisão                                    | A pendência some e a data de atualização muda             | `backend/test/integration/coletas-pit-pdf.test.ts`                  |

## 8. Chat da Capivarinha e segurança da API

| ID       | Req. | Cenário                         | Pré-condições               | Passos                                  | Resultado esperado                                                 | Automação                             |
| -------- | ---- | ------------------------------- | --------------------------- | --------------------------------------- | ------------------------------------------------------------------ | ------------------------------------- |
| CT-CHA-1 | —    | Pergunta sobre o site           | Chave do Gemini configurada | Perguntar como enviar uma coleta        | Orientação com o nome das páginas, sem inventar funções            | `backend/test/chat.test.ts`           |
| CT-CHA-2 | —    | Pergunta fora do assunto        | —                           | Perguntar algo sem relação com o site   | O chat recusa educadamente                                         | `backend/test/chat.test.ts`           |
| CT-CHA-3 | —    | Gemini indisponível ou lento    | —                           | Simular falha, cota esgotada ou demora  | Mensagem de indisponibilidade; o resto da API continua funcionando | `backend/test/chat.test.ts`           |
| CT-SEG-1 | —    | Excesso de requisições          | —                           | Enviar muitas requisições do mesmo IP   | A API limita (429) antes de processar o corpo                      | `backend/test/seguranca-http.test.ts` |
| CT-SEG-2 | —    | Corpo inválido ou grande demais | —                           | Enviar JSON quebrado ou acima do limite | 400 ou 413, sem expor o conteúdo enviado                           | `backend/test/seguranca-http.test.ts` |

## 9. Verificações manuais de interface

| ID       | Cenário               | Passos                                                  | Resultado esperado                                                                            |
| -------- | --------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| CT-MAN-1 | Celular               | Abrir as páginas no modo celular do navegador (F12)     | Nada vaza da tela; tabelas rolam para o lado; cards empilham                                  |
| CT-MAN-2 | Teclado               | Navegar pelo site e pelo painel só com Tab, Enter e Esc | Todo controle é alcançável; a caixa de confirmação abre com foco em Cancelar e fecha com Esc  |
| CT-MAN-3 | Dados de demonstração | `npm run db:demo` e abrir a home                        | Cards, gráficos, relatórios e PIT preenchidos; `npm run db:demo:remover` apaga só esses dados |

---

## Funcionalidades da proposta (coluna "Req.")

1. Indicadores turísticos · 2. Relatórios públicos em PDF · 3. Dashboard visual ·
2. Filtros por período e setor · 5. Painel administrativo · 6. Coleta autônoma ·
3. Página Cadastur/FNRH · 8. Inventário Turístico (PIT)

A página Cadastur/FNRH (7) é informativa e é coberta pela navegação pública (CT-PUB-2).

## O que ainda não é testado

- **Acessibilidade automatizada** (por exemplo, `vitest-axe`): hoje é verificada por papéis
  ARIA nos testes de componente e pelo caso manual CT-MAN-2.
- **Desempenho e carga** (por exemplo, k6): não há testes; o limite de requisições da API é
  coberto por CT-SEG-1.
