
import os
from pathlib import Path

import mysql.connector
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")


def get_db_connection():

    db_mode = os.getenv("DB_MODE", "local").lower()

    # Connect to TiDB Cloud
    if db_mode == "tidb":

        ca_file = BASE_DIR / os.getenv(
            "TIDB_CA", "isrgrootx1.pem"
        )

        if not ca_file.is_file():
            raise FileNotFoundError(
                f"TiDB CA certificate not found: {ca_file}"
            )

        return mysql.connector.connect(
            host=os.getenv("TIDB_HOST"),
            port=int(os.getenv("TIDB_PORT", "4000")),
            user=os.getenv("TIDB_USER"),
            password=os.getenv("TIDB_PASSWORD"),
            database=os.getenv("TIDB_DATABASE"),
            ssl_ca=str(ca_file),
            ssl_verify_cert=True,
            ssl_verify_identity=True,
            connection_timeout=15,
            use_pure=True
        )

    # Connect to local MySQL
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME")
    )
