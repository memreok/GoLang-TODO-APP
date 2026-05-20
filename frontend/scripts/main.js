const API_URL = "http://localhost:9887/api/v1";


const authContainer = document.getElementById("auth-container");
const appContainer = document.getElementById("app-container");
const authForm = document.getElementById("auth-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const authTitle = document.getElementById("auth-title");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const authToggleLink = document.getElementById("auth-toggle-link");
const authToggleText = document.getElementById("auth-toggle-text");
const logoutBtn = document.getElementById("logoutBtn");

const searchBtn = document.getElementById("searchBtn");
const addBtn = document.getElementById("addBtn");
const listTo = document.getElementById("list-to");
const listDoing = document.getElementById("list-doing");
const listDone = document.getElementById("list-done");
const searchInput = document.getElementById("search");

let isLoginMode = true;

authToggleText.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
        e.preventDefault();
        isLoginMode = !isLoginMode;
        if (!isLoginMode) {
            authTitle.textContent = "Yavuzlar To-Do Kayıt";
            authSubmitBtn.textContent = "Kayıt Ol";
            authToggleText.innerHTML = 'Zaten hesabın var mı? <a href="#" id="auth-toggle-link">Giriş Yap</a>';
        } else {
            authTitle.textContent = "Yavuzlar To-Do Giriş";
            authSubmitBtn.textContent = "Giriş Yap";
            authToggleText.innerHTML = 'Hesabın yok mu? <a href="#" id="auth-toggle-link">Kayıt Ol</a>';
        }
    }
});


authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    const endpoint = isLoginMode ? "/login" : "/register";
    
    try {
        const response = await fetch(API_URL + endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || "İşlem başarısız.");
        }

        const data = await response.json();

        if (isLoginMode) {
            
            sessionStorage.setItem("token", data.token);
            checkAuth();
        } else {
            alert("Kayıt başarılı! Şimdi giriş yapabilirsiniz.");
            isLoginMode = true;
            authTitle.textContent = "Yavuzlar To-Do Giriş";
            authSubmitBtn.textContent = "Giriş Yap";
            usernameInput.value = "";
            passwordInput.value = "";
        }
    } catch (error) {
        alert("Hata: " + error.message);
    }
});

function checkAuth() {
    const token = sessionStorage.getItem("token");
    if (token) {
        authContainer.style.display = "none";
        appContainer.style.display = "block";
        logoutBtn.style.display = "block"; 
        loadTodos(); 
    } else {
        authContainer.style.display = "flex";
        appContainer.style.display = "none";
        logoutBtn.style.display = "none"; 
    }
}

logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem("token");
    checkAuth();
});


function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + sessionStorage.getItem("token")
    };
}


async function loadTodos() {
    try {
        const response = await fetch(API_URL + "/todos", {
            method: "GET",
            headers: getAuthHeaders()
        });
        if (!response.ok) throw new Error("Görevler yüklenemedi.");
        
        const todos = await response.json();
        
        
        listTo.innerHTML = "";
        listDoing.innerHTML = "";
        listDone.innerHTML = "";

        todos.forEach(todo => {
            const todoElement = createTaskElement(todo);
            if (todo.status === "todo") listTo.append(todoElement);
            else if (todo.status === "doing") listDoing.append(todoElement);
            else if (todo.status === "done") listDone.append(todoElement);
        });
    } catch (error) {
        console.error(error);
    }
}


function createTaskElement(todo) {
    const item = document.createElement("li");
    const line = document.createElement("hr");
    const deleteBtn = document.createElement("button");
    const editBtn = document.createElement("button");
    const arrowBtn = document.createElement("button");
    const doneBtn = document.createElement("button");
    let task = document.createElement("p");
    
    task.textContent = todo.title;
    task.classList.add("taskText");
    item.append(task);

    
    if (todo.status === "todo") {
        item.append(arrowBtn); 
    } else if (todo.status === "doing") {
        item.append(doneBtn); 
    }

    deleteBtn.classList = "deleteBtn";
    editBtn.classList = "editBtn";
    arrowBtn.classList = "arrowBtn";
    doneBtn.classList = "checkBtn";

    item.append(editBtn);
    item.append(deleteBtn);
    item.append(line);

    
    deleteBtn.addEventListener("click", async () => {
        if (confirm("Bu görevi silmekten emin misiniz?")) {
            try {
                const response = await fetch(`${API_URL}/todos?id=${todo.id}`, {
                    method: "DELETE",
                    headers: getAuthHeaders()
                });
                if (response.ok) {
                    item.remove();
                    console.log("Görev başarıyla silindi.");
                }
            } catch (error) {
                alert("Silme işlemi başarısız.");
            }
        }
    });

    
    arrowBtn.addEventListener("click", async () => {
        try {
            const response = await fetch(`${API_URL}/todos?id=${todo.id}`, {
                method: "PUT",
                headers: getAuthHeaders(),
                body: JSON.stringify({ title: todo.title, status: "doing" })
            });
            if (response.ok) loadTodos(); 
        } catch (error) {
            console.error(error);
        }
    });

    
    doneBtn.addEventListener("click", async () => {
        try {
            const response = await fetch(`${API_URL}/todos?id=${todo.id}`, {
                method: "PUT",
                headers: getAuthHeaders(),
                body: JSON.stringify({ title: todo.title, status: "done" })
            });
            if (response.ok) loadTodos();
        } catch (error) {
            console.error(error);
        }
    });

    
    editBtn.addEventListener("click", () => {
        const editInput = document.createElement("input");
        const currentTaskTextElement = item.querySelector(".taskText");
        editInput.value = currentTaskTextElement.textContent; 
        
        item.replaceChild(editInput, currentTaskTextElement); 
        editInput.focus();

        editInput.addEventListener("keydown", async (e) => {
            if (e.key === "Enter" && editInput.value.trim() !== "") {
                try {
                    const response = await fetch(`${API_URL}/todos?id=${todo.id}`, {
                        method: "PUT",
                        headers: getAuthHeaders(),
                        body: JSON.stringify({ title: editInput.value.trim(), status: todo.status })
                    });
                    if (response.ok) loadTodos();
                } catch (error) {
                    alert("Güncelleme başarısız.");
                }
            }
        });
    });

    return item;
}


addBtn.addEventListener("click", () => {
    const item = document.createElement("li");
    const input = document.createElement("input");
    
    item.appendChild(input);
    listTo.append(item);
    input.focus();
    
    input.addEventListener("keydown", async (e) => {
        if (e.key === "Enter" && input.value.trim() !== "") {
            try {
                const response = await fetch(API_URL + "/todos", {
                    method: "POST",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ title: input.value.trim(), status: "todo" })
                });
                if (response.ok) {
                    loadTodos();
                }
            } catch (error) {
                console.error(error);
            }
        }
    });
});


searchBtn.addEventListener("click", () => searchTask());
searchInput.addEventListener("input", () => { if (searchInput.value.trim() === "") clearHighlights(); });
searchInput.addEventListener("keydown", (e) => { if (e.key === "Enter" && searchInput.value.trim() !== "") searchTask(); });

function clearHighlights() {
    document.querySelectorAll(".taskText").forEach(p => p.innerHTML = p.textContent);
}

function searchTask() {
    let searchText = searchInput.value.toLowerCase().trim();
    clearHighlights(); 
    if (searchText == "") return;

    document.querySelectorAll(".taskText").forEach((p) => {
        const originalText = p.textContent;
        if (originalText.toLowerCase().includes(searchText)) {
            const regex = new RegExp(`(${searchText})`, "gi"); 
            p.innerHTML = originalText.replace(regex, "<mark>$1</mark>");
        }
    });
}


window.addEventListener("load", () => {
    checkAuth();
});