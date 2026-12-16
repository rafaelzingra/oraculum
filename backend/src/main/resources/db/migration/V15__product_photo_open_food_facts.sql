-- Feature 041: troca do Pixabay pelo Open Food Facts (fotos reais dos produtos, pedido do Rafael em 2026-12-16).
-- As buscas antigas saem do cache e todas as fotos do Pixabay, inclusive as escolhidas pela pessoa (o crédito da tela
-- passa a ser do Open Food Facts), e os "sem foto" voltam para pendente. A remoção pela pessoa (REMOVED) continua.
-- Reaplicar (como os testes fazem) só repete a mesma volta para pendente.
DELETE FROM photo_search_cache;
UPDATE product_photo SET status = 'PENDING', photo_url = NULL, photographer = NULL, photographer_url = NULL,
    source_url = NULL, image = NULL, image_type = NULL, chosen_by_user = FALSE, claimed_until = NULL
WHERE status IN ('FOUND', 'NOT_FOUND');
