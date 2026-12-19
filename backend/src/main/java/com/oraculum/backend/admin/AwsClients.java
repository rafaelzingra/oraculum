package com.oraculum.backend.admin;

import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.budgets.BudgetsClient;
import software.amazon.awssdk.services.cloudwatch.CloudWatchClient;
import software.amazon.awssdk.services.lambda.LambdaClient;
import org.springframework.stereotype.Component;

/**
 * Feature 052: clientes da AWS criados na primeira chamada de admin, para não custar nada ao cold start de quem
 * não abre o painel. Região e função vêm do ambiente da Lambda; fora dela, as fontes falham rápido.
 */
@Component
public class AwsClients {
    private volatile CloudWatchClient cloudWatch;
    private volatile LambdaClient lambda;
    private volatile BudgetsClient budgets;

    public String functionName() {
        String name = System.getenv("AWS_LAMBDA_FUNCTION_NAME");
        if (name == null || name.isBlank()) {
            throw new IllegalStateException("fora da Lambda");
        }
        return name;
    }

    public String region() {
        String region = System.getenv("AWS_REGION");
        return region == null || region.isBlank() ? null : region;
    }

    public synchronized CloudWatchClient cloudWatch() {
        if (cloudWatch == null) {
            cloudWatch = CloudWatchClient.builder().region(Region.of(requireRegion()))
                    .httpClientBuilder(UrlConnectionHttpClient.builder()).build();
        }
        return cloudWatch;
    }

    public synchronized LambdaClient lambda() {
        if (lambda == null) {
            lambda = LambdaClient.builder().region(Region.of(requireRegion()))
                    .httpClientBuilder(UrlConnectionHttpClient.builder()).build();
        }
        return lambda;
    }

    public synchronized BudgetsClient budgets() {
        if (budgets == null) {
            budgets = BudgetsClient.builder().region(Region.US_EAST_1)
                    .httpClientBuilder(UrlConnectionHttpClient.builder()).build();
        }
        return budgets;
    }

    private String requireRegion() {
        String region = region();
        if (region == null) {
            throw new IllegalStateException("sem região");
        }
        return region;
    }
}
