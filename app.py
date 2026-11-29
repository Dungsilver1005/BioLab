"""Native WSGI entrypoint for Flask and Vercel."""

from backend.app import create_app

app = create_app()
