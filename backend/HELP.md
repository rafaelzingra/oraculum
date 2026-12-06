# Getting Started

### Separate test suites

Use Java 21 and run `./mvnw -Punit-tests test` for unit tests or
`./mvnw -Pintegration-tests test` for integration tests, including the
application context. Integration tests require an isolated PostgreSQL database
configured through `DB_URL`, `DB_USERNAME` and `DB_PASSWORD`.

Tag each new JUnit test with exactly one of `unit` or `integration`. Both
profiles also run the `ci-classification` check, which discovers tests across
the test classpath and fails for missing or conflicting tags or an empty
category. Without either profile, `./mvnw test` runs both categories.

Run `./mvnw checkstyle:check` and `./mvnw spotless:check` to verify Java
sources and tests. These commands do not change files.
Run `./mvnw -DskipTests package` for a backend build. Full CI runs the two test
profiles against isolated services and reports failures in the job logs.
PRs containing only recognized documentation use a reduced diff check; code,
configuration, dependency and mixed changes run the full PR gates.
CI publishes sanitized test-count summaries rather than raw test output.
Dependabot is managed separately in repository settings; an administrator
must confirm its configuration.

### Reference Documentation
For further reference, please consider the following sections:

* [Official Apache Maven documentation](https://maven.apache.org/guides/index.html)
* [Spring Boot Maven Plugin Reference Guide](https://docs.spring.io/spring-boot/4.0.10.RELEASE/maven-plugin)
* [Create an OCI image](https://docs.spring.io/spring-boot/4.0.10.RELEASE/maven-plugin/build-image.html)
* [Spring Web](https://docs.spring.io/spring-boot/4.0.10.RELEASE/reference/web/servlet.html)
* [Spring Boot Actuator](https://docs.spring.io/spring-boot/4.0.10.RELEASE/reference/actuator/index.html)
* [JDBC API](https://docs.spring.io/spring-boot/4.0.10.RELEASE/reference/data/sql.html)
* [Spring Boot DevTools](https://docs.spring.io/spring-boot/4.0.10.RELEASE/reference/using/devtools.html)

### Guides
The following guides illustrate how to use some features concretely:

* [Building a RESTful Web Service](https://spring.io/guides/gs/rest-service/)
* [Serving Web Content with Spring MVC](https://spring.io/guides/gs/serving-web-content/)
* [Building REST services with Spring](https://spring.io/guides/tutorials/rest/)
* [Building a RESTful Web Service with Spring Boot Actuator](https://spring.io/guides/gs/actuator-service/)
* [Accessing Relational Data using JDBC with Spring](https://spring.io/guides/gs/relational-data-access/)
* [Managing Transactions](https://spring.io/guides/gs/managing-transactions/)

### Maven Parent overrides

Due to Maven's design, elements are inherited from the parent POM to the project POM.
While most of the inheritance is fine, it also inherits unwanted elements like `<license>` and `<developers>` from the parent.
To prevent this, the project POM contains empty overrides for these elements.
If you manually switch to a different parent and actually want the inheritance, you need to remove those overrides.
