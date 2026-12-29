"""Production WSGI entry point for PythonAnywhere, Gunicorn, or Render."""
from app import app as application

app = application

if __name__ == '__main__':
    application.run()
