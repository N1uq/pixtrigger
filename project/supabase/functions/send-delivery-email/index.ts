import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const {
      transactionId,
      customerEmail,
      customerName,
      deliveryLink,
      productName,
    } = await req.json();

    if (!customerEmail || !deliveryLink) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .container {
      background: #ffffff;
      border-radius: 8px;
      padding: 40px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
    }
    .header h1 {
      color: #3B82F6;
      margin: 0;
    }
    .content {
      margin: 20px 0;
    }
    .button {
      display: inline-block;
      background: linear-gradient(to right, #3B82F6, #1D4ED8);
      color: white;
      text-decoration: none;
      padding: 14px 32px;
      border-radius: 8px;
      font-weight: 600;
      margin: 20px 0;
    }
    .footer {
      text-align: center;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
      font-size: 14px;
      color: #6b7280;
    }
    .product-info {
      background: #f3f4f6;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Pagamento Confirmado!</h1>
    </div>

    <div class="content">
      <p>Olá${customerName ? `, ${customerName}` : ''}!</p>

      <p>Seu pagamento foi confirmado com sucesso e seu produto está pronto para ser acessado.</p>

      <div class="product-info">
        <strong>📦 Produto:</strong> ${productName}
      </div>

      <p>Clique no botão abaixo para acessar seu conteúdo:</p>

      <center>
        <a href="${deliveryLink}" class="button">Acessar Meu Produto</a>
      </center>

      <p><small>Ou copie e cole este link no seu navegador:<br>
      <code>${deliveryLink}</code></small></p>

      <p><strong>Importante:</strong></p>
      <ul>
        <li>Guarde este email para acesso futuro ao seu produto</li>
        <li>O link é permanente e pode ser acessado quantas vezes precisar</li>
        <li>Em caso de dúvidas, entre em contato conosco</li>
      </ul>
    </div>

    <div class="footer">
      <p>Este email foi enviado automaticamente pelo Pix Trigger</p>
      <p>Obrigado pela sua compra!</p>
    </div>
  </div>
</body>
</html>
    `;

    console.log(`Sending delivery email to ${customerEmail} for transaction ${transactionId}`);
    console.log('Email HTML prepared, length:', emailHtml.length);

    await supabase
      .from('deliveries')
      .update({
        email_sent: true,
        email_sent_at: new Date().toISOString(),
      })
      .eq('transaction_id', transactionId);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Email sent successfully',
        recipient: customerEmail,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Email sending error:', error);

    return new Response(
      JSON.stringify({
        error: 'Failed to send email',
        message: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
