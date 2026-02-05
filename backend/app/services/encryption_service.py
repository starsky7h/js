"""
Encryption service for encrypting and decrypting sensitive data.
Uses Fernet (symmetric encryption with AES-256).

Requirements:
- ENCRYPTION_KEY must be set in backend/.env (see app.core.config).
- Encrypted output is always Fernet ciphertext (~44+ chars, base64url); never returns plain text.
"""
import re
from cryptography.fernet import Fernet, InvalidToken

from app.core.config import settings

_FERNET_MIN_LEN = 44
_FERNET_B64URL = re.compile(r"^[A-Za-z0-9_-]+=*$")


def _looks_like_fernet(value: str) -> bool:
    """True if value looks like valid Fernet ciphertext."""
    return bool(value and len(value) >= _FERNET_MIN_LEN and _FERNET_B64URL.match(value))


class EncryptionService:
    """Service for encrypting and decrypting sensitive data."""
    
    def __init__(self):
        """Initialize encryption service with key from settings. Validates key at init."""
        key = settings.encryption_key
        if not key or not key.strip():
            raise ValueError(
                "ENCRYPTION_KEY is missing or empty. Set it in backend/.env (e.g. generate with: "
                "python -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\")"
            )
        if isinstance(key, str):
            key = key.strip().encode()
        try:
            self.fernet = Fernet(key)
        except (InvalidToken, Exception) as e:
            raise ValueError(
                f"Invalid ENCRYPTION_KEY in backend/.env: {e}. "
                "Generate a new key: python -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\""
            ) from e
        # Sanity check: encrypt/decrypt round-trip
        try:
            test = self.fernet.encrypt(b"x")
            self.fernet.decrypt(test)
        except Exception as e:
            raise ValueError(f"ENCRYPTION_KEY validation failed: {e}") from e
    
    def encrypt_secret(self, secret: str) -> str:
        """
        Encrypt a secret string (token or password). Never returns plain text.
        
        Args:
            secret: Plain text secret to encrypt
            
        Returns:
            Encrypted secret as string (Fernet ciphertext)
        """
        if not secret:
            return ""
        
        secret_bytes = secret.encode()
        encrypted_bytes = self.fernet.encrypt(secret_bytes)
        out = encrypted_bytes.decode()
        if not _looks_like_fernet(out):
            raise ValueError("Encryption produced invalid output; ENCRYPTION_KEY may be wrong.")
        return out
    
    def decrypt_secret(self, encrypted_secret: str) -> str:
        """
        Decrypt an encrypted secret string.

        Args:
            encrypted_secret: Encrypted secret string

        Returns:
            Decrypted plain text secret

        Raises:
            ValueError: If decryption fails (invalid key or corrupted data)
        """
        # #region agent log
        try:
            _key = getattr(settings, "encryption_key", None)
            _key_len = len(_key) if _key else 0
            open(r"c:\Users\starsky7h\Desktop\Прочее\jira-metrics-plugin-main\.cursor\debug.log", "a", encoding="utf-8").write(__import__("json").dumps({"sessionId": "debug-session", "hypothesisId": "H2", "location": "encryption_service.decrypt_secret:entry", "message": "decrypt_secret called", "data": {"encrypted_len": len(encrypted_secret) if encrypted_secret else 0, "encryption_key_len": _key_len}, "timestamp": __import__("time").time() * 1000}) + "\n")
        except Exception:
            pass
        # #endregion
        if not encrypted_secret:
            return ""

        try:
            # Convert to bytes, decrypt, and return as string
            encrypted_bytes = encrypted_secret.encode()
            decrypted_bytes = self.fernet.decrypt(encrypted_bytes)
            return decrypted_bytes.decode()
        except Exception as e:
            # #region agent log
            try:
                open(r"c:\Users\starsky7h\Desktop\Прочее\jira-metrics-plugin-main\.cursor\debug.log", "a", encoding="utf-8").write(__import__("json").dumps({"sessionId": "debug-session", "hypothesisId": "H5", "location": "encryption_service.decrypt_secret:exception", "message": "decrypt exception", "data": {"exception_type": type(e).__name__, "exception_msg": str(e)[:300]}, "timestamp": __import__("time").time() * 1000}) + "\n")
            except Exception:
                pass
            # #endregion
            # Raise error instead of returning empty string
            error_msg = f"Failed to decrypt secret: {str(e)}. The encryption key may have changed or data is corrupted."
            print(f"ERROR: {error_msg}")
            raise ValueError(error_msg)
