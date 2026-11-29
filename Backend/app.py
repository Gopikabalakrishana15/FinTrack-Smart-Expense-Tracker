
import os
import re
import math
from pathlib import Path
from datetime import datetime, date

from flask import (
    Flask,
    jsonify,
    request,
    session,
    send_from_directory
)
from flask_cors import CORS
from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)
from dotenv import load_dotenv

from db import get_db_connection


# ==========================================
# PROJECT PATHS AND ENVIRONMENT
# ==========================================

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "Frontend"

load_dotenv(BASE_DIR / ".env")

if not FRONTEND_DIR.is_dir():
    raise RuntimeError(
        f"Frontend folder not found: {FRONTEND_DIR}"
    )


# ==========================================
# FLASK APPLICATION
# ==========================================

app = Flask(
    __name__,
    static_folder=str(FRONTEND_DIR),
    static_url_path=""
)

app.secret_key = os.getenv("FLASK_SECRET_KEY")

if not app.secret_key:
    raise RuntimeError(
        "FLASK_SECRET_KEY is missing from Backend/.env"
    )


# ==========================================
# SESSION CONFIGURATION
# ==========================================

cookie_secure = (
    os.getenv("COOKIE_SECURE", "false").lower()
    in ("true", "1", "yes")
)

app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=cookie_secure
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

local_origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:5501",
    "http://localhost:5501",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://localhost:5173"
]

extra_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip()
]

allowed_origins = local_origins + extra_origins

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": allowed_origins
        }
    },
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
    supports_credentials=True
)


# ==========================================
# DATE FORMATTING
# ==========================================

def format_date(date_value):

    if not date_value:
        raise ValueError("Transaction date is required")

    if isinstance(date_value, datetime):
        return date_value.strftime("%Y-%m-%d")

    if isinstance(date_value, date):
        return date_value.strftime("%Y-%m-%d")

    date_value = str(date_value).strip()

    try:
        parsed = datetime.fromisoformat(
            date_value.replace("Z", "+00:00")
        )
        return parsed.strftime("%Y-%m-%d")

    except ValueError:
        pass

    formats = [
        "%a, %d %b %Y %H:%M:%S GMT",
        "%a %d %b %Y %H:%M:%S GMT",
        "%a %b %d %Y %H:%M:%S GMT",
        "%Y-%m-%d"
    ]

    for fmt in formats:
        try:
            parsed = datetime.strptime(date_value, fmt)
            return parsed.strftime("%Y-%m-%d")

        except ValueError:
            continue

    raise ValueError(
        "Unsupported date format: " + date_value
    )


# ==========================================
# TRANSACTION VALIDATION
# ==========================================

def validate_transaction_data(data):

    if not isinstance(data, dict):
        raise ValueError("Invalid request data")

    required_fields = [
        "title",
        "amount",
        "category",
        "type",
        "date"
    ]

    if any(field not in data for field in required_fields):
        raise ValueError(
            "All transaction fields are required"
        )

    title = str(data["title"]).strip()
    category = str(data["category"]).strip()
    transaction_type = str(data["type"]).strip().lower()

    if not title or not category:
        raise ValueError(
            "Title and category cannot be empty"
        )

    if len(title) > 100:
        raise ValueError(
            "Title must not exceed 100 characters"
        )

    if len(category) > 50:
        raise ValueError(
            "Category must not exceed 50 characters"
        )

    try:
        amount = float(data["amount"])

    except (TypeError, ValueError):
        raise ValueError(
            "Amount must be a valid number"
        )

    if not math.isfinite(amount) or amount <= 0:
        raise ValueError(
            "Amount must be greater than zero"
        )

    if transaction_type not in ["income", "expense"]:
        raise ValueError(
            "Transaction type must be income or expense"
        )

    transaction_date = format_date(data["date"])

    return (
        title,
        amount,
        category,
        transaction_type,
        transaction_date
    )


# ==========================================
# HOME PAGE
# ==========================================

@app.route("/")
def home():

    return send_from_directory(
        FRONTEND_DIR,
        "login.html"
    )


# ==========================================
# HELLO API
# ==========================================

@app.route("/api/hello", methods=["GET"])
def hello():

    return jsonify({
        "message": "Hello from Python Flask!",
        "project": "Smart Expense Tracker",
        "status": "success"
    }), 200


# ==========================================
# REGISTER API
# ==========================================

@app.route("/api/register", methods=["POST"])
def register():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data"
        }), 400

    name = data.get("name", "")
    email = data.get("email", "")
    password = data.get("password", "")

    if not isinstance(name, str) or not isinstance(email, str):
        return jsonify({
            "message": "Invalid name or email"
        }), 400

    if not isinstance(password, str):
        return jsonify({
            "message": "Invalid password"
        }), 400

    name = name.strip()
    email = email.strip().lower()

    if not name or len(name) > 100:
        return jsonify({
            "message": "Name is required and must be under 100 characters"
        }), 400

    if not email or not re.match(
        r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        email
    ):
        return jsonify({
            "message": "Please enter a valid email address"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    connection = None
    cursor = None

    try:

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user:
            return jsonify({
                "message": "Email already registered"
            }), 409

        password_hash = generate_password_hash(password)

        query = """
            INSERT INTO users
            (name, email, password_hash)
            VALUES (%s, %s, %s)
        """

        cursor.execute(
            query,
            (name, email, password_hash)
        )

        connection.commit()

        return jsonify({
            "message": "Registration successful!",
            "user_id": cursor.lastrowid
        }), 201

    except Exception as error:

        print("REGISTER ERROR:", repr(error))

        if connection:
            connection.rollback()

        return jsonify({
            "message": "Registration failed. Please try again."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ==========================================
# LOGIN API
# ==========================================

@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data"
        }), 400

    email = data.get("email", "")
    password = data.get("password", "")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({
            "message": "Invalid email or password"
        }), 400

    email = email.strip().lower()

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    connection = None
    cursor = None

    try:

        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT id, name, email, password_hash
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(
            user["password_hash"],
            password
        ):
            return jsonify({
                "message": "Invalid email or password"
            }), 401

        session.clear()

        session["user_id"] = user["id"]
        session["user_name"] = user["name"]
        session["user_email"] = user["email"]

        return jsonify({
            "message": "Login successful!",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"]
            }
        }), 200

    except Exception as error:

        print("LOGIN ERROR:", repr(error))

        return jsonify({
            "message": "Login failed. Please try again."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ==========================================
# CHECK LOGIN SESSION API
# ==========================================

@app.route("/api/check-session", methods=["GET"])
def check_session():

    if "user_id" not in session:
        return jsonify({
            "logged_in": False,
            "message": "User not logged in"
        }), 401

    return jsonify({
        "logged_in": True,
        "user": {
            "id": session["user_id"],
            "name": session["user_name"],
            "email": session["user_email"]
        }
    }), 200


# ==========================================
# LOGOUT API
# ==========================================

@app.route("/api/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully"
    }), 200


# ==========================================
# GET USER TRANSACTIONS
# ==========================================

@app.route("/api/transactions", methods=["GET"])
def get_transactions():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    connection = None
    cursor = None

    try:

        user_id = session["user_id"]

        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT *
            FROM transactions
            WHERE user_id = %s
            ORDER BY id DESC
            """,
            (user_id,)
        )

        transactions = cursor.fetchall()

        return jsonify(transactions), 200

    except Exception as error:

        print("GET TRANSACTIONS ERROR:", repr(error))

        return jsonify({
            "message": "Unable to fetch transactions"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ==========================================
# ADD TRANSACTION
# ==========================================

@app.route("/api/transactions", methods=["POST"])
def add_transaction():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True)

    connection = None
    cursor = None

    try:

        (
            title,
            amount,
            category,
            transaction_type,
            transaction_date
        ) = validate_transaction_data(data)

        user_id = session["user_id"]

        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
            INSERT INTO transactions
            (title, amount, category, type, date, user_id)
            VALUES (%s, %s, %s, %s, %s, %s)
        """

        values = (
            title,
            amount,
            category,
            transaction_type,
            transaction_date,
            user_id
        )

        cursor.execute(query, values)

        connection.commit()

        return jsonify({
            "message": "Transaction added successfully!",
            "id": cursor.lastrowid
        }), 201

    except ValueError as error:

        return jsonify({
            "message": str(error)
        }), 400

    except Exception as error:

        print("ADD TRANSACTION ERROR:", repr(error))

        if connection:
            connection.rollback()

        return jsonify({
            "message": "Unable to add transaction"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ==========================================
# DELETE TRANSACTION
# ==========================================

@app.route(
    "/api/transactions/<int:transaction_id>",
    methods=["DELETE"]
)
def delete_transaction(transaction_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    connection = None
    cursor = None

    try:

        user_id = session["user_id"]

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            """
            DELETE FROM transactions
            WHERE id = %s AND user_id = %s
            """,
            (transaction_id, user_id)
        )

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "message": "Transaction not found"
            }), 404

        return jsonify({
            "message": "Transaction deleted successfully!"
        }), 200

    except Exception as error:

        print("DELETE TRANSACTION ERROR:", repr(error))

        if connection:
            connection.rollback()

        return jsonify({
            "message": "Unable to delete transaction"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ==========================================
# UPDATE TRANSACTION
# ==========================================

@app.route(
    "/api/transactions/<int:transaction_id>",
    methods=["PUT"]
)
def update_transaction(transaction_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True)

    connection = None
    cursor = None

    try:

        (
            title,
            amount,
            category,
            transaction_type,
            transaction_date
        ) = validate_transaction_data(data)

        user_id = session["user_id"]

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            """
            SELECT id
            FROM transactions
            WHERE id = %s AND user_id = %s
            """,
            (transaction_id, user_id)
        )

        existing = cursor.fetchone()

        if existing is None:
            return jsonify({
                "message": "Transaction not found"
            }), 404

        query = """
            UPDATE transactions
            SET title = %s,
                amount = %s,
                category = %s,
                type = %s,
                date = %s
            WHERE id = %s AND user_id = %s
        """

        values = (
            title,
            amount,
            category,
            transaction_type,
            transaction_date,
            transaction_id,
            user_id
        )

        cursor.execute(query, values)

        connection.commit()

        return jsonify({
            "message": "Transaction updated successfully!"
        }), 200

    except ValueError as error:

        return jsonify({
            "message": str(error)
        }), 400

    except Exception as error:

        print("UPDATE TRANSACTION ERROR:", repr(error))

        if connection:
            connection.rollback()

        return jsonify({
            "message": "Unable to update transaction"
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# ==========================================
# RUN APPLICATION LOCALLY
# ==========================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "false").lower() == "true"
    )
