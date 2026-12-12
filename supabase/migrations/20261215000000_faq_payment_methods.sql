-- The payment methods FAQ promised Plin and the Mercado Pago wallet, which the
-- checkout does not support. Only touches the original text, not an edited one.
update public.faqs
set answer = 'Aceptamos tarjetas de crédito y débito (Visa, Mastercard y American Express) y Yape. Con Yape puedes pagar pedidos de hasta S/ 2,000. Los pagos se procesan con Mercado Pago: nunca vemos ni guardamos los datos de tu tarjeta.'
where answer = 'Aceptamos tarjetas de crédito y débito (Visa, Mastercard y American Express), Yape, Plin y Mercado Pago. Todos los pagos se procesan en pasarelas seguras: nunca guardamos los datos de tu tarjeta.';
