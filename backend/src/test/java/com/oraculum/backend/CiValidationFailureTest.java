package com.oraculum.backend;

import static org.junit.jupiter.api.Assertions.fail;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

@Tag("unit")
class CiValidationFailureTest {
    @Test
    void controlledFailure() {
        fail("Controlled CI validation failure");
    }
}
