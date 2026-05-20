FROM golang:alpine

WORKDIR /app

COPY ./backend/go.mod ./backend/go.sum* ./
RUN go mod download

COPY ./backend/ ./

RUN go build -o server .


EXPOSE 9887


CMD ["./server"]