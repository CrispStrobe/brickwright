# ACK compile endpoint: builds the pinned msdos86 + cpm platforms, then serves it.
#
# Two stages: the builder compiles ACK (heavy, ~1 GB of intermediate tree); the
# runtime carries only the staging tree + node server. The result is a small
# image that answers POST /compile with an explicitly identified DOS/CP-M .COM.
#
#   docker build -t pascal-ack-compiler .
#   docker run -p 8080:8080 pascal-ack-compiler
#   curl -s localhost:8080/health

# ---- build ACK ----
FROM debian:bookworm-slim AS ack
# ACK's "ab" build system (build/ab.mk) requires ninja, cmp and python3, and its
# build recipe explicitly selects lua5.3. The sole compiler pin lives in
# build-ack.sh; Docker and the local/CP-M CI build use the same recipe.
RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential flex bison ninja-build lua5.3 lua-posix python3 git ca-certificates pkg-config libconfig-dev \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /build
COPY build-ack.sh /build/build-ack.sh
RUN ACK_WORK=/build bash /build/build-ack.sh

# ---- runtime ----
FROM node:20-bookworm-slim
# The native ACK optimizer links against libconfig.
RUN apt-get update && apt-get install -y --no-install-recommends libconfig9 \
    && rm -rf /var/lib/apt/lists/*
# ACK's back ends are invoked by the driver; keep the staging tree intact.
COPY --from=ack /build/ack/.obj/staging /opt/ack
ENV ACKDIR=/opt/ack \
    ACK_BIN=/opt/ack/bin/ack \
    PORT=8080
WORKDIR /app
COPY package.json server.js ./
COPY lib ./lib
COPY api ./api
EXPOSE 8080
HEALTHCHECK CMD node -e "fetch('http://localhost:'+ (process.env.PORT||8080) +'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
