-- Feature 041: higiene, pet e limpeza passam a buscar foto nos projetos irmãos do Open Food Facts (Open Beauty Facts,
-- Open Pet Food Facts e Open Products Facts). Os "sem foto" dessas categorias voltam para pendente e as buscas em
-- cache saem. Escolhas e remoções feitas pela pessoa continuam valendo. Reaplicar só repete a mesma volta.
DELETE FROM photo_search_cache;
UPDATE product_photo pp SET status = 'PENDING', claimed_until = NULL
FROM product p
WHERE p.id = pp.product_id AND p.family_id = pp.family_id AND pp.status = 'NOT_FOUND'
  AND p.category IN ('personal_care', 'pet', 'cleaning');
