# Go Backendine Sahip TO-DO APP

## Kurulum
Docker Compose ile Sistemi Ayağa Kaldırın:
Ana dizindeyken terminalde aşağıdaki komutu çalıştırın:

İlk olarak bir ".env" dosyasına ihtiyaç var. 
".env.example" dosyasındaki şablonu kullanarak "backend" klasorü altına ".env" dosyasını oluşturuyoruz.

```bash

docker compose up --build -d
```

Uygulamaya Erişin:

    Frontend: http://localhost:5500

    Backend: http://localhost:9887/api/v1

    PostgreSQL Portu : 5433 