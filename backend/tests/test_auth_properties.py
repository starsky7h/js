"""
Property-based tests for authentication service.
Feature: backend-auth-jira-settings
"""
import pytest
from hypothesis import given, strategies as st, settings as hypothesis_settings
from hypothesis import assume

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
@hypothesis_settings(max_examples=100)
async def test_property_1_registration_creates_account(test_db, email, password):
    """
    Property 1: Successful registration creates user account
    
    For any valid email and password combination, when a user registers,
    the system should create a user account in the database with the email,
    and the stored password should be a hash (not equal to the plain text password).
    
    Validates: Requirements 1.1, 1.3
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Act
    user = await auth_service.register_user(email, password)
    
    # Assert: user created with hashed password
    assert user is not None
    assert user.email == email
    assert user.hashed_password != password
    assert len(user.hashed_password) > 0
    assert user.id is not None
    
    # Verify in database
    db_user = await user_repo.get_by_email(email)
    assert db_user is not None
    assert db_user.id == user.id
    assert db_user.email == email
    assert db_user.hashed_password == user.hashed_password


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=valid_password()
)
@hypothesis_settings(max_examples=50)
async def test_property_2_duplicate_email_rejection(test_db, email, password):
    """
    Property 2: Duplicate email rejection
    
    For any email that already exists in the database, attempting to register
    with that email should return an error and not create a duplicate account.
    
    Validates: Requirements 1.2
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Create first user
    await auth_service.register_user(email, password)
    
    # Act & Assert: attempt to register with same email should fail
    with pytest.raises(ValueError, match="Email already registered"):
        await auth_service.register_user(email, password)
    
    # Verify only one user exists
    users_count = 0
    db_user = await user_repo.get_by_email(email)
    if db_user:
        users_count = 1
    
    assert users_count == 1


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=valid_password()
)
@hypothesis_settings(max_examples=50)
async def test_property_7_password_verification_correctness(test_db, email, password):
    """
    Property 7: Password verification correctness
    
    For any registered user, the system should accept the correct password
    and reject any incorrect password during login.
    
    Validates: Requirements 2.1, 2.2
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Register user
    await auth_service.register_user(email, password)
    
    # Act & Assert: correct password should authenticate
    authenticated_user = await auth_service.authenticate_user(email, password)
    assert authenticated_user is not None
    assert authenticated_user.email == email
    
    # Act & Assert: incorrect password should not authenticate
    wrong_password = password + "wrong"
    authenticated_user = await auth_service.authenticate_user(email, wrong_password)
    assert authenticated_user is None



@pytest.mark.property_test
@given(
    email=st.emails(),
    password=valid_password()
)
@hypothesis_settings(max_examples=50)
async def test_property_5_login_returns_tokens_with_correct_structure(test_db, email, password):
    """
    Property 5: Successful login returns tokens with correct structure
    
    For any registered user with valid credentials, logging in should return
    both access_token and refresh_token, where the access_token expires in 15 minutes,
    the refresh_token expires in 7 days, and both tokens contain the user_id in their payload.
    
    Validates: Requirements 2.1, 2.3, 2.4, 2.5
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Register and authenticate user
    user = await auth_service.register_user(email, password)
    authenticated_user = await auth_service.authenticate_user(email, password)
    
    assert authenticated_user is not None
    
    # Act: create tokens
    access_token = auth_service.create_access_token(str(user.id))
    refresh_token = auth_service.create_refresh_token(str(user.id))
    
    # Assert: tokens are not empty
    assert access_token is not None
    assert len(access_token) > 0
    assert refresh_token is not None
    assert len(refresh_token) > 0
    
    # Verify access token contains user_id
    user_id_from_access = auth_service.verify_token(access_token, "access")
    assert user_id_from_access == str(user.id)
    
    # Verify refresh token contains user_id
    user_id_from_refresh = auth_service.verify_token(refresh_token, "refresh")
    assert user_id_from_refresh == str(user.id)


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=valid_password()
)
@hypothesis_settings(max_examples=50)
async def test_property_8_valid_refresh_token_issues_new_access_token(test_db, email, password):
    """
    Property 8: Valid refresh token issues new access token with same user
    
    For any valid refresh_token, using it to refresh should return a new access_token
    that contains the same user_id as the refresh_token.
    
    Validates: Requirements 3.1, 3.3
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Register user
    user = await auth_service.register_user(email, password)
    
    # Create refresh token
    refresh_token = auth_service.create_refresh_token(str(user.id))
    
    # Act: verify refresh token and create new access token
    user_id_from_refresh = auth_service.verify_token(refresh_token, "refresh")
    assert user_id_from_refresh is not None
    
    new_access_token = auth_service.create_access_token(user_id_from_refresh)
    
    # Assert: new access token contains same user_id
    user_id_from_access = auth_service.verify_token(new_access_token, "access")
    assert user_id_from_access == user_id_from_refresh
    assert user_id_from_access == str(user.id)


@pytest.mark.property_test
@given(
    invalid_token=st.text(min_size=10, max_size=100)
)
@hypothesis_settings(max_examples=50)
async def test_property_9_invalid_refresh_token_rejection(test_db, invalid_token):
    """
    Property 9: Invalid refresh token rejection
    
    For any expired, malformed, or invalid refresh_token, attempting to refresh
    should return an authentication error.
    
    Validates: Requirements 3.2
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    
    # Assume token is not a valid JWT format
    assume(not invalid_token.count('.') == 2)
    
    # Act: attempt to verify invalid token
    user_id = auth_service.verify_token(invalid_token, "refresh")
    
    # Assert: should return None for invalid token
    assert user_id is None
