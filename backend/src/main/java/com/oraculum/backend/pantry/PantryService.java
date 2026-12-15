package com.oraculum.backend.pantry;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PantryService {
    public static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    private final FamilyRepository families;
    private final PantryRepository pantry;
    private final Clock clock;

    @Autowired
    public PantryService(FamilyRepository families, PantryRepository pantry) {
        this(families, pantry, Clock.system(ZONE));
    }

    PantryService(FamilyRepository families, PantryRepository pantry, Clock clock) {
        this.families = families;
        this.pantry = pantry;
        this.clock = clock;
    }

    public List<PantryDtos.ItemResponse> list(UUID userId) {
        UUID familyId = requireFamily(userId).id();
        return items(pantry.findRows(familyId));
    }

    /** Cria ou substitui o ajuste com a data de hoje e devolve o item atualizado. */
    @Transactional
    public PantryDtos.ItemResponse adjust(UUID userId, UUID productId, String action) {
        UUID familyId = requireFamily(userId).id();
        if (!PantryEstimator.RAN_OUT.equals(action) && !PantryEstimator.STILL_HAVE.equals(action)) {
            throw new FamilyOperationException("Dados de despensa inválidos.", false);
        }
        if (items(pantry.findRows(familyId, productId)).isEmpty()) {
            throw new PantryNotFoundException();
        }
        pantry.saveAdjustment(familyId, productId, action, LocalDate.now(clock));
        return items(pantry.findRows(familyId, productId)).get(0);
    }

    /** Esconde o produto da despensa (idempotente); aceita produto já escondido, mas exige ao menos uma compra. */
    @Transactional
    public void remove(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId).id();
        requirePurchased(familyId, productId);
        pantry.saveRemoval(familyId, productId);
    }

    /** Desfaz a remoção do produto (idempotente). */
    @Transactional
    public void undoRemoval(UUID userId, UUID productId) {
        UUID familyId = requireFamily(userId).id();
        requirePurchased(familyId, productId);
        pantry.deleteRemoval(familyId, productId);
    }

    private void requirePurchased(UUID familyId, UUID productId) {
        if (pantry.findRows(familyId, productId).isEmpty()) {
            throw new PantryNotFoundException();
        }
    }

    private List<PantryDtos.ItemResponse> items(List<PantryRepository.Row> rows) {
        LocalDate today = LocalDate.now(clock);
        List<PantryDtos.ItemResponse> result = new ArrayList<>();
        for (PantryGroups.Group<PantryRepository.Row> group : PantryGroups.group(rows, row -> row)) {
            if (group.hidden(today)) {
                continue;
            }
            PantryRepository.Row first = group.row();
            PantryEstimator.Estimate estimate = group.estimate(today);
            result.add(new PantryDtos.ItemResponse(first.productId().toString(), first.name(), first.category(),
                    first.unit(), estimate.status(), estimate.adjusted(), group.lastPurchase().toString(), first.photo().photoUrl(),
                    first.photo().photoPending()));
        }
        return result;
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true));
    }

    /** Produto de outra família, inexistente ou sem compra. */
    public static class PantryNotFoundException extends RuntimeException {
        public PantryNotFoundException() {
            super("Produto não encontrado.");
        }
    }
}
