.PHONY: build test

build-node:
	cd sdk-node && npm install && npm run build

test-node:
	cd sdk-node && npm test

build-go:
	cd sdk-go && go build ./...

test-python:
	cd sdk-python && pip install -e . && python -c "from kowri import KowriClient; print('ok')"
