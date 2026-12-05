-- 014 · El reporte (ver 013) pasa de una vez por día a cuatro: 10, 14, 18 y 22 h de Argentina.
-- Argentina es UTC-3 todo el año: 10 h = 13 UTC, 14 h = 17, 18 h = 21, 22 h = 01 (del día siguiente en UTC).
-- Reemplaza el horario anterior (mismo nombre de tarea).
select cron.schedule('reporte-diario-otramano', '0 1,13,17,21 * * *', 'select public.enviar_reporte_diario()');
