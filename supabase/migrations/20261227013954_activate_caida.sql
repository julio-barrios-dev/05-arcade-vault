-- CAÍDA pasa a guardar puntajes. Bajar una pieza suma de a 1, y ninguna partida legítima llega al máximo.
update public.games
set playable = true, max_score = 10000000, score_step = 1
where id = 'caida';
