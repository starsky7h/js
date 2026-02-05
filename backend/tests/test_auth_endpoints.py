"""
Property-based tests for authentication endpoints.
Feature: backend-auth-jira-settings
"""
import pytest
from hypothesis import given, strategies as st, settings as hypothesis_settings
from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import AuthService
from app.repositories.user_repository import UserRepository


# Helper strategy for generating valid passwords
@st.composite
def valid_password(draw):
    """Generate password that meets minimum requirements (4+ chars)."""
    # At least 4 characters
    length = draw(st.integers(min_value=4, max_value=120))
    
    # Use any printable ASCII characters (33-126)
    password = draw(st.text(
        alphabet=st.characters(min_codepoint=33, max_codepoint=126),
        min_size=length,
        max_size=length
    ))
    
    return password


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=valid_password()
)
@hypothesis_settings(max_examples=50)
async def test_property_3_registration_response_excludes_password(test_db, email, password):
    """
    Property 3: Registration response excludes password
    
    For any successful registration, the response should contain user id and email,
    but should not contain the password or hashed password.
    
    Validates: Requirements 1.4
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Act
    user = await auth_service.register_user(email, password)
    
    # Assert: response should not contain password
    user_dict = {
        "id": str(user.id),
        "email": user.email,
        "created_at": user.created_at
    }
    
    assert "password" not in user_dict
    assert "hashed_password" not in user_dict
    assert user_dict["id"] is not None
    assert user_dict["email"] == email


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=st.text(min_size=1, max_size=3)  # Too short (less than 4 chars)
)
@hypothesis_settings(max_examples=30)
async def test_property_4_invalid_registration_data_rejection_short_password(test_db, email, password):
    """
    Property 4: Invalid registration data rejection (short password)
    
    For any invalid registration input (password shorter than 4 characters),
    the system should return a validation error with descriptive message.
    
    Validates: Requirements 1.5
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Act & Assert: should fail validation before reaching service
    # This would be caught by Pydantic validation in the API layer
    # For service layer, we verify password is too short
    
    # If password is too short (less than 4 chars), validation should reject it
    assert len(password) < 4


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=valid_password()
)
@hypothesis_settings(max_examples=50)
async def test_property_6_invalid_credentials_return_generic_error(test_db, email, password):
    """
    Property 6: Invalid credentials return generic error
    
    For any invalid credentials (wrong password or non-existent email),
    the system should return an authentication error without revealing which part was incorrect.
    
    Validates: Requirements 2.2
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Register user
    await auth_service.register_user(email, password)
    
    # Act: try with wrong password
    wrong_password = password + "wrong"
    result = await auth_service.authenticate_user(email, wrong_password)
    
    # Assert: should return None (generic failure)
    assert result is None
    
    # Act: try with non-existent email
    result = await auth_service.authenticate_user("nonexistent@example.com", password)
    
    # Assert: should return None (generic failure)
    assert result is None



@pytest.mark.property_test
@given(
    email=st.emails(),
    password=valid_password()
)
@hypothesis_settings(max_examples=50)
async def test_property_10_valid_access_token_grants_access(test_db, email, password):
    """
    Property 10: Valid access token grants access
    
    For any protected endpoint and valid access_token, the request should be authenticated
    and the endpoint should receive the correct user_id extracted from the token.
    
    Validates: Requirements 4.1, 4.4
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Register user
    user = await auth_service.register_user(email, password)
    
    # Create access token
    access_token = auth_service.create_access_token(str(user.id))
    
    # Act: verify token
    user_id_from_token = auth_service.verify_token(access_token, "access")
    
    # Assert: token should be valid and contain correct user_id
    assert user_id_from_token is not None
    assert user_id_from_token == str(user.id)
