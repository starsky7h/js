"""
Requirements:
- Provide a shared SlowAPI Limiter instance for the app and routers.
- Use remote address as the rate-limiting key source.
"""
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
