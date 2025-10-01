import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey, X-Pushinpay-Signature',
};

interface WebhookPayload {
  event: string;
  payment: {
    id: string;
    status: string;
    value: number;
    paidAt?: string;
    pixCode: string;
  };
}

async function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const signatureBytes = await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(payload)
    );

    const expectedSignature = Array.from(new Uint8Array(signatureBytes))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    return expectedSignature === signature;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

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

    const payload = await req.text();
    const signature = req.headers.get('X-Pushinpay-Signature') || '';

    console.log('Webhook received:', payload);

    const webhookData: WebhookPayload = JSON.parse(payload);

    const { data: transaction } = await supabase
      .from('transactions')
      .select(`
        *,
        checkouts (
          id,
          product_name,
          delivery_link,
          auto_delivery,
          user_id,
          payment_gateways (
            webhook_secret
          )
        )
      `)
      .eq('external_id', webhookData.payment.id)
      .maybeSingle();

    if (!transaction) {
      console.log('Transaction not found for payment ID:', webhookData.payment.id);
      return new Response(
        JSON.stringify({ error: 'Transaction not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const webhookSecret = transaction.checkouts.payment_gateways?.webhook_secret;
    if (webhookSecret && signature) {
      const isValid = await verifyWebhookSignature(payload, signature, webhookSecret);
      if (!isValid) {
        console.error('Invalid webhook signature');
        return new Response(
          JSON.stringify({ error: 'Invalid signature' }),
          {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    let newStatus = transaction.status;
    let paidAt = transaction.paid_at;

    switch (webhookData.event) {
      case 'payment.approved':
      case 'payment.paid':
        newStatus = 'paid';
        paidAt = webhookData.payment.paidAt || new Date().toISOString();
        break;
      case 'payment.cancelled':
        newStatus = 'cancelled';
        break;
      case 'payment.expired':
        newStatus = 'expired';
        break;
      case 'payment.refunded':
        newStatus = 'refunded';
        break;
    }

    await supabase
      .from('transactions')
      .update({
        status: newStatus,
        paid_at: paidAt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', transaction.id);

    if (newStatus === 'paid' && transaction.checkouts.auto_delivery && transaction.checkouts.delivery_link) {
      await supabase
        .from('deliveries')
        .insert({
          transaction_id: transaction.id,
          delivery_link: transaction.checkouts.delivery_link,
          email_sent: false,
        });

      const emailFunctionUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/send-delivery-email`;

      fetch(emailFunctionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        },
        body: JSON.stringify({
          transactionId: transaction.id,
          customerEmail: transaction.customer_email,
          customerName: transaction.customer_name,
          deliveryLink: transaction.checkouts.delivery_link,
          productName: transaction.checkouts.product_name || 'Seu produto',
        }),
      }).catch(err => console.error('Failed to send delivery email:', err));
    }

    console.log(`Webhook processed: ${webhookData.event} for transaction ${transaction.id}`);

    return new Response(
      JSON.stringify({ success: true, status: newStatus }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Webhook processing error:', error);

    return new Response(
      JSON.stringify({
        error: 'Webhook processing failed',
        message: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});