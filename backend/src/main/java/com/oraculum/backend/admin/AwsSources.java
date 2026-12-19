package com.oraculum.backend.admin;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.oraculum.backend.admin.AdminSources.BudgetInfo;
import com.oraculum.backend.admin.AdminSources.BudgetSource;
import com.oraculum.backend.admin.AdminSources.DeployInfo;
import com.oraculum.backend.admin.AdminSources.DeploySource;
import com.oraculum.backend.admin.AdminSources.MetricsSource;
import com.oraculum.backend.admin.AdminSources.MonthUsage;
import com.oraculum.backend.admin.AdminSources.RequestTotals;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.budgets.model.DescribeBudgetRequest;
import software.amazon.awssdk.services.budgets.model.Budget;
import software.amazon.awssdk.services.cloudwatch.model.Dimension;
import software.amazon.awssdk.services.cloudwatch.model.GetMetricDataRequest;
import software.amazon.awssdk.services.cloudwatch.model.Metric;
import software.amazon.awssdk.services.cloudwatch.model.MetricDataQuery;
import software.amazon.awssdk.services.cloudwatch.model.MetricDataResult;
import software.amazon.awssdk.services.cloudwatch.model.MetricStat;
import software.amazon.awssdk.services.lambda.model.GetAliasRequest;
import software.amazon.awssdk.services.lambda.model.GetFunctionRequest;

/** Feature 052: fontes reais (CloudWatch, Lambda e Budgets), só leitura. */
@Component
public class AwsSources implements MetricsSource, DeploySource, BudgetSource {
    private static final DateTimeFormatter LAST_MODIFIED = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSSZ");

    private final AwsClients clients;
    private final String budgetName;
    private final String accountId;

    public AwsSources(AwsClients clients,
                      @Value("${admin.budget-name:oraculum-mensal}") String budgetName,
                      @Value("${admin.account-id:}") String accountId) {
        this.clients = clients;
        this.budgetName = budgetName;
        this.accountId = accountId;
    }

    @Override
    public RequestTotals requestTotals() {
        String function = clients.functionName();
        Instant now = Instant.now();
        List<MetricDataQuery> queries = List.of(
                query("req24", "UrlRequestCount", function, 3600),
                query("err24", "Url5xxCount", function, 3600),
                query("req30", "UrlRequestCount", function, 86400),
                query("err30", "Url5xxCount", function, 86400));
        // Duas buscas, pois cada uma tem uma janela própria (24 h e 30 dias).
        Map<String, Double> day = fetch(queries.subList(0, 2), now.minusSeconds(24 * 3600L), now);
        Map<String, Double> month = fetch(queries.subList(2, 4), now.minusSeconds(30 * 86400L), now);
        return new RequestTotals(day.get("req24"), day.get("err24"), month.get("req30"), month.get("err30"));
    }

    @Override
    public MonthUsage monthUsage() {
        String function = clients.functionName();
        Instant now = Instant.now();
        Instant start = now.atOffset(ZoneOffset.UTC).withDayOfMonth(1).toLocalDate().atStartOfDay()
                .toInstant(ZoneOffset.UTC);
        Map<String, Double> sums = fetch(List.of(
                query("inv", "Invocations", function, 86400),
                query("err", "Errors", function, 86400),
                query("dur", "Duration", function, 86400)), start, now);
        return new MonthUsage(sums.get("inv"), sums.get("err"), sums.get("dur"));
    }

    @Override
    public DeployInfo current() {
        String function = clients.functionName();
        String version = clients.lambda().getAlias(
                GetAliasRequest.builder().functionName(function).name("live").build()).functionVersion();
        String lastModified = clients.lambda().getFunction(
                GetFunctionRequest.builder().functionName(function).qualifier(version).build())
                .configuration().lastModified();
        return new DeployInfo(version, OffsetDateTime.parse(lastModified, LAST_MODIFIED).toInstant());
    }

    @Override
    public BudgetInfo budget() {
        if (accountId == null || accountId.isBlank()) {
            throw new IllegalStateException("sem conta");
        }
        Budget budget = clients.budgets().describeBudget(
                DescribeBudgetRequest.builder().accountId(accountId).budgetName(budgetName).build()).budget();
        return new BudgetInfo(budget.calculatedSpend().actualSpend().amount().doubleValue(),
                budget.budgetLimit().amount().doubleValue());
    }

    private MetricDataQuery query(String id, String metric, String function, int periodSeconds) {
        return MetricDataQuery.builder().id(id).returnData(true).metricStat(MetricStat.builder()
                .metric(Metric.builder().namespace("AWS/Lambda").metricName(metric)
                        .dimensions(Dimension.builder().name("FunctionName").value(function).build()).build())
                .period(periodSeconds).stat("Sum").build()).build();
    }

    /** Soma os valores de cada consulta; consulta sem pontos soma zero. */
    private Map<String, Double> fetch(List<MetricDataQuery> queries, Instant start, Instant end) {
        Map<String, Double> sums = new java.util.HashMap<>();
        queries.forEach(q -> sums.put(q.id(), 0.0));
        List<MetricDataResult> results = new ArrayList<>();
        clients.cloudWatch().getMetricDataPaginator(GetMetricDataRequest.builder()
                .metricDataQueries(queries).startTime(start).endTime(end).build())
                .forEach(page -> results.addAll(page.metricDataResults()));
        for (MetricDataResult result : results) {
            sums.merge(result.id(), result.values().stream().mapToDouble(Double::doubleValue).sum(), Double::sum);
        }
        return sums;
    }
}
