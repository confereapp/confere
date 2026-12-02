<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/native/assets/images/logo/logo_claro.png">
  <img src="apps/native/assets/images/logo/logo_escuro.png" alt="Logo do Confere" width="120">
</picture>

# Confere

**Confira seu trabalho contra a rubrica antes de entregar.**

O Confere lê seu TCC ou relatório, compara com a lista de requisitos e mostra,<br>
para cada item, o trecho e a página que comprovam que ele foi atendido.

![Expo](https://img.shields.io/badge/Expo_58-2F6BFF?style=flat-square&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-2F6BFF?style=flat-square&logo=react&logoColor=white)
![Bun](https://img.shields.io/badge/Bun_+_Elysia-141821?style=flat-square&logo=bun&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-141821?style=flat-square&logo=postgresql&logoColor=white)
![PyTorch](https://img.shields.io/badge/IA_própria-PyTorch-1E9E62?style=flat-square&logo=pytorch&logoColor=white)

</div>

---

## Como funciona

```
  1. Crie o projeto        2. Envie a entrega        3. Veja o resultado
  ─────────────────        ──────────────────        ───────────────────
  Cole a rubrica.          PDF ou DOCX, com          Cada requisito vem como
  O app separa os          controle de versão.       ● Atendido, com citação e página
  requisitos e você                                  ● Revisar, quando falta evidência
  confirma.
```

| Status | Significado |
|---|---|
| 🟢 **Atendido** | A IA achou um trecho que sustenta o requisito. A citação existe literalmente no arquivo. |
| 🟠 **Revisar** | Não houve evidência suficiente. Cabe ao estudante conferir. |
| 🔴 **Faltando** | Só o usuário marca. A IA nunca afirma que algo está ausente. |

O Confere ajuda na conferência, mas não dá nota. A decisão final é sempre do estudante.

## O que tem no app

- **Conta:** cadastro e login por e-mail e senha ou com Google, além de recuperação de senha por e-mail.
- **Início:** resumo dos projetos, cobertura dos requisitos e última entrega.
- **Projetos:** cadastro do trabalho e da rubrica, com separação automática dos itens e revisão antes de salvar.
- **Entregas:** envio de PDF, DOCX, XLSX ou TXT por versão. A análise automática roda para PDF e DOCX.
- **Resultado:** filtros por status (Todos, Pendentes, Atendidos) e detalhe com a citação e a página de cada requisito.
- **Perfil:** dados da conta e tema claro ou escuro.

## A IA

A IA é própria: a equipe a treinou do zero, sem usar pesos de terceiros.

| | |
|---|---|
| Modelo | Transformer tipo GPT, 60,4 M parâmetros, 10 camadas |
| Pré-treino | 983 M tokens da Wikipédia em português (8,7 h numa GPU T4) |
| Tokenizador | BPE próprio, 8.192 tokens |
| Classificação | BM25 seleciona 8 trechos e o classificador decide se cada um sustenta o requisito |
| Garantia | Toda citação é validada literalmente contra o arquivo, com hash SHA-256 |

**Teste cego**, com 8 TCCs de 2025 que nunca entraram no treino (128 decisões):

| Métrica | Resultado |
|---|---|
| Precisão nas aprovações | **93%** (IC 95%: 82–98%) |
| Requisitos atendidos que ele aprova | 57% |
| Citação igual ao trecho anotado | 67% |

A meta definida antes do teste não foi batida em todos os pontos, então o modelo segue **experimental**. Os detalhes estão em [`ai/README.md`](ai/README.md).

## Arquitetura

```
          App mobile · React Native + Expo Router
                         │  tRPC (tipado de ponta a ponta)
                         ▼
               Servidor · Bun + ElysiaJS
          ┌──────────────┼──────────────┐
          ▼              ▼              ▼
     PostgreSQL     Cloudflare R2     IA (Python)
    (Drizzle ORM)   (URLs assinadas)  worker de análise
```

| Pasta | O que é |
|---|---|
| `apps/native` | App mobile (Expo 58, React Native, HeroUI Native, Uniwind) |
| `apps/server` | Servidor HTTP em ElysiaJS |
| `apps/api` | Rotas tRPC, validação Zod e worker que chama a IA |
| `packages/db` | Esquema e migrações (Drizzle + PostgreSQL) |
| `packages/auth` | Better Auth (e-mail/senha e Google) |
| `packages/storage` | Upload para S3/R2 por URL pré-assinada |
| `packages/env` | Variáveis de ambiente tipadas |
| `ai/` | Extração de PDF/DOCX, tokenizer, modelo e classificador |

## Rodando localmente

**Requisitos:** [Bun](https://bun.sh) 1.3+, Docker e, para a análise por IA, Python 3.9+.

```sh
bun install
bun run db:start      # sobe o PostgreSQL no Docker
bun run db:push       # cria as tabelas
bun run dev:server    # API em http://localhost:3000
bun run dev:native    # abre o Expo
```

Crie `apps/server/.env`:

```sh
DATABASE_URL=postgresql://postgres:password@localhost:5432/confere
BETTER_AUTH_SECRET=            # 32+ caracteres aleatórios
BETTER_AUTH_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3001

# Armazenamento (Cloudflare R2 ou outro compatível com S3)
S3_BUCKET=
S3_REGION=auto
S3_ENDPOINT=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=

# Opcionais
AI_CHECKPOINT=                 # checkpoint do classificador. Sem ele, a análise fica desligada
GOOGLE_CLIENT_ID=              # login com Google
GOOGLE_CLIENT_SECRET=
GMAIL_USER=                    # e-mail de recuperação de senha
GMAIL_APP_PASSWORD=
```

E `apps/native/.env`:

```sh
EXPO_PUBLIC_SERVER_URL=http://localhost:3000
```

Para a IA, siga a seção *Executar* do [`ai/README.md`](ai/README.md). O servidor usa `ai/.venv/bin/python` por padrão, e `AI_PYTHON` troca esse caminho.

### Comandos úteis

| Comando | Faz |
|---|---|
| `bun run check-types` | Checa os tipos de todos os pacotes (roda também no CI) |
| `bun run test` | Testes (Vitest) |
| `bun run check` | Lint e formatação (Biome) |
| `bun run db:studio` | Abre o Drizzle Studio |
| `bun run docker:up` | Sobe servidor e banco no Docker |

### Teste ponta a ponta (Maestro)

[`.maestro/fluxo-completo.yaml`](.maestro/fluxo-completo.yaml) usa o app como um usuário faria: cadastro, criação de projeto, extração dos requisitos, envio de um DOCX e espera pelo resultado da IA.

```sh
brew install mobile-dev-inc/tap/maestro
# com banco, servidor (com AI_CHECKPOINT) e Expo rodando no simulador iOS:
.maestro/preparar.sh                  # coloca o DOCX de exemplo no app Arquivos do simulador
maestro test .maestro/fluxo-completo.yaml
```

O fluxo foi calibrado no iPhone 17e. O login com Google precisa ser testado manualmente.

## Equipe

Projeto Integrador 2026 do Instituto Mauá de Tecnologia (IMT).

<div align="center">
<sub>Feito com ☕ e muito PDF.</sub>
</div>
