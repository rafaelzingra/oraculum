-- Feature 041: busca com cara de catálogo (produto isolado em fundo branco, categoria "food" do Pixabay para comida).
-- As buscas antigas saem do cache e as fotos escolhidas automaticamente, ou "sem foto", voltam a ser buscadas.
-- A foto escolhida pela pessoa (chosen_by_user) e a remoção (REMOVED) continuam valendo.
-- Reaplicar (como os testes fazem) só repete a mesma volta para pendente, sem perder escolha da pessoa.
DELETE FROM photo_search_cache;
UPDATE product_photo SET status = 'PENDING', photo_url = NULL, photographer = NULL, photographer_url = NULL,
    source_url = NULL, image = NULL, image_type = NULL, claimed_until = NULL
WHERE (status = 'FOUND' AND chosen_by_user = FALSE) OR status = 'NOT_FOUND';
