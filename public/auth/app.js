const sign_in_btn = document.querySelector("#sign-in-btn");
const sign_up_btn = document.querySelector("#sign-up-btn");
const container = document.querySelector(".container");

sign_up_btn.addEventListener("click", () => {
  container.classList.add("sign-up-mode");
});

sign_in_btn.addEventListener("click", () => {
  container.classList.remove("sign-up-mode");
});

function login() {
 
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  const error = document.getElementById("login-error");

  error.innerText = "";
  // const messegesuccess = document.getElementById("messegesuccess");     

  fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  })
    .then(res => res.json())
    .then(data => {
      if (data.token) {


        localStorage.setItem("token", data.token);
        localStorage.setItem("username", data.user.name);

      // messegesuccess.innerText = "Login successful";
      // setTimeout(() => {
      window.location.href = "/";

        // messegesuccess.innerText = "";
          
        // }, 3000);
        
      } else {
        error.innerText = data.message || "Login failed";
      }
    })
    .catch(() => {
      error.innerText = "Server error";
    });
}

function register() {
 
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  const email = document.getElementById("email").value;
  const profile_picture = document.getElementById("profile_picture").files[0];
  const error = document.getElementById("error");
  //upload image using multer

  error.innerText = "";
  // messegesuccess.innerText = "";
const formData = new FormData();
  formData.append("name", username);
  formData.append("email", email);
  formData.append("password", password);
  if (profile_picture) {
    formData.append("image", profile_picture);
  }
  console.log("before fetch");
  for (let pair of formData.entries()) {
    console.log(pair[0], pair[1]);
  }
  fetch("/api/auth/register", {
    method: "POST",
    body: formData
  })
    .then(res => res.json())
    .then(data => {
      if (data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("username", data.user.name);
        // messegesuccess.innerText = "Registration successful";
                // setTimeout(() => {
        // window.location.href = "./chat.html";

        // messegesuccess.innerText = "";
          
        // }, 3000);
        window.location.href = "/";
      } else {
        error.innerText = data.message || "Registration failed";
      }
    })
    .catch(() => {
      error.innerText = "Server error";
    });
}
