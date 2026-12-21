# syntax=docker/dockerfile:1

# ---------- 构建阶段：Maven 编译并打包 ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /workspace

COPY pom.xml .
RUN mvn -B -DskipTests dependency:go-offline

COPY src ./src
RUN mvn -B -DskipTests package

# ---------- 运行阶段：只带 JRE + 可执行 jar ----------
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# curl 用于容器健康检查（访问 /actuator/health）
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /workspace/target/backend-0.0.1-SNAPSHOT.jar /app/app.jar

ENV SERVER_PORT=8082
ENV JAVA_OPTS=""

EXPOSE 8082

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=5 \
    CMD curl -fsS "http://127.0.0.1:${SERVER_PORT}/actuator/health" || exit 1

# 用 sh 执行是为了让 JAVA_OPTS 能生效（exec 形式不会展开变量）
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
