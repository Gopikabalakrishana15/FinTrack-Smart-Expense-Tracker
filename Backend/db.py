import os
import mysql.connector
from dotenv import load_dotenv

# Load environment variables from Backend/.env
env_path = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(env_path)


def get_db_connection():
    connection = mysql.connector.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME")
    )

    return connection