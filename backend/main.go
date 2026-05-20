package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os" // İşletim sistemi ortam değişkenlerine erişmek için eklendi

	"github.com/joho/godotenv" // .env okuyucu kütüphane
	"golang.org/x/crypto/bcrypt"
)

func main() {
	err := godotenv.Load()
	if err != nil {
		log.Println("Uyarı: .env dosyası bulunamadı, sistem ortam değişkenleri kullanılacak.")
	}

	ConnectDatabase()

	http.HandleFunc("/api/v1/register", enableCORS(RegisterUser))
	http.HandleFunc("/api/v1/login", enableCORS(LoginUser))

	// YENİ EKLENEN SATIR:
	// İstek önce CORS'tan geçer, sonra JWT'den geçer, en son TodoHandler'a ulaşır.
	http.HandleFunc("/api/v1/todos", enableCORS(jwtMiddleware(TodoHandler)))

	port := os.Getenv("PORT")
	if port == "" {
		port = "9887"
	}

	log.Printf("Sunucu %s portunda başlatılıyor...\n", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}

func RegisterUser(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Sadece POST isteği kabul edilir", http.StatusMethodNotAllowed)
		return
	}

	var user User
	if err := json.NewDecoder(r.Body).Decode(&user); err != nil {
		http.Error(w, "Geçersiz veri", http.StatusBadRequest)
		return
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(user.Password), bcrypt.DefaultCost)
	if err != nil {
		http.Error(w, "Şifre oluşturulamadı", http.StatusInternalServerError)
		return
	}
	user.Password = string(hashedPassword)

	if err := DB.Create(&user).Error; err != nil {
		http.Error(w, "Kullanıcı oluşturulamadı. Kullanıcı adı alınmış olabilir.", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{"mesaj": "Kullanıcı başarıyla oluşturuldu!"})
}

func LoginUser(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Sadece POST isteği kabul edilir", http.StatusMethodNotAllowed)
		return
	}

	var inputUser User
	if err := json.NewDecoder(r.Body).Decode(&inputUser); err != nil {
		http.Error(w, "Geçersiz veri", http.StatusBadRequest)
		return
	}

	var dbUser User
	if err := DB.Where("username = ?", inputUser.Username).First(&dbUser).Error; err != nil {
		http.Error(w, "Kullanıcı bulunamadı", http.StatusUnauthorized)
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(dbUser.Password), []byte(inputUser.Password)); err != nil {
		http.Error(w, "Hatalı şifre", http.StatusUnauthorized)
		return
	}

	tokenString, err := GenerateJWT(dbUser.ID)
	if err != nil {
		http.Error(w, "Token oluşturulamadı", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"token": tokenString})
}

func enableCORS(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS, PUT, DELETE")
		w.Header().Set("Access-Control-Allow-Headers", "Accept, Content-Type, Content-Length, Authorization")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next(w, r)
	}
}
