"""Production WSGI entry point for Gunicorn or self-hosted servers."""
from app import app as application

app = application

if __name__ == '__main__':
    application.run()
