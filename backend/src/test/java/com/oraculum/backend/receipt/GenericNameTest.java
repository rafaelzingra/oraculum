package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Optional;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class GenericNameTest {
    private static void group(String expected, String... descriptions) {
        for (String description : descriptions) {
            assertEquals(Optional.of(expected), GenericName.group(description), description);
        }
    }

    @Test
    void chickenCuts() {
        group("Frango", "PEITO FRANGO KG", "ASA DE FRANGO", "COXA FRANGO", "ASINHA CONG", "SOBRECOXA KG",
                "SASSAMI SEARA", "MOELA DE FRANGO", "PEITO GALINHA");
    }

    @Test
    void breastAndWingAloneAreNotChicken() {
        assertEquals(Optional.empty(), GenericName.group("PEITO PERU 200G"));
        assertEquals(Optional.empty(), GenericName.group("COXA SOLTA"));
        assertEquals(Optional.empty(), GenericName.group("ASA"));
        assertEquals(Optional.empty(), GenericName.group("MOELA"));
    }

    @Test
    void otherGroupsAndOrder() {
        group("Carne de porco", "LOMBO SUINO", "PERNIL", "BISTECA KG", "COSTELINHA", "PANCETA", "CARNE SUINA");
        group("Peixe", "FILE TILAPIA", "SALMAO KG", "MERLUZA", "PESCADA", "CORVINA", "BACALHAU", "TAINHA", "PEIXE");
        group("Carne", "CARNE MOIDA", "PATINHO", "ACEM", "ALCATRA", "PICANHA", "FRALDINHA", "COXAO", "LAGARTO",
                "MAMINHA", "CONTRAFILE", "MUSCULO", "PALETA", "COSTELA", "CUPIM", "BIFE", "CARNE BOVINA");
        group("Frango", "CARNE FRANGO");
        group("Carne de porco", "PEIXE PORCO");
        group("Peixe", "CARNE PEIXE");
    }

    @Test
    void wholeWordsOnly() {
        assertEquals(Optional.empty(), GenericName.group("ACEMAR"));
        assertEquals(Optional.empty(), GenericName.group("PEIXEIRA"));
        assertEquals(Optional.empty(), GenericName.group("CARNEIRO"));
    }

    @Test
    void exclusionsTable() {
        String[] excluded = {"CALDO", "TEMPERO", "SABOR", "RACAO", "PETISCO", "SOPA", "MOLHO", "EXTRATO", "PATE",
                "EMPANADO", "ALMONDEGA", "HAMBURGUER", "NUGGETS", "NUGGET", "SALSICHA", "LINGUICA", "LATA", "CONSERVA",
                "SARDINHA", "ATUM", "BACON", "PIZZA", "LASANHA", "PASTEL", "TORTA", "EMPADA", "COXINHA", "SALGADO"};
        for (String word : excluded) {
            String description = "FRANGO " + word + " 300G";
            assertTrue(GenericName.isExcluded(description), word);
            assertEquals(Optional.empty(), GenericName.group(description), word);
        }
        assertFalse(GenericName.isExcluded("PEITO FRANGO"));
        assertFalse(GenericName.isExcluded("TEMPEROS"));
    }

    @Test
    void stripPackaging() {
        assertEquals("Refrigerante", GenericName.stripPackaging("PACK REFRIGERANTE 12X350ML"));
        assertEquals("Refrigerante", GenericName.stripPackaging("Pack de refrigerante"));
        assertEquals("Acucar refinado 1KG", GenericName.stripPackaging("ACUCAR REFINADO 1KG"));
        assertEquals("Agua 1L", GenericName.stripPackaging("AGUA 1L C/6"));
        assertEquals("Ovos", GenericName.stripPackaging("CAIXA 12UN OVOS"));
        assertEquals("", GenericName.stripPackaging("FARDO"));
        assertEquals("Arroz tipo 1", GenericName.stripPackaging("ARROZ TIPO 1"));
        assertEquals("Cerveja", GenericName.stripPackaging("CERVEJA 6X"));
    }

    @Test
    void nameForUsesGroupThenCleanedDescription() {
        assertEquals("Frango", GenericName.nameFor("PEITO FRANGO KG"));
        assertEquals("Refrigerante", GenericName.nameFor("PACK REFRIGERANTE 12X350ML"));
        assertEquals("", GenericName.nameFor("FARDO"));
        assertEquals("", GenericName.nameFor("PACK A"));
    }

    @Test
    void nameForCutsAtLastWholeWordWithin50() {
        String name = GenericName.nameFor("PALMITO PUPUNHA RODELAS EM CONSERVA ESPECIAL SUPERIOR EXTRA GRANDE OURO");
        assertTrue(name.length() <= 50 && name.length() >= 2);
        assertFalse(name.endsWith(" "));
        assertTrue("PALMITO PUPUNHA RODELAS EM CONSERVA ESPECIAL SUPERIOR EXTRA GRANDE OURO".toLowerCase()
                .startsWith(name.toLowerCase()));
    }

    @Test
    void isGenericRecognizesTheFourGroups() {
        assertTrue(GenericName.isGeneric("Frango"));
        assertTrue(GenericName.isGeneric(" carne  de PORCO "));
        assertTrue(GenericName.isGeneric("Peixe"));
        assertTrue(GenericName.isGeneric("Carne"));
        assertFalse(GenericName.isGeneric("Carne moída"));
    }
}
