# Reshoo Chat (LivingRoom)

A powerful, real-time chat application built with Node.js, Express, Socket.io, and MongoDB. This application supports one-on-one messaging, group chats, multimedia sharing, and real-time status updates.

## 🚀 Features

-   **Real-time Messaging**: Instant message delivery using Socket.io.
-   **Group Chats**: Create groups, invite friends, and chat in real-time.
-   **Multimedia Support**: Send images, audio (voice notes), and files.
-   **Voice Recording**: Built-in voice message recorder.
-   **Read Receipts**: See when your messages are delivered and read (double checkmarks).
-   **User Presence**: Real-time online/offline status and "last seen" indicators.
-   **Typing Indicators**: See when someone is typing.
-   **Friend System**: Search for users and add them as friends.
-   **Organized UI**: Separate tabs for Direct Chats and Group Chats.

## 🛠️ Tech Stack

-   **Backend**: Node.js, Express.js
-   **Database**: MongoDB (Mongoose)
-   **Real-time Engine**: Socket.io
-   **Frontend**: Vanilla HTML/CSS/JS (Bootstrap 5 for styling)
-   **Authentication**: JWT (JSON Web Tokens)

## 📋 Prerequisites

-   [Node.js](https://nodejs.org/) (v14 or higher)
-   [MongoDB](https://www.mongodb.com/) (Local or AtlasURI)

## ⚙️ Installation

1.  **Clone the repository** (or download source):
    ```bash
    git clone <repository-url>
    cd finalChat
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Environment Setup**:
    Create a `.env` file in the root directory and add the following configuration:
    ```env
    PORT=5000
    MONGO_URI=mongodb://localhost:27017/finalChat
    JWT_SECRET=your_super_secret_key_here
    ```

4.  **Run the application**:
    ```bash
    # Development mode (with nodemon)
    npm run dev

    # Production start
    node index.js
    ```

5.  **Access the App**:
    Open your browser and navigate to `http://localhost:5000`.

## 📁 Project Structure

```
finalChat/
├── src/
│   ├── config/         # Database configuration
│   ├── controllers/    # Request handlers (Auth, Chat, User)
│   ├── middleware/     # Auth middleware
│   ├── model/          # Mongoose models (User, Chat, Message)
│   ├── routes/         # API routes
│   └── socket/         # Socket.io event handlers
├── public/             # Static frontend files
│   ├── assets/         # Images and icons
│   ├── css/           # Stylesheets
│   ├── js/            # Client-side logic (app.js)
│   └── chat.html      # Main chat interface
├── index.js            # Entry point
└── package.json
```

## 🤝 Contributing

1.  Fork the project
2.  Create your feature branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

## 📄 License

This project is licensed under the ISC License.
