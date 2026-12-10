# Proteções da API do ObservaSRS

As proteções abaixo reduzem abuso e uso excessivo de recursos da aplicação. Elas não
garantem proteção contra ataques que saturem a rede ou a infraestrutura de hospedagem.

## Limites de requisições

| Escopo                                                   | Limite padrão                      | Resposta ao exceder                        |
| -------------------------------------------------------- | ---------------------------------- | ------------------------------------------ |
| API inteira, incluindo documentação e rotas inexistentes | 300 por minuto por IP              | `429`, `too_many_requests`                 |
| Login                                                    | 10 por 15 minutos por IP           | `429`, `too_many_login_attempts`           |
| Solicitação de conta                                     | 5 por hora por IP                  | `429`, `too_many_registration_attempts`    |
| Envio público de coleta                                  | 30 por hora por IP                 | `429`, `too_many_collection_attempts`      |
| Chat                                                     | 20 por minuto por IP               | `429`, `too_many_chat_requests`            |
| Chat em processamento                                    | 1 por IP e 3 no total por processo | `429`, `too_many_concurrent_chat_requests` |

O limite geral conta antes da leitura do JSON, das consultas ao banco e das chamadas ao
Gemini. Os limites específicos continuam sendo aplicados adicionalmente. Respostas de
excesso informam `Retry-After`; aguarde o intervalo antes de tentar novamente. O frontend
recebe o erro normal da API e não deve insistir em um loop de chamadas.
O preflight CORS (`OPTIONS`) é respondido antes da contagem e não executa consultas ou
serviços da aplicação.

As chaves de limite usam o endereço identificado pelo Express. A biblioteca também agrupa
endereços IPv6 para dificultar o contorno do limite pela troca de endereços da mesma faixa.
O chat mantém a vaga ocupada até a tarefa terminar, inclusive se o cliente fechar a conexão,
e a libera após sucesso ou erro. Sua eventual nova tentativa ao Gemini usa essa mesma vaga.

Os contadores ficam na memória de cada processo e são reiniciados quando a API reinicia.
Esses limites não são compartilhados entre várias instâncias da aplicação e não substituem
as cotas configuradas no provedor de IA.

## Configuração local

As opções são opcionais no `.env` do backend; os valores abaixo já são os padrões:

```env
API_RATE_LIMIT_MAX=300
CHAT_MAX_CONCURRENT_REQUESTS=3
TRUST_PROXY_HOPS=0
```

`API_RATE_LIMIT_MAX` aceita inteiros de 1 a 10.000, sempre para uma janela de um minuto.
`CHAT_MAX_CONCURRENT_REQUESTS` aceita inteiros de 1 a 20. O limite de uma tarefa por IP
continua valendo, mesmo quando o limite global de simultaneidade é maior.

`TRUST_PROXY_HOPS=0` usa o endereço da conexão direta e não confia em um IP arbitrário enviado
pelo cliente em `X-Forwarded-For`. Se a API estiver atrás de um proxy, configure apenas a
quantidade real de saltos confiáveis, considerando a topologia da hospedagem. Não altere esse
valor apenas para remover avisos: uma configuração incorreta permite falsificar o IP usado
pelos limites. Veja a [documentação do Express sobre proxies](https://expressjs.com/en/guide/behind-proxies.html).

## Tamanhos, tempos e validação

- JSON: limite de 1 MB. Corpos maiores recebem `413`, `payload_too_large`.
- JSON malformado: recebe `400`, `invalid_json`, sem devolver nem registrar o corpo enviado.
- Chat: mensagem de até 500 caracteres e histórico de até 10 mensagens de 1.000 caracteres.
- PDFs: um arquivo de até 10 MB, sujeito a autenticação, autorização e validação de conteúdo.
- Recebimento HTTP: cabeçalhos limitados a 10 segundos e corpo a 60 segundos; conexões
  keep-alive ociosas têm limite de 5 segundos. Esses são limites de recebimento, não um
  prazo de execução das consultas ao banco.
- Gemini: prazo total de 15 segundos por padrão, incluindo a eventual nova tentativa em
  caso de indisponibilidade. Configuração e erros estão no [guia do chat](chat-navegacao.md).

## Autenticação e demais proteções existentes

Senhas são armazenadas como hash bcrypt. A sessão JWT usa cookie `HttpOnly`, `SameSite=Lax`
e `Secure` em produção. A API confere o estado da conta, a versão da sessão e as permissões
de ADMIN ou SUPER_ADMIN nas rotas protegidas. CORS permite a origem configurada em
`CORS_ORIGIN`; CORS não substitui autenticação nem impede chamadas feitas fora do navegador.

Os endpoints da aplicação usam cabeçalhos do Helmet e os dados de entrada são validados com
Zod. Consultas públicas usam paginação e os arquivos de relatório têm validação e controle
de acesso próprios. A chave Gemini permanece no backend e o `.env` é ignorado pelo Git.

## Dependências corrigidas

- `cross-spawn` foi atualizado de 7.0.6 para 7.1.2, cobrindo os alertas de injeção de
  comandos/argumentos no Windows. Referência: [advisório do pacote](https://github.com/advisories/GHSA-w3gc-668g-rf8f).
- `effect` foi atualizado de 3.20.0 para 3.22.1 para corrigir o alerta de ReDoS em
  `Schema.TemplateLiteral`. O `override` é restrito à dependência de `@prisma/config`;
  Prisma e o cliente continuam em 7.10.1. Referência: [advisório do Effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw).
- As ferramentas de desenvolvimento foram atualizadas dentro das versões principais
  declaradas: ESLint 10.16.0 e TypeScript-ESLint 8.74.0 passam a usar minimatch 11.0.10,
  corrigindo os alertas moderados dessa cadeia de dependências.

O `package-lock.json` registra essas versões para reprodução por `npm ci`. A conferência
de dependências usa `npm audit`; `npm audit --omit=dev` restringe a análise aos pacotes
de produção. A auditoria aponta vulnerabilidades conhecidas e não é uma certificação
de segurança da aplicação.

## Verificação

Na pasta `backend/`, execute `npm test`. Os cenários de `test/seguranca-http.test.ts` verificam
o limite geral, JSON inválido ou excessivo, cabeçalho de IP forjado e controle de chamadas
simultâneas. Também verificam a liberação de vagas após falha e a manutenção da vaga quando
o cliente abandona a requisição. O serviço do chat e o banco são simulados nesses testes:
nenhuma chamada real ao Gemini ou alteração de dados é feita para gerar carga.

O relatório continua sendo gerado em `reports/tests/index.html`. Testes de excesso de
requisições devem ser feitos apenas em ambiente local ou em um ambiente autorizado.

Referências: [segurança no Express](https://expressjs.com/en/advanced/best-practice-security.html),
[express-rate-limit](https://express-rate-limit.mintlify.app/reference/configuration) e
[limites HTTP do Node.js](https://nodejs.org/api/http.html#serverrequesttimeout).
