"""
Encryption service for encrypting and decrypting sensitive data.
Uses Fernet (symmetric encryption with AES-256).
"""
from cryptography.fernet import Fernet

from app.core.config import settings


class EncryptionService:
    """Service for encrypting and decrypting sensitive data."""
    
    def __init__(self):
        """Initialize encryption service with key from settings."""
        # Ensure encryption key is in bytes format
        encryption_key = settings.encryption_key
        if isinstance(encryption_key, str):
            encryption_key = encryption_key.encode()
        
        self.fernet = Fernet(encryption_key)
    
    def encrypt_secret(self, secret: str) -> str:
        """
        Encrypt a secret string (token or password).
        
        Args:
            secret: Plain text secret to encrypt
            
        Returns:
            Encrypted secret as string
        """
        if not secret:
            return ""
        
        # Convert to bytes, encrypt, and return as string
        secret_bytes = secret.encode()
        encrypted_bytes = self.fernet.encrypt(secret_bytes)
        
        return encrypted_bytes.decode()
    
    def decrypt_secret(self, encrypted_secret: str) -> str:
        """
        Decrypt an encrypted secret string.
        
        Args:
            encrypted_secret: Encrypted secret string
            
        Returns:
            Decrypted plain text secret
            
        Raises:
            Exception: If decryption fails (invalid key or corrupted data)
        """
        if not encrypted_secret:
            return ""
        
        # Convert to bytes, decrypt, and return as string
        encrypted_bytes = encrypted_secret.encode()
        decrypted_bytes = self.fernet.decrypt(encrypted_bytes)
        
        return decrypted_bytes.decode()
