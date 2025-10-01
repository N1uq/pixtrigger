# Supabase Edge Functions - Pix Trigger

## Funções Disponíveis

### 1. create-pix-payment
Cria pagamentos PIX usando a API da Pushin Pay.

**Endpoint:** `/functions/v1/create-pix-payment`

**Método:** POST

**Body:**
```json
{
  "checkoutId": "uuid",
  "customer": {
    "name": "João Silva",
    "email": "joao@example.com",
    "document": "12345678900"
  }
}
```

**Response:**
```json
{
  "success": true,
  "transaction": {
    "id": "uuid",
    "pixCode": "00020126...",
    "qrCodeBase64": "iVBORw0KGgo...",
    "expiresAt": "2024-10-01T12:00:00Z",
    "amount": 100.00
  }
}
```

### 2. pushinpay-webhook
Processa webhooks da Pushin Pay para atualizar status de pagamentos.

**Endpoint:** `/functions/v1/pushinpay-webhook`

**Método:** POST

**Headers:**
- `X-Pushinpay-Signature`: Assinatura HMAC SHA256

**Body:**
```json
{
  "event": "payment.approved",
  "payment": {
    "id": "pushinpay-payment-id",
    "status": "paid",
    "value": 100.00,
    "paidAt": "2024-10-01T12:00:00Z",
    "pixCode": "00020126..."
  }
}
```

**Eventos Suportados:**
- `payment.approved` / `payment.paid` - Pagamento aprovado
- `payment.cancelled` - Pagamento cancelado
- `payment.expired` - Pagamento expirado
- `payment.refunded` - Pagamento reembolsado

### 3. send-delivery-email
Envia email de entrega automática após pagamento confirmado.

**Endpoint:** `/functions/v1/send-delivery-email`

**Método:** POST

**Body:**
```json
{
  "transactionId": "uuid",
  "customerEmail": "cliente@example.com",
  "customerName": "João Silva",
  "deliveryLink": "https://example.com/produto",
  "productName": "Meu Produto"
}
```

## Deploy das Funções

### Pré-requisitos
- Conta Supabase ativa
- Supabase CLI instalado
- Projeto linkado com `supabase link`

### Deploy Individual

```bash
# Deploy create-pix-payment
supabase functions deploy create-pix-payment

# Deploy pushinpay-webhook
supabase functions deploy pushinpay-webhook

# Deploy send-delivery-email
supabase functions deploy send-delivery-email
```

### Deploy Todas as Funções

```bash
supabase functions deploy
```

## Variáveis de Ambiente

As seguintes variáveis são automaticamente disponibilizadas pelo Supabase:

- `SUPABASE_URL` - URL do projeto Supabase
- `SUPABASE_ANON_KEY` - Chave pública anônima
- `SUPABASE_SERVICE_ROLE_KEY` - Chave de serviço (privilegiada)

Não é necessário configurar manualmente.

## Configuração da Pushin Pay

### 1. Criar Gateway no Pix Trigger

1. Acesse "Gateways de Pagamento"
2. Clique em "Adicionar Gateway"
3. Preencha:
   - Nome: "Pushin Pay - Principal"
   - Provedor: Pushin Pay
   - API Key: Sua chave da Pushin Pay
   - Webhook URL: `https://seu-projeto.supabase.co/functions/v1/pushinpay-webhook`
   - Webhook Secret: Gere um secret forte

### 2. Configurar Webhook na Pushin Pay

1. Acesse o painel da Pushin Pay
2. Vá em "Configurações" → "Webhooks"
3. Adicione novo webhook:
   - URL: `https://seu-projeto.supabase.co/functions/v1/pushinpay-webhook`
   - Eventos: Marque todos os eventos de pagamento
   - Secret: Use o mesmo secret configurado no gateway

## Fluxo de Pagamento

```
1. Cliente preenche formulário no checkout
   ↓
2. Frontend chama /create-pix-payment
   ↓
3. Edge Function busca dados do checkout e gateway
   ↓
4. Edge Function chama API Pushin Pay
   ↓
5. Pushin Pay retorna QR Code e código PIX
   ↓
6. Edge Function salva transação no banco
   ↓
7. Frontend exibe QR Code ao cliente
   ↓
8. Cliente paga via app do banco
   ↓
9. Pushin Pay detecta pagamento
   ↓
10. Pushin Pay envia webhook
   ↓
11. Edge Function valida assinatura
   ↓
12. Edge Function atualiza status da transação
   ↓
13. Se auto_delivery ativo, cria registro de entrega
   ↓
14. Edge Function chama /send-delivery-email
   ↓
15. Cliente recebe email com link do produto
```

## Segurança

### Validação de Webhook

A função `pushinpay-webhook` valida a assinatura HMAC SHA256 usando o webhook secret configurado. Isso garante que apenas requisições autênticas da Pushin Pay sejam processadas.

### Proteção de API Keys

As API Keys da Pushin Pay são armazenadas no banco de dados e acessadas apenas pelas Edge Functions usando o service role key do Supabase.

## Logs e Debugging

### Ver logs em tempo real

```bash
supabase functions logs create-pix-payment --tail
supabase functions logs pushinpay-webhook --tail
supabase functions logs send-delivery-email --tail
```

### Ver logs de uma função específica

```bash
supabase functions logs create-pix-payment --limit 100
```

## Testes

### Testar localmente

```bash
# Servir funções localmente
supabase functions serve

# Em outro terminal, testar
curl -i --location --request POST \
  'http://localhost:54321/functions/v1/create-pix-payment' \
  --header 'Authorization: Bearer YOUR_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
    "checkoutId": "uuid-do-checkout",
    "customer": {
      "name": "Teste",
      "email": "teste@example.com",
      "document": "00000000000"
    }
  }'
```

### Modo Sandbox da Pushin Pay

Use a API Key de sandbox para testes sem movimentar dinheiro real. Configure o gateway marcando a opção "Modo Sandbox".

## Troubleshooting

### Erro: "No payment gateway configured"
- Verifique se o checkout tem um gateway associado
- Confirme que o gateway está ativo

### Erro: "Payment creation failed"
- Verifique se a API Key da Pushin Pay está correta
- Confirme se está usando a URL correta (sandbox/produção)
- Veja os logs da função para mais detalhes

### Webhook não está sendo recebido
- Verifique se a URL do webhook está correta
- Confirme que os eventos estão marcados na Pushin Pay
- Teste o webhook manualmente usando a ferramenta da Pushin Pay

### Email não está sendo enviado
- Verifique os logs da função send-delivery-email
- Confirme que o auto_delivery está ativo no checkout
- Verifique se o delivery_link está configurado

## Suporte

Para mais informações:
- [Documentação Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [Documentação Pushin Pay](https://pushinpay.com.br/docs)
- [Documentação Pix Trigger](/docs)
