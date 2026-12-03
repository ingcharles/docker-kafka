# Job que crea los tópicos de facturación. Usa el contexto ../kafka/topic-init (el script create-topics.sh es el mismo
# que el de otros proyectos) pero su propio Dockerfile, para poder subir la base sin afectar a los demás.
#
# Reutiliza la imagen del broker solo por sus herramientas CLI (kafka-topics.sh, kafka-broker-api-versions.sh).
# Versión 4.4.x: las 3.9.x traen netty 4.1.125 (CVE-2026-75595, crítica) dentro de sus librerías y no tienen arreglo.
# El cliente 4.x habla con brokers 3.9 (compatibilidad hacia atrás de los clientes de administración).
FROM apache/kafka:4.4.0

# Compresores que Kafka 4.4.0 trae con CVE ya corregidos en versiones posteriores: se reemplazan por la versión indicada
# (mismo paquete net.jpountz / org.xerial.snappy, compatibles). `--checksum` hace fallar el build si el jar descargado
# de Maven Central no coincide; al subir de versión hay que cambiar la URL y el SHA-256.
ARG SNAPPY_VERSION=1.1.10.12
ARG LZ4_VERSION=1.15.0

USER root
# La imagen oficial se publica con paquetes de Alpine de ese día: `apk upgrade` trae los arreglos ya publicados
# (openssl, gnutls, brotli...). Sin esto el escaneo de Harbor marca críticas que ya tienen versión corregida.
RUN apk upgrade --no-cache \
 && rm -f /opt/kafka/libs/snappy-java-*.jar /opt/kafka/libs/lz4-java-*.jar
ADD --chmod=644 --checksum=sha256:1c03ce77b3f2e926c25a952612e372404d80bc88c6c8052bede964804fabd732 \
    https://repo1.maven.org/maven2/org/xerial/snappy/snappy-java/${SNAPPY_VERSION}/snappy-java-${SNAPPY_VERSION}.jar \
    /opt/kafka/libs/snappy-java-${SNAPPY_VERSION}.jar
ADD --chmod=644 --checksum=sha256:4f0a8d784f069573b983cb96309d1edf1ecb23e48ff2b39a684c37621407ab19 \
    https://repo1.maven.org/maven2/at/yawk/lz4/lz4-java/${LZ4_VERSION}/lz4-java-${LZ4_VERSION}.jar \
    /opt/kafka/libs/lz4-java-${LZ4_VERSION}.jar
COPY create-topics.sh /usr/local/bin/create-topics.sh
RUN chmod +x /usr/local/bin/create-topics.sh
USER appuser

ENTRYPOINT ["/usr/local/bin/create-topics.sh"]
