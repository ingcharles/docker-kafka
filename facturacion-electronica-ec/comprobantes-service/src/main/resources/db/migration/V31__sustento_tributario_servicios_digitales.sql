-- Sustento tributario 15 del ATS (tabla 5): pagos por servicios digitales. Se agrega aparte porque V30 ya está aplicada.
insert into sustento_tributario (codigo, descripcion) values
    ('15', 'Pagos efectuados por consumos propios y de terceros de servicios digitales')
on conflict (codigo) do nothing;
