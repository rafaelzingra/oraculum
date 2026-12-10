package com.oraculum.backend.pantry;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

import com.oraculum.backend.family.Family;
import com.oraculum.backend.family.FamilyOperationException;
import com.oraculum.backend.family.FamilyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PantryService {
    public record CreateRequest(UUID productId, String quantity) {}

    private static final Pattern QUANTITY = Pattern.compile("[0-9]+(\\.[0-9]{1,3})?");
    private static final BigDecimal MAX_QUANTITY = new BigDecimal("999999.999");
    private final FamilyRepository families;
    private final PantryRepository pantry;

    public PantryService(FamilyRepository families, PantryRepository pantry) {
        this.families = families;
        this.pantry = pantry;
    }

    static BigDecimal quantity(String value) {
        if (value == null || !QUANTITY.matcher(value).matches()) {
            throw invalid();
        }
        BigDecimal quantity = new BigDecimal(value);
        if (quantity.signum() <= 0 || quantity.compareTo(MAX_QUANTITY) > 0) {
            throw invalid();
        }
        return quantity.setScale(3);
    }

    @Transactional
    public PantryDtos.CreatedEntryResponse create(UUID userId, CreateRequest request) {
        UUID familyId = requireFamily(userId).id();
        if (request == null || request.productId() == null) {
            throw invalid();
        }
        BigDecimal amount = quantity(request.quantity());
        PantryRepository.Product product = pantry.findProduct(familyId, request.productId())
                .orElseThrow(() -> new FamilyOperationException("Referência indisponível.", false));
        PantryRepository.Entry entry = pantry.createEntry(UUID.randomUUID(), familyId, product.id(), amount);
        return new PantryDtos.CreatedEntryResponse(entry.id().toString(),
                new PantryDtos.ProductResponse(product.id().toString(), product.name(), product.category(), product.unit()),
                entry.quantity().toPlainString(), entry.recordedAt().toString());
    }

    public List<PantryDtos.ProductPantryResponse> list(UUID userId) {
        UUID familyId = requireFamily(userId).id();
        Map<UUID, ProductEntries> products = new LinkedHashMap<>();
        for (PantryRepository.EntryRow row : pantry.findEntriesByFamilyId(familyId)) {
            ProductEntries product = products.computeIfAbsent(row.productId(), ignored ->
                    new ProductEntries(row.productId(), row.name(), row.category(), row.unit()));
            product.add(row);
        }
        return products.values().stream().map(ProductEntries::response).toList();
    }

    private Family requireFamily(UUID userId) {
        return families.findByUserId(userId)
                .orElseThrow(() -> new FamilyOperationException("Família não encontrada.", true));
    }

    private static FamilyOperationException invalid() {
        return new FamilyOperationException("Dados de despensa inválidos.", false);
    }

    private static class ProductEntries {
        private final UUID id;
        private final String name;
        private final String category;
        private final String unit;
        private BigDecimal total = BigDecimal.ZERO;
        private final List<PantryDtos.EntryResponse> entries = new ArrayList<>();

        ProductEntries(UUID id, String name, String category, String unit) {
            this.id = id;
            this.name = name;
            this.category = category;
            this.unit = unit;
        }

        void add(PantryRepository.EntryRow row) {
            total = total.add(row.quantity());
            entries.add(new PantryDtos.EntryResponse(row.id().toString(), row.quantity().toPlainString(),
                    row.recordedAt().toString()));
        }

        PantryDtos.ProductPantryResponse response() {
            return new PantryDtos.ProductPantryResponse(id.toString(), name, category, unit,
                    total.setScale(3).toPlainString(), List.copyOf(entries));
        }
    }
}
