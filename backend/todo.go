package main

import (
	"encoding/json"
	"net/http"

	"github.com/google/uuid"
)

func TodoHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	switch r.Method {
	case http.MethodGet:
		GetTodos(w, r)
	case http.MethodPost:
		CreateTodo(w, r)
	case http.MethodPut:
		UpdateTodo(w, r)
	case http.MethodDelete:
		DeleteTodo(w, r)
	default:
		http.Error(w, "Desteklenmeyen metod", http.StatusMethodNotAllowed)
	}
}

func GetTodos(w http.ResponseWriter, r *http.Request) {
	// Middleware'den gelen kullanıcı ID'sini alıyoruz
	userIDStr := r.Context().Value("user_id").(string)
	userID, _ := uuid.Parse(userIDStr)

	var todos []Todo

	DB.Where("user_id = ?", userID).Find(&todos)

	json.NewEncoder(w).Encode(todos)
}

func CreateTodo(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.Context().Value("user_id").(string)
	userID, _ := uuid.Parse(userIDStr)

	var todo Todo
	if err := json.NewDecoder(r.Body).Decode(&todo); err != nil {
		http.Error(w, "Geçersiz veri", http.StatusBadRequest)
		return
	}

	todo.UserID = userID

	if err := DB.Create(&todo).Error; err != nil {
		http.Error(w, "Görev oluşturulamadı", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(todo)
}

func UpdateTodo(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.Context().Value("user_id").(string)
	userID, _ := uuid.Parse(userIDStr)

	todoIDStr := r.URL.Query().Get("id")
	todoID, err := uuid.Parse(todoIDStr)
	if err != nil || todoIDStr == "" {
		http.Error(w, "Geçersiz veya eksik görev ID'si", http.StatusBadRequest)
		return
	}

	var inputTodo Todo
	if err := json.NewDecoder(r.Body).Decode(&inputTodo); err != nil {
		http.Error(w, "Geçersiz veri", http.StatusBadRequest)
		return
	}

	var dbTodo Todo
	if err := DB.Where("id = ? AND user_id = ?", todoID, userID).First(&dbTodo).Error; err != nil {
		http.Error(w, "Görev bulunamadı veya yetkiniz yok", http.StatusNotFound)
		return
	}

	dbTodo.Title = inputTodo.Title
	dbTodo.Status = inputTodo.Status
	DB.Save(&dbTodo)

	json.NewEncoder(w).Encode(dbTodo)
}

func DeleteTodo(w http.ResponseWriter, r *http.Request) {
	userIDStr := r.Context().Value("user_id").(string)
	userID, _ := uuid.Parse(userIDStr)

	todoIDStr := r.URL.Query().Get("id")
	todoID, err := uuid.Parse(todoIDStr)
	if err != nil || todoIDStr == "" {
		http.Error(w, "Geçersiz veya eksik görev ID'si", http.StatusBadRequest)
		return
	}

	if err := DB.Where("id = ? AND user_id = ?", todoID, userID).Delete(&Todo{}).Error; err != nil {
		http.Error(w, "Silme işlemi başarısız", http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(map[string]string{"mesaj": "Görev başarıyla silindi"})
}
