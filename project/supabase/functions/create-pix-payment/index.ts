import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface PushinPayPaymentRequest {
  value: number;
  description: string;
  payer: {
    name: string;
    document: string;
    email: string;
  };
  expiresIn?: number;
}

interface PushinPayPaymentResponse {
  id: string;
  status: string;
  value: number;
  pixCode: string;
  qrCodeBase64: string;
  expiresAt: string;
  createdAt: string;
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

    const { checkoutId, customer } = await req.json();

    if (!checkoutId || !customer) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: checkout, error: checkoutError } = await supabase
      .from('checkouts')
      .select(`
        *,
        payment_gateways (
          id,
          api_key,
          api_secret,
          is_sandbox
        )
      `)
      .eq('id', checkoutId)
      .maybeSingle();

    if (checkoutError || !checkout) {
      return new Response(
        JSON.stringify({ error: 'Checkout not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!checkout.payment_gateways) {
      return new Response(
        JSON.stringify({ error: 'No payment gateway configured' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const gateway = checkout.payment_gateways;
    const pushinPayUrl = 'https://api.pushinpay.com.br/api/v1';

    const paymentRequest: PushinPayPaymentRequest = {
      value: checkout.price,
      description: checkout.product_name,
      payer: {
        name: customer.name,
        document: customer.document || '00000000000',
        email: customer.email,
      },
      expiresIn: 900,
    };

    console.log('Creating payment with PushinPay Production API:', {
      url: pushinPayUrl,
      checkoutId: checkout.id,
      amount: checkout.price
    });

    const pushinPayResponse = await fetch(`${pushinPayUrl}/pix/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${gateway.api_key}`,
      },
      body: JSON.stringify(paymentRequest),
    });

    if (!pushinPayResponse.ok) {
      const errorText = await pushinPayResponse.text();
      console.error('PushinPay API Error:', {
        status: pushinPayResponse.status,
        body: errorText
      });

      return new Response(
        JSON.stringify({ 
          error: 'Payment creation failed',
          details: errorText
        }),
        {
          status: pushinPayResponse.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const pushinPayData: PushinPayPaymentResponse = await pushinPayResponse.json();
    console.log('Payment created successfully via PushinPay API');

    const { data: transaction, error: transactionError } = await supabase
      .from('transactions')
      .insert({
        checkout_id: checkout.id,
        pix_code: pushinPayData.pixCode,
        qr_code_base64: pushinPayData.qrCodeBase64,
        amount: checkout.price,
        status: 'pending',
        customer_name: customer.name,
        customer_email: customer.email,
        customer_document: customer.document,
        external_id: pushinPayData.id,
        expires_at: pushinPayData.expiresAt,
      })
      .select()
      .single();

    if (transactionError) {
      console.error('Transaction creation error:', transactionError);
      return new Response(
        JSON.stringify({ error: 'Failed to save transaction' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        transaction: {
          id: transaction.id,
          pixCode: pushinPayData.pixCode,
          qrCodeBase64: pushinPayData.qrCodeBase64,
          expiresAt: pushinPayData.expiresAt,
          amount: checkout.price,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Unexpected error:', error);

    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        message: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});