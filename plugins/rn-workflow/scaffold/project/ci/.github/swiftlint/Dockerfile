# SwiftLint for native-lint.yml. Unlike the static release binary, this image
# ships SourceKit, so rules such as statement_position are enforced too.
FROM ghcr.io/realm/swiftlint:0.65.0@sha256:a482729f4b58741875af1566f23397f3f6db300372756fc31606d0a4527fab9e AS lint
WORKDIR /src
COPY . .
# Never fail inside the build: the report and exit code are exported and the
# workflow step replays them, so annotations surface and the job fails correctly.
RUN swiftlint lint --config .swiftlint.yml > /report.txt; echo $? > /exit-code

FROM scratch
COPY --from=lint /report.txt /exit-code /
