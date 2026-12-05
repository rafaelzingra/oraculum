FROM eclipse-temurin:21-jdk

WORKDIR /workspace

COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw dependency:go-offline

COPY src src

EXPOSE 8080

CMD ["./mvnw", "spring-boot:run"]
