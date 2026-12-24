package com.oraculum.backend.admin;

import java.time.Instant;

/** Feature 052: fontes de dados do painel. São interfaces para os testes as trocarem por falsas. */
public final class AdminSources {
    private AdminSources() {
    }

    /** Requisições da URL da função e respostas 5xx, nas duas janelas. */
    public record RequestTotals(double requests24h, double errors24h, double requests30d, double errors30d) {
    }

    /** Uso da função no mês até agora; {@code durationSumMs} é a soma de Duration. */
    public record MonthUsage(double invocations, double errors, double durationSumMs) {
    }

    public record DeployInfo(String version, Instant deployedAt) {
    }

    public record BudgetInfo(double spentUsd, double limitUsd) {
    }

    public interface MetricsSource {
        RequestTotals requestTotals();

        MonthUsage monthUsage();
    }

    public interface DeploySource {
        DeployInfo current();
    }

    public interface BudgetSource {
        BudgetInfo budget();
    }
}
