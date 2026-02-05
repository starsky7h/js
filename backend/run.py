"""
Requirements:
- Run uvicorn server for FastAPI app.
- Use host 0.0.0.0 for Docker container access.
- Enable auto-reload in development mode.
"""
import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
