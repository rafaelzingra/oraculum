package com.oraculum.backend;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.platform.engine.discovery.DiscoverySelectors.selectClasspathRoots;

import java.nio.file.Path;
import java.util.Set;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.platform.engine.discovery.ClassNameFilter;
import org.junit.platform.engine.support.descriptor.MethodSource;
import org.junit.platform.launcher.Launcher;
import org.junit.platform.launcher.TestIdentifier;
import org.junit.platform.launcher.TestPlan;
import org.junit.platform.launcher.core.LauncherDiscoveryRequestBuilder;
import org.junit.platform.launcher.core.LauncherFactory;

@Tag("ci-classification")
class CiTestClassificationTest {

    @Test
    void allTestsHaveExactlyOneCategoryAndNeitherCategoryIsEmpty() {
        Launcher launcher = LauncherFactory.create();
        TestPlan plan = launcher.discover(LauncherDiscoveryRequestBuilder.request()
                .selectors(selectClasspathRoots(Set.of(Path.of("target", "test-classes").toAbsolutePath())))
                .filters(ClassNameFilter.includeClassNamePatterns(".*"))
                .build());
        int units = 0;
        int integrations = 0;
        for (TestIdentifier root : plan.getRoots()) {
            for (TestIdentifier test : plan.getDescendants(root)) {
                var source = test.getSource().orElse(null);
                if ((!test.isTest() && !(source instanceof MethodSource))
                        || (source instanceof MethodSource method
                        && method.getClassName().equals(CiTestClassificationTest.class.getName()))) {
                    continue;
                }
                boolean unit = test.getTags().stream().anyMatch(tag -> tag.getName().equals("unit"));
                boolean integration = test.getTags().stream().anyMatch(tag -> tag.getName().equals("integration"));
                assertTrue(unit ^ integration, "Test must have exactly one category: " + test.getUniqueId());
                if (unit) units++;
                if (integration) integrations++;
            }
        }
        assertFalse(units == 0, "No unit tests discovered");
        assertFalse(integrations == 0, "No integration tests discovered");
    }
}
