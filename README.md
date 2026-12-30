# Welcome to your Lovable project

# Assistente Financeiro de Viagem com MCP

Web app em formato de chat integrado à experiência de uma agência de viagens, ajudando o cliente a decidir se uma viagem cabe no orçamento antes de fechar o pacote.

> **Aviso:** Este projeto é um ambiente de demonstração com **dados financeiros fictícios (Sandbox)**. Nenhuma chave, token ou senha real está versionada neste repositório. A Plaid é usada apenas como laboratório e não representa o Open Finance brasileiro (que em produção exige consentimento e segurança específicos).

## Link do App Publicado
- **Demo no ar:** `[Lovable](https://lovable.dev/projects/0b7da68c-1350-525b-924f-37ff69afd751)`

## Onde o cliente está e como o assistente ajuda
- **Contexto:** Cliente navegando em uma agência de viagens no momento da decisão de compra.
- **O que o assistente responde:** Saldos disponíveis, dívida atual do cartão, viabilidade da viagem e **3 tabelas de padrões de gasto** (por categoria, maiores gastos e recorrências).
- **De onde vem cada dado:**
  - **Pluggy (via MCP HTTP):** documentação conceitual sobre Open Finance no Brasil (ex.: o que é um *Item*).
  - **Plaid Sandbox (via MCP STDIO):** contas, saldos e transações fictícias.
  - **App Web (Etapa 1):** dados locais mockados seguindo o modelo da Plaid para não expor chaves no frontend.

## Fluxo de uma resposta ("Qual é o meu saldo?")
1. Usuário faz a pergunta no chat.
2. O modelo identifica a ferramenta necessária no servidor MCP da Plaid.
3. O servidor consulta `/accounts/balance/get` na API Sandbox.
4. O JSON retorna `current`, `available`, `limit` e o tipo da conta (`depository` ou `credit`).
5. **Por que o cartão aparece como dívida?** Na Plaid, o campo `current` de contas do tipo `credit` representa o valor devido na fatura (positivo = dívida).
6. A IA organiza os números em linguagem simples e sinaliza que são dados de teste.

## Como configurar os servidores MCP (Windows)

### 1. Pluggy (Streamable HTTP — sem chave)
No arquivo `mcp_config.json`:
```json
{
  "mcpServers": {
    "pluggy-docs": {
      "url": "[https://mcp.pluggy.ai/mcp](https://mcp.pluggy.ai/mcp)"
    }
  }
}
```
<img width="1133" height="781" alt="image" src="https://github.com/user-attachments/assets/10383c33-afb9-4626-8f5f-2943042e73d5" />

<img width="1138" height="786" alt="image" src="https://github.com/user-attachments/assets/712e99d9-64ed-4954-a2e2-84a0a788e786" />

<img width="1755" height="848" alt="image" src="https://github.com/user-attachments/assets/2e92e6fa-50a1-448f-baa8-99261f6ba009" />
