-- Sample contact messages and complaints for the demo admin panel.
-- reset_demo() wipes both tables every day, so the daily job seeds them again
-- right after the reset. Dates are relative to now() so complaint deadlines
-- always show every state: overdue, due soon, in review and answered.

create or replace function public.seed_demo_inbox()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.contact_messages (name, email, phone, subject, message, status, created_at) values
    ('Lucía Quispe', 'lucia.quispe@ejemplo.pe', '987654321', 'ventas',
     E'Hola, ¿la laptop Andes Pro 14 tiene stock para recoger en Lima? También quisiera saber si aceptan pago en cuotas sin intereses.',
     'nuevo', now() - interval '3 hours'),
    ('Carlos Mendoza', 'carlos.mendoza@ejemplo.pe', null, 'pedido',
     E'Buenas tardes. Hice el pedido 1042 hace cuatro días y todavía figura como enviado.\n¿Me pueden indicar el número de seguimiento del courier?',
     'nuevo', now() - interval '20 hours'),
    ('Rosa Huamán', 'rosa.huaman@ejemplo.pe', '912345678', 'garantia',
     E'Mis audífonos Wayra ANC dejaron de cargar a los dos meses de uso. ¿Cómo hago efectiva la garantía? Tengo la boleta.',
     'leido', now() - interval '2 days'),
    ('Jorge Salazar', 'jorge.salazar@ejemplo.pe', null, 'otro',
     E'¿Tienen tienda física o solo venden en línea? Me gustaría ver los celulares antes de comprar.',
     'respondido', now() - interval '5 days'),
    ('Ana Torres', 'ana.torres@ejemplo.pe', '998877665', 'ventas',
     E'Somos una empresa en Arequipa y queremos cotizar 10 unidades de la Kallpa X5 con factura. ¿Manejan precios por volumen?',
     'leido', now() - interval '8 days'),
    ('Miguel Rojas', 'miguel.rojas@ejemplo.pe', null, 'pedido',
     E'Quiero cambiar la dirección de entrega de mi pedido antes de que lo despachen. ¿Es posible?',
     'respondido', now() - interval '12 days');

  insert into public.complaints (
    consumer_name, document_type, document_number, address, phone, email,
    item_type, item_description, order_reference, claimed_amount_cents,
    claim_type, detail, consumer_request,
    status, provider_response, responded_at, created_at
  ) values
    -- Answered on time
    ('Patricia Flores', 'DNI', '45781236', 'Av. Arequipa 1520, Lince, Lima', '987123456', 'patricia.flores@ejemplo.pe',
     'producto', 'Celular Kallpa Lite 128 GB', '1015', 89900,
     'reclamo', E'El celular llegó con la pantalla rayada y la caja abierta.',
     E'Solicito el cambio por un equipo nuevo.',
     'respondido',
     E'Estimada Patricia: revisamos las fotos que nos envió y confirmamos el daño en el transporte. Coordinamos el recojo del equipo y el envío de uno nuevo sin costo, que llegará en un máximo de 3 días hábiles.',
     now() - interval '24 days', now() - interval '30 days'),
    -- Overdue: received long ago and never answered
    ('Luis Paredes', 'DNI', '70125489', 'Jr. Junín 345, Cercado, Arequipa', null, 'luis.paredes@ejemplo.pe',
     'producto', 'Laptop Andes Gamer 16', '1008', 459900,
     'reclamo', E'La laptop se apaga sola cuando ejecuto juegos. Pasó desde el primer día de uso.',
     E'Quiero la devolución del dinero.',
     'recibido', null, null, now() - interval '26 days'),
    -- Due in about two days
    ('Gabriela Ríos', 'CE', '001245789', 'Calle Los Pinos 210, Surco, Lima', '956789123', 'gabriela.rios@ejemplo.pe',
     'servicio', 'Servicio de envío express', '1031', 1500,
     'queja', E'Pagué envío express y el pedido llegó tres días después de lo prometido. Nadie respondió mis llamadas.',
     E'Pido la devolución del costo del envío express.',
     'en_revision', null, null, now() - interval '19 days'),
    -- In review, plenty of time left
    ('Ricardo Vega', 'DNI', '41236587', 'Av. Mariscal Castilla 880, El Tambo, Huancayo', '934567812', 'ricardo.vega@ejemplo.pe',
     'producto', 'Audífonos Wayra Go', '1046', 19900,
     'reclamo', E'El audífono izquierdo no suena desde que lo recibí.',
     E'Cambio del producto o reparación en garantía.',
     'en_revision', null, null, now() - interval '6 days'),
    -- Just received
    ('Sofía Castillo', 'DNI', '76543218', 'Psje. Las Flores 120, Trujillo, La Libertad', null, 'sofia.castillo@ejemplo.pe',
     'servicio', 'Atención al cliente por WhatsApp', null, null,
     'queja', E'El asesor me respondió de mala manera cuando pregunté por el estado de mi pedido.',
     E'Que se revise la atención y se mejore el trato a los clientes.',
     'recibido', null, null, now() - interval '1 day');
end;
$$;

revoke execute on function public.seed_demo_inbox() from public, anon, authenticated;
grant execute on function public.seed_demo_inbox() to service_role;

-- Daily job: reset the demo and seed the inbox again
select cron.unschedule('reset-demo') where exists (select 1 from cron.job where jobname = 'reset-demo');
select cron.schedule('reset-demo', '0 8 * * *', 'select public.reset_demo(); select public.seed_demo_inbox();');

-- Seed now if the inbox is empty (keeps real submissions untouched)
do $$
begin
  if not exists (select 1 from public.contact_messages) and not exists (select 1 from public.complaints) then
    perform public.seed_demo_inbox();
  end if;
end;
$$;
