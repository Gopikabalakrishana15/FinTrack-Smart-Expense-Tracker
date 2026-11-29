# FinTrack – Smart Expense Tracker

A full-stack expense tracking application designed to help users manage income, expenses, monthly budgets, and savings goals.

## Features

- User registration and login
- Secure session-based authentication
- Add, edit, and delete transactions
- Track income, expenses, and account balance
- Monthly transaction filtering
- Monthly budget planner
- Financial insights and spending analysis
- Category-wise expense analysis with charts
- Savings goal management
- Currency display preferences
- Transaction search and filters
- CSV export
- Responsive user interface

## Technologies Used

**Frontend**
- HTML
- CSS
- JavaScript
- React (separate frontend folder)

**Backend**
- Python
- Flask
- Flask-CORS

**Database**
- MySQL

**Other Tools**
- Chart.js
- Local Storage
- Git and GitHub

## Project Structure

```text
smart-expense-tracker/
│
├── Backend/
│   ├── app.py
│   ├── db.py
│   ├── test_db.py
│   ├── requirements.txt

│
├── Frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── auth.css
│   ├── style.css
│   └── script.js
│
├── frontend-react/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Setup Instructions

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd smart-expense-tracker
```

### 2. Install backend dependencies

```bash
cd Backend
pip install -r requirements.txt
```

### 3. Configure environment variables

Create a `.env` file inside the Backend folder:

```env
FLASK_SECRET_KEY=your_secret_key
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=expense_tracker
```

Use your own credentials. Never upload your actual `.env` file to GitHub.

### 4. Set up the MySQL database

Create a MySQL database named `expense_tracker`.

Make sure the required tables are created using the database setup used by the application.

### 5. Run the Flask backend

```bash
python app.py
```

### 6. Run the frontend

Open the Frontend folder using VS Code and launch `index.html` with Live Server.

## Project Purpose

FinTrack aims to make personal finance management easier by helping users record transactions, monitor spending habits, plan monthly budgets, and track savings goals in one application.

## Future Improvements

- Advanced spending predictions
- Recurring transaction management
- Downloadable financial reports
- Improved data visualizations

## Author

Gopika Balakrishana

B.Tech – Artificial Intelligence and Data Science